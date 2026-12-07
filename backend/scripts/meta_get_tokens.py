"""
Obtiene el token de Página (que no expira) y el ID de Instagram a partir de un token corto.

Uso (desde la carpeta backend):
    python scripts/meta_get_tokens.py <TOKEN_CORTO_DE_USUARIO>

Requiere META_APP_ID y META_APP_SECRET en el .env.
El token corto se genera en https://developers.facebook.com/tools/explorer
con los permisos: pages_show_list, pages_manage_posts, pages_read_engagement,
instagram_basic, instagram_content_publish.
"""
import os
import sys

import httpx
from dotenv import load_dotenv

load_dotenv()

GRAPH = f"https://graph.facebook.com/{os.getenv('META_GRAPH_VERSION', 'v25.0')}"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Uso: python scripts/meta_get_tokens.py <TOKEN_CORTO_DE_USUARIO>")

    app_id = os.getenv("META_APP_ID")
    app_secret = os.getenv("META_APP_SECRET")
    if not app_id or not app_secret:
        sys.exit("Faltan META_APP_ID y META_APP_SECRET en el .env")

    short_token = sys.argv[1]

    # 1) Token corto -> token largo de usuario (~60 días)
    response = httpx.get(
        f"{GRAPH}/oauth/access_token",
        params={
            "grant_type": "fb_exchange_token",
            "client_id": app_id,
            "client_secret": app_secret,
            "fb_exchange_token": short_token,
        },
        timeout=30,
    )
    if response.status_code >= 400:
        sys.exit(f"Error al canjear el token: {response.text}")
    long_token = response.json()["access_token"]

    # 2) Páginas administradas, con su token y su cuenta de Instagram vinculada
    response = httpx.get(
        f"{GRAPH}/me/accounts",
        params={
            "fields": "id,name,access_token,instagram_business_account",
            "access_token": long_token,
        },
        timeout=30,
    )
    if response.status_code >= 400:
        sys.exit(f"Error al listar páginas: {response.text}")

    pages = response.json().get("data", [])
    if not pages:
        sys.exit("No se encontraron páginas. Revisa que tu usuario sea admin de la Página y que concediste los permisos.")

    for page in pages:
        ig = page.get("instagram_business_account", {}).get("id")
        print("=" * 60)
        print(f"Página: {page['name']}")
        print(f"META_PAGE_ID={page['id']}")
        print(f"META_PAGE_ACCESS_TOKEN={page['access_token']}")
        print(f"META_IG_USER_ID={ig or '(esta Página no tiene Instagram vinculado)'}")
    print("=" * 60)
    print("Copia los valores de tu Página al .env. No los compartas ni los subas a Git.")


if __name__ == "__main__":
    main()