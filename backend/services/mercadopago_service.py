import os
import httpx
from dotenv import load_dotenv

load_dotenv()

MP_ACCESS_TOKEN = os.getenv("MP_ACCESS_TOKEN")
MP_PUBLIC_KEY   = os.getenv("MP_PUBLIC_KEY")
MP_API_BASE     = "https://api.mercadopago.com"

 
def create_card_token(
    *,
    card_number:      str,
    expiration_month: int,
    expiration_year:  int,
    security_code:    str,
    cardholder_name:  str,
    cardholder_dni:   str,
) -> str:
    """Tokeniza una tarjeta desde el backend y devuelve el token id."""
    payload = {
        "card_number":      card_number.replace(" ", ""),
        "expiration_month": expiration_month,
        "expiration_year":  expiration_year,
        "security_code":    security_code,
        "cardholder": {
            "name": cardholder_name,
            "identification": {
                "type":   "DNI",
                "number": cardholder_dni,
            },
        },
    }
    try:
        response = httpx.post(
            f"{MP_API_BASE}/v1/card_tokens",
            params={"public_key": MP_PUBLIC_KEY},
            json=payload,
            timeout=30.0,
        )
        data = response.json()
    except httpx.RequestError as exc:
        raise ValueError(f"Error de red al tokenizar tarjeta: {exc}") from exc
 
    if response.status_code not in (200, 201):
        error_msg = data.get("message", data.get("error", "Error al tokenizar tarjeta"))
        raise ValueError(f"MP Tokenización [{response.status_code}]: {error_msg}")
 
    token_id = data.get("id")
    if not token_id:
        raise ValueError("MP no devolvió un token válido")
 
    return token_id
 
def charge_card(
    *,
    token:           str,
    amount:          float,
    description:     str,
    payer_email:     str,
    installments:    int = 1,
    idempotency_key: str = "",
) -> dict:
    payload = {
        "transaction_amount": round(float(amount), 2),
        "token":              token,
        "description":        description,
        "installments":       installments,
        "payer": {
            "email": payer_email,
        },
    }

    headers = {
        "Authorization":     f"Bearer {MP_ACCESS_TOKEN}",
        "Content-Type":      "application/json",
        "X-Idempotency-Key": idempotency_key or token,
    }

    try:
        response = httpx.post(
            f"{MP_API_BASE}/v1/payments",
            json=payload,
            headers=headers,
            timeout=30.0,
        )
        data = response.json()
    except httpx.RequestError as exc:
        raise ValueError(f"Error de red al conectar con Mercado Pago: {exc}") from exc

    if response.status_code not in (200, 201):
        error_msg = data.get("message", data.get("error", "Error desconocido de Mercado Pago"))
        raise ValueError(f"Mercado Pago [{response.status_code}]: {error_msg}")

    return data
