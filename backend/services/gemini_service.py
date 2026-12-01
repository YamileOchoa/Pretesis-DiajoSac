import logging
import os
import json
import httpx
import asyncio
from datetime import datetime, date, time, timezone
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from models.models import GeminiTokenUsage

logger = logging.getLogger(__name__)

load_dotenv()

GEMINI_API_KEY    = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-2.5-flash"

GEMINI_URL = (
    f"https://generativelanguage.googleapis.com/v1beta/models/"
    f"{GEMINI_MODEL}:generateContent"
)
DAILY_TOKEN_LIMIT = 900_000  # límite diario free tier es 1M, usamos 90%

# =====================
# VERIFICAR SI PODEMOS USAR GEMINI HOY
# =====================
def can_use_gemini(db: Session) -> bool:
    today        = date.today()
    start_of_day = datetime.combine(today, time.min).replace(tzinfo=timezone.utc)
    try:
        usage = (
            db.query(GeminiTokenUsage)
            .filter(GeminiTokenUsage.date >= start_of_day)
            .all()
        )
        total_used = sum(u.tokens_used for u in usage)
        print(f">>> [GEMINI] Tokens usados hoy: {total_used} / {DAILY_TOKEN_LIMIT}")
        return total_used < DAILY_TOKEN_LIMIT
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Error de BD en can_use_gemini", exc_info=True)
        return False
    except Exception as e:
        print(f">>> [GEMINI] Error in can_use_gemini: {e}")
        return False

# =====================
# REGISTRAR USO DE TOKENS
# =====================
def register_token_usage(db: Session, tokens: int, request_type: str = "recommendation"):
    try:
        usage = GeminiTokenUsage(
            tokens_used  = tokens,
            request_type = request_type,
            date         = datetime.now(timezone.utc)
        )
        db.add(usage)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.warning("No se pudo registrar uso de tokens Gemini en BD", exc_info=True)

# =====================
# LLAMAR A GEMINI (con retry en 429)
# =====================
async def ask_gemini(prompt: str, db: Session) -> dict:

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 1024,
            "responseMimeType": "application/json"
}
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:

            response = await client.post(
                f"{GEMINI_URL}?key={GEMINI_API_KEY}",
                json=payload
            )

            response.raise_for_status()

            data = response.json()

            candidates = data.get("candidates", [])

            if not candidates:
                return {
                    "success": False,
                    "reason": "No candidates returned"
                }

            text = (
                candidates[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )

            tokens_used = (
                data.get("usageMetadata", {})
                .get("totalTokenCount", 0)
            )

            register_token_usage(db, tokens_used)

            return {
                "success": True,
                "text": text
            }

    except Exception as e:
        print("GEMINI ERROR:", str(e))
        return {
            "success": False,
            "reason": str(e)
        }

# =====================
# PROMPT DE RECOMENDACIONES
# =====================
def build_recommendation_prompt(
    categorias_vistas    : list[dict],
    marcas_compradas     : list[dict],
    productos_disponibles: list[dict]
) -> str:
    return f"""
Eres un motor de recomendaciones para una tienda de equipos de seguridad industrial.

El cliente ha mostrado interés en estas categorías (ordenadas por frecuencia de visita):
{json.dumps(categorias_vistas, ensure_ascii=False)}

El cliente ha comprado productos de estas marcas:
{json.dumps(marcas_compradas, ensure_ascii=False)}

De la siguiente lista de productos disponibles, selecciona los 8 más relevantes para este cliente.
Responde ÚNICAMENTE con un JSON válido, sin texto adicional, sin markdown, sin explicaciones.
El formato debe ser exactamente este:
{{
  "recomendaciones": [
    {{
      "product_id": 1,
      "reason": "Razón breve en español de por qué se recomienda"
    }}
  ]
}}

Productos disponibles:
{json.dumps(productos_disponibles, ensure_ascii=False)}
""".strip()