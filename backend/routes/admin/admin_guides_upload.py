"""
backend/routes/admin/admin_guides_upload.py

Endpoint adicional para procesar Word → JSON → PDF al crear una guía.
Agregar este router en main.py junto al admin_guides existente.
"""

import os
import subprocess
import json
import shutil
from math import ceil
from pathlib import Path

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from config.db import get_session
from models.models import Guide as GuideModel
from schemas.guide import Guide as GuideSchema

# ─────────────────────────────────────────────
# Rutas base del pipeline (ajusta si es necesario)
# ─────────────────────────────────────────────
BASE_DIR   = Path(__file__).resolve().parents[2]   # raíz del backend
WORD_DIR   = BASE_DIR / "word"
DATA_DIR   = BASE_DIR / "pdf" / "data"
OUTPUT_DIR = BASE_DIR / "pdf" / "output"

# Scripts Node.js
WORD_TO_JSON_SCRIPT = BASE_DIR / "pdf" / "scripts" / "word-to-json-structured.js"
GEN_PDF_SCRIPT      = BASE_DIR / "pdf" / "templates" / "generate_pdf.js"

# Asegurar carpetas
for d in (WORD_DIR, DATA_DIR, OUTPUT_DIR):
    d.mkdir(parents=True, exist_ok=True)


admin_guides_upload = APIRouter(
    prefix="/guides",
    tags=["Admin - Guides Upload"]
)


def _next_guide_id(session: Session) -> int:
    """Obtiene el próximo ID auto-incremental para nombrar archivos."""
    from sqlalchemy import func
    existing_ids = set(
        row[0] for row in session.query(GuideModel.id).order_by(GuideModel.id).all()
    )
    guide_id = 1
    while guide_id in existing_ids:
        guide_id += 1


def _run_node(script: Path, *args: str):
    """Ejecuta un script Node.js y lanza excepción si falla."""
    cmd = ["node", str(script), *args]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(result.stderr or result.stdout)
    return result.stdout


# ─────────────────────────────────────────────
# POST /admin/guides/upload
# Recibe: título, descripción, image_url (ya en Cloudinary), archivo .docx
# Devuelve: la guía creada con la ruta del PDF
# ─────────────────────────────────────────────
@admin_guides_upload.post("/upload", response_model=GuideSchema)
async def create_guide_with_docx(
    title:       str        = Form(...),
    description: str        = Form(...),
    image_url:   str        = Form(...),
    docx_file:   UploadFile = File(...),
    session:     Session    = Depends(get_session),
):
    # 1️⃣  Determinar ID del nuevo registro
    guide_id    = _next_guide_id(session)
    padded_id   = str(guide_id).zfill(2)          # "01", "02", …
    docx_name   = f"guia-{padded_id}.docx"
    json_name   = f"guia-{padded_id}.json"
    pdf_name    = f"guia-{padded_id}.pdf"

    docx_path   = WORD_DIR   / docx_name
    json_path   = DATA_DIR   / json_name
    pdf_path    = OUTPUT_DIR / pdf_name

    try:
        # 2️⃣  Guardar el .docx en /word
        with open(docx_path, "wb") as f:
            shutil.copyfileobj(docx_file.file, f)

        # 3️⃣  Word → JSON  (el script lee todos los .docx en /word)
        #     Pasamos el id como argumento para que procese solo este archivo.
        #     Si tu script no acepta argumento de id, ajusta aquí.
        _run_node(WORD_TO_JSON_SCRIPT, padded_id)

        if not json_path.exists():
            raise RuntimeError(f"No se generó {json_name}")

        # 4️⃣  JSON → PDF
        _run_node(GEN_PDF_SCRIPT, str(guide_id))

        if not pdf_path.exists():
            raise RuntimeError(f"No se generó {pdf_name}")

        # 5️⃣  Ruta pública del PDF (ajusta el prefijo según tu servidor)
        pdf_url = f"/static/pdf/output/{pdf_name}"

        # 6️⃣  Guardar en base de datos
        new_guide = GuideModel(
            title       = title,
            description = description,
            image_url   = image_url,
            file_name   = pdf_url,
        )
        session.add(new_guide)
        session.commit()
        session.refresh(new_guide)
        return new_guide

    except Exception as exc:
        # Limpiar archivos parciales si algo falla
        for p in (docx_path, json_path, pdf_path):
            if p.exists():
                p.unlink(missing_ok=True)
        session.rollback()
        raise HTTPException(status_code=500, detail=str(exc))