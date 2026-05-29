import os
import json
import httpx
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from models.models import GeminiTokenUsage

load_dotenv()

GEMINI_API_KEY    = os.getenv("GEMINI_API_KEY")
GEMINI_URL        = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"
DAILY_TOKEN_LIMIT = 900_000  # límite diario free tier es 1M, usamos 90%

# =====================
# VERIFICAR SI PODEMOS USAR GEMINI HOY
# =====================
def can_use_gemini(db: Session) -> bool:
    today = datetime.now(timezone.utc).date()
    start_of_day = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
    try:
        usage = (
            db.query(GeminiTokenUsage)
            .filter(GeminiTokenUsage.date >= start_of_day)
            .all()
        )
        total_used = sum(u.tokens_used for u in usage)
        return total_used < DAILY_TOKEN_LIMIT
    except Exception as e:
        print(f"Error in can_use_gemini: {e}")
        return False

# =====================
# REGISTRAR USO DE TOKENS
# =====================
def register_token_usage(db: Session, tokens: int, request_type: str = "recommendation"):
    usage = GeminiTokenUsage(
        tokens_used  = tokens,
        request_type = request_type,
        date         = datetime.now(timezone.utc)
    )
    db.add(usage)
    db.commit()

# =====================
# LLAMAR A GEMINI
# =====================
async def ask_gemini(prompt: str, db: Session) -> dict:
    if not can_use_gemini(db):
        return {"success": False, "reason": "token_limit"}

    if not GEMINI_API_KEY:
        return {"success": False, "reason": "no_api_key"}

    headers = {"Content-Type": "application/json"}
    payload = {
        "contents": [
            {
                "parts": [{"text": prompt}]
            }
        ],
        "generationConfig": {
            "temperature"     : 0.3,  
            "maxOutputTokens" : 800,
        }
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{GEMINI_URL}?key={GEMINI_API_KEY}",
                headers = headers,
                json    = payload
            )
            response.raise_for_status()
            data = response.json()

            # extraer tokens usados
            tokens_used = data.get("usageMetadata", {}).get("totalTokenCount", 100)
            register_token_usage(db, tokens_used)

            # extraer texto de respuesta
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return {"success": True, "text": text}

    except Exception as e:
        return {"success": False, "reason": str(e)}

# =====================
# PROMPT DE RECOMENDACIONES
# =====================
def build_recommendation_prompt(
    categorias_vistas   : list[dict],
    marcas_compradas    : list[dict],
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