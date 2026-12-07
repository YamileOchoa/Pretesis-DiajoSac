import asyncio
import base64
import io
import json
import logging
import os
import re
import subprocess
import tempfile
from urllib.parse import urlparse

import cloudinary
import cloudinary.uploader
import httpx
from dotenv import load_dotenv

load_dotenv()
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
)

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RENDER_SCRIPT = "pdf/generate_post_image.js"
RENDER_TIMEOUT_SECONDS = 60

MAX_FEATURES = 3
MAX_FEATURE_CHARS = 42
MAX_TAGLINE_CHARS = 70
ALLOWED_IMAGE_HOSTS = ("res.cloudinary.com",)
MAX_PRODUCT_IMAGE_BYTES = 8 * 1024 * 1024

# Ícono decorativo de cada característica, según las palabras que contenga (ver ICONS en generate_post_image.js)
ICON_RULES: list[tuple[str, str]] = [
    ("grip", r"agarre|antidesliz|adheren"),
    ("water", r"agua|impermeab|l[ií]quid|humed"),
    ("heat", r"calor|t[eé]rmic|fuego|llama|fr[ií]o"),
    ("vision", r"visib|lente|visi[oó]n|antiempa|transparen"),
    ("comfort", r"c[oó]mod|flexib|ligero|suave|ajust"),
    ("strong", r"reforz|fuerte|impacto|golpe|corte|abras"),
    ("shield", r"resisten|durab|protec|segur|norma|certific"),
    ("quality", r"calidad|premium|original|garant"),
]
FALLBACK_ICONS = ["shield", "strong", "comfort"]


class SocialImageError(Exception):
    pass


# =====================
# CONTENIDO DEL AFICHE (solo datos del producto en la base de datos)
# =====================
def feature_icon(text: str, index: int) -> str:
    lowered = text.lower()
    for icon, pattern in ICON_RULES:
        if re.search(pattern, lowered):
            return icon
    return FALLBACK_ICONS[index % len(FALLBACK_ICONS)]


def _shorten(text: str, limit: int) -> str:
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    cut = text[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:.- ")
    return f"{cut}…"


def build_tagline(product) -> str:
    """Primera frase de la descripción del producto si es corta; si no, su categoría."""
    description = " ".join((product.description or "").split())
    if description:
        first_sentence = re.split(r"(?<=[.!?])\s+", description)[0].rstrip(".")
        if 0 < len(first_sentence) <= MAX_TAGLINE_CHARS:
            return first_sentence
    return product.category.name if getattr(product, "category", None) else ""


def build_ad_content(product) -> dict:
    characteristics = product.characteristics if isinstance(product.characteristics, list) else []
    texts = [str(c).strip() for c in characteristics if str(c).strip()][:MAX_FEATURES]
    return {
        "titulo": product.name.strip(),
        "tagline": build_tagline(product),
        "brand": product.brand.name.strip() if getattr(product, "brand", None) else "",
        "features": [
            {"text": _shorten(text, MAX_FEATURE_CHARS), "icon": feature_icon(text, index)}
            for index, text in enumerate(texts)
        ],
    }


# =====================
# FOTO DEL PRODUCTO
# =====================
def _cloudinary_png_url(url: str) -> str:
    if "/upload/" in url:
        return url.replace("/upload/", "/upload/c_limit,w_1200,f_png/", 1)
    return url


async def fetch_product_image(url: str | None) -> bytes | None:
    """Descarga la foto desde Cloudinary. Solo se aceptan hosts permitidos."""
    if not url:
        return None
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_IMAGE_HOSTS:
        logger.warning("Imagen de producto con host no permitido: %s", parsed.hostname)
        return None
    try:
        async with httpx.AsyncClient(timeout=20.0, follow_redirects=False) as client:
            response = await client.get(_cloudinary_png_url(url))
        if response.status_code != 200 or len(response.content) > MAX_PRODUCT_IMAGE_BYTES:
            logger.warning("No se pudo usar la foto del producto (estado %s)", response.status_code)
            return None
        return response.content
    except httpx.HTTPError:
        logger.warning("Error al descargar la foto del producto", exc_info=True)
        return None


def _to_data_uri(image_bytes: bytes | None) -> str | None:
    if not image_bytes:
        return None
    if image_bytes.startswith(b"\x89PNG"):
        mime = "png"
    elif image_bytes.startswith(b"\xff\xd8"):
        mime = "jpeg"
    elif image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP":
        mime = "webp"
    elif image_bytes[:3] == b"GIF":
        mime = "gif"
    else:
        return None
    return f"data:image/{mime};base64,{base64.b64encode(image_bytes).decode()}"


# =====================
# RENDER (Handlebars + Puppeteer, igual que los PDFs de las guías)
# =====================
async def render_post_image(content: dict, product_image: bytes | None = None) -> bytes:
    if not content.get("titulo"):
        raise SocialImageError("Falta el nombre del producto para generar la imagen.")

    payload = json.dumps({**content, "productImage": _to_data_uri(product_image)}, ensure_ascii=False)

    fd, out_path = tempfile.mkstemp(suffix=".png")
    os.close(fd)
    try:
        try:
            # subprocess.run en un hilo: funciona con cualquier event loop
            # (en Windows, el SelectorEventLoop de Uvicorn no soporta create_subprocess_exec)
            result = await asyncio.to_thread(
                subprocess.run,
                ["node", RENDER_SCRIPT, out_path],
                input=payload.encode("utf-8"),
                capture_output=True,
                cwd=BASE_DIR,
                timeout=RENDER_TIMEOUT_SECONDS,
            )
        except subprocess.TimeoutExpired:
            raise SocialImageError("La generación de la imagen tardó demasiado. Intenta nuevamente.")

        if result.returncode != 0:
            logger.error("Fallo al renderizar la imagen del anuncio: %s", result.stderr.decode("utf-8", "ignore"))
            raise SocialImageError("No se pudo generar la imagen del anuncio.")

        with open(out_path, "rb") as image_file:
            return image_file.read()
    except FileNotFoundError as exc:
        raise SocialImageError("Node.js no está disponible en el servidor.") from exc
    finally:
        if os.path.exists(out_path):
            os.remove(out_path)


def _upload(image_bytes: bytes) -> str:
    result = cloudinary.uploader.upload(
        io.BytesIO(image_bytes),
        folder="diajosac/Social",
        resource_type="image",
    )
    return result["secure_url"]


async def render_and_upload_post_image(product) -> str:
    """Genera el afiche del producto (nombre, marca, características y foto de la BD) y lo sube a Cloudinary."""
    content = build_ad_content(product)
    product_image = await fetch_product_image(product.image_url)
    image_bytes = await render_post_image(content, product_image)
    try:
        return await asyncio.to_thread(_upload, image_bytes)
    except Exception as exc:
        logger.error("Fallo al subir la imagen del anuncio a Cloudinary", exc_info=True)
        raise SocialImageError("No se pudo subir la imagen del anuncio.") from exc