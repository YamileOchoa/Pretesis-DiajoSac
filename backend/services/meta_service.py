import asyncio
import logging
import os
import uuid

import httpx
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

INSTAGRAM_CAPTION_LIMIT = 2200
POLL_INTERVAL_SECONDS = 2.0
POLL_MAX_ATTEMPTS = 10

# Permite inyectar un transporte falso en los tests
_TRANSPORT: httpx.AsyncBaseTransport | None = None


class MetaPublishError(Exception):
    def __init__(self, message: str, code: int | None = None, subcode: int | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.subcode = subcode


# =====================
# CONFIGURACIÓN (se lee en cada llamada para poder cambiar el .env sin reiniciar tests)
# =====================
def get_config() -> dict:
    return {
        "version": os.getenv("META_GRAPH_VERSION", "v25.0"),
        "page_id": os.getenv("META_PAGE_ID"),
        "page_token": os.getenv("META_PAGE_ACCESS_TOKEN"),
        "ig_user_id": os.getenv("META_IG_USER_ID"),
        "dry_run": os.getenv("META_PUBLISH_DRY_RUN", "false").strip().lower() == "true",
    }


def get_status() -> dict:
    cfg = get_config()
    return {
        "dry_run": cfg["dry_run"],
        "graph_version": cfg["version"],
        "facebook_configured": bool(cfg["page_id"] and cfg["page_token"]),
        "instagram_configured": bool(cfg["ig_user_id"] and cfg["page_token"]),
    }


# =====================
# HELPERS DE CONTENIDO
# =====================
def build_caption(title: str | None, description: str | None, hashtags: list[str] | None, limit: int | None = None) -> str:
    parts = []
    if title:
        parts.append(title.strip())
    if description:
        parts.append(description.strip())
    if hashtags:
        parts.append(" ".join(hashtags))
    caption = "\n\n".join(parts)
    if limit and len(caption) > limit:
        caption = caption[: limit - 1].rstrip() + "…"
    return caption


def to_jpeg_url(image_url: str) -> str:
    """Instagram solo acepta JPEG. Si la imagen está en Cloudinary, se pide convertida a JPEG."""
    if "res.cloudinary.com" in image_url and "/upload/" in image_url and "f_jpg" not in image_url:
        return image_url.replace("/upload/", "/upload/f_jpg,q_auto/", 1)
    return image_url


# =====================
# CLIENTE GRAPH API
# =====================
_ERROR_MESSAGES = {
    190: "El token de Meta expiró o no es válido. Genera uno nuevo y actualiza META_PAGE_ACCESS_TOKEN.",
    10: "La app no tiene permiso para publicar. Revisa los permisos concedidos en Meta.",
    200: "La app no tiene permiso para publicar. Revisa los permisos concedidos en Meta.",
    4: "Se alcanzó el límite de llamadas a Meta. Intenta más tarde.",
    17: "Se alcanzó el límite de llamadas a Meta. Intenta más tarde.",
    32: "Se alcanzó el límite de llamadas a Meta. Intenta más tarde.",
    368: "Meta bloqueó temporalmente la publicación por posible spam.",
}


def _parse_error(response: httpx.Response) -> MetaPublishError:
    try:
        error = response.json().get("error", {})
    except ValueError:
        error = {}
    code = error.get("code")
    subcode = error.get("error_subcode")
    message = (
        _ERROR_MESSAGES.get(code)
        or error.get("error_user_msg")
        or error.get("message")
        or f"Meta respondió con error {response.status_code}"
    )
    return MetaPublishError(message, code, subcode)


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(timeout=30.0, transport=_TRANSPORT)


async def _graph(method: str, path: str, data: dict | None = None, params: dict | None = None) -> dict:
    cfg = get_config()
    if not cfg["page_token"]:
        raise MetaPublishError("Falta configurar META_PAGE_ACCESS_TOKEN en el servidor.")

    url = f"https://graph.facebook.com/{cfg['version']}/{path}"
    payload = {**(data or {}), "access_token": cfg["page_token"]}
    query = {**(params or {}), "access_token": cfg["page_token"]}

    try:
        async with _client() as client:
            if method == "POST":
                response = await client.post(url, data=payload)
            else:
                response = await client.get(url, params=query)
    except httpx.HTTPError as exc:
        logger.warning("Error de red hacia Meta: %s", exc)
        raise MetaPublishError("No se pudo conectar con Meta. Intenta nuevamente.") from exc

    if response.status_code >= 400:
        raise _parse_error(response)
    return response.json()


# =====================
# FACEBOOK
# =====================
async def publish_to_facebook(message: str, image_url: str | None = None) -> str:
    cfg = get_config()
    if cfg["dry_run"]:
        return f"dry_fb_{uuid.uuid4().hex[:10]}"
    if not cfg["page_id"]:
        raise MetaPublishError("Falta configurar META_PAGE_ID en el servidor.")

    if image_url:
        result = await _graph(
            "POST",
            f"{cfg['page_id']}/photos",
            {"url": image_url, "caption": message, "published": "true"},
        )
        return result.get("post_id") or result["id"]

    result = await _graph("POST", f"{cfg['page_id']}/feed", {"message": message})
    return result["id"]


# =====================
# INSTAGRAM
# =====================
async def _wait_for_container(container_id: str) -> None:
    for _ in range(POLL_MAX_ATTEMPTS):
        result = await _graph("GET", container_id, params={"fields": "status_code"})
        status_code = result.get("status_code")
        if status_code == "FINISHED":
            return
        if status_code in ("ERROR", "EXPIRED"):
            raise MetaPublishError("Instagram no pudo procesar la imagen. Prueba con otra.")
        await asyncio.sleep(POLL_INTERVAL_SECONDS)
    raise MetaPublishError("Instagram tardó demasiado en procesar la imagen. Intenta nuevamente.")


async def publish_to_instagram(caption: str, image_url: str | None) -> str:
    cfg = get_config()
    if cfg["dry_run"]:
        return f"dry_ig_{uuid.uuid4().hex[:10]}"
    if not cfg["ig_user_id"]:
        raise MetaPublishError("Falta configurar META_IG_USER_ID en el servidor.")
    if not image_url:
        raise MetaPublishError("Instagram requiere una imagen para publicar.")

    container = await _graph(
        "POST",
        f"{cfg['ig_user_id']}/media",
        {"image_url": to_jpeg_url(image_url), "caption": caption[:INSTAGRAM_CAPTION_LIMIT]},
    )
    container_id = container["id"]
    await _wait_for_container(container_id)

    published = await _graph("POST", f"{cfg['ig_user_id']}/media_publish", {"creation_id": container_id})
    return published["id"]