import json
import re

from sqlalchemy.orm import Session

from models.models import Product
from services.gemini_service import ask_gemini, can_use_gemini

MAX_HASHTAGS = 10

TONES = {
    "profesional": "profesional y confiable, enfocado en seguridad industrial",
    "cercano": "cercano y amigable, sin perder seriedad técnica",
    "urgente": "directo y con sentido de urgencia (stock limitado, oferta), sin exagerar",
}


def build_social_prompt(product: dict, tone: str, extra_instructions: str | None) -> str:
    tone_text = TONES.get(tone, TONES["profesional"])
    extra = f"\nIndicaciones adicionales del administrador: {extra_instructions.strip()}" if extra_instructions else ""
    return f"""
Eres community manager de DIAJO SAC, una tienda peruana de equipos de seguridad industrial.
Redacta un anuncio en español para publicar en Facebook e Instagram sobre este producto.
Tono: {tone_text}.{extra}

Reglas:
- No inventes datos técnicos, certificaciones, precios, descuentos ni beneficios que no estén en la información del producto.
- El título debe tener máximo 80 caracteres.
- La descripción debe tener entre 200 y 600 caracteres, con un llamado a la acción al final.
- Usa únicamente los datos del producto indicados abajo (nombre, marca, categoría, características y descripción).
- Entrega entre 5 y {MAX_HASHTAGS} hashtags relevantes, sin espacios.

Responde ÚNICAMENTE con un JSON válido, sin markdown ni texto adicional, con este formato:
{{
  "title": "...",
  "description": "...",
  "hashtags": ["#ejemplo", "#otro"]
}}

Producto:
{json.dumps(product, ensure_ascii=False)}
""".strip()


def product_to_prompt_data(product: Product) -> dict:
    return {
        "name": product.name,
        "description": (product.description or "")[:800],
        "brand": product.brand.name if product.brand else None,
        "category": product.category.name if product.category else None,
        "price_pen": float(product.price) if product.price is not None else None,
        "characteristics": product.characteristics if isinstance(product.characteristics, list) else [],
    }


def normalize_hashtags(raw: list) -> list[str]:
    result: list[str] = []
    for item in raw:
        tag = re.sub(r"[^\w]", "", str(item), flags=re.UNICODE)
        if not tag:
            continue
        tag = f"#{tag}"
        if tag.lower() not in [t.lower() for t in result]:
            result.append(tag)
    return result[:MAX_HASHTAGS]


def parse_ai_response(text: str) -> dict:
    cleaned = text.strip()
    fence = "`" * 3
    cleaned = re.sub(rf"^{fence}(?:json)?|{fence}$", "", cleaned, flags=re.MULTILINE).strip()
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ValueError("La IA devolvió una respuesta inválida. Intenta generar nuevamente.") from exc

    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    hashtags = data.get("hashtags", [])
    if not title or not description or not isinstance(hashtags, list):
        raise ValueError("La IA devolvió un anuncio incompleto. Intenta generar nuevamente.")

    return {
        "title": title[:80],
        "description": description,
        "hashtags": normalize_hashtags(hashtags),
    }


async def generate_social_content(
    product: Product,
    db: Session,
    tone: str = "profesional",
    extra_instructions: str | None = None,
) -> dict:
    if not can_use_gemini(db):
        raise ValueError("Se alcanzó el límite diario de uso de la IA. Intenta mañana.")

    prompt = build_social_prompt(product_to_prompt_data(product), tone, extra_instructions)
    response = await ask_gemini(prompt, db)
    if not response.get("success"):
        raise ValueError("No se pudo generar el contenido con la IA. Intenta nuevamente.")

    return parse_ai_response(response["text"])