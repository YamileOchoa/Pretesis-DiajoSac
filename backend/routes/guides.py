import logging
import os
import subprocess
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import FileResponse
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from sqlalchemy import or_

logger = logging.getLogger(__name__)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PDF_DIR = os.path.join(BASE_DIR, "pdf", "output")
JSON_DIR = os.path.join(BASE_DIR, "pdf", "data")

from models.models import Guide as GuideModel
from schemas.guide import Guide as GuideSchema
from config.db import get_session

guide = APIRouter(prefix="/guides", tags=["guides"])
add_pagination(guide)

# -------------------- LISTAR --------------------
@guide.get("/", response_model=Page[GuideSchema])
async def get_guides(
    params: Params = Depends(),
    search: str | None = None,
    session: Session = Depends(get_session),
):
    query = select(GuideModel)

    if search:
        query = query.where(
            or_(
                GuideModel.title.ilike(f"%{search}%"),
                GuideModel.description.ilike(f"%{search}%")
            )
        )

    return paginate(session, query, params)

# -------------------- BUSCAR --------------------
@guide.get("/search")
def search_guides(
    q: str,
    session: Session = Depends(get_session),
):
    return (
        session.query(GuideModel)
        .filter(
            or_(
                GuideModel.title.ilike(f"%{q}%"),
                GuideModel.description.ilike(f"%{q}%"),
            )
        )
        .all()
    )

# -------------------- DETALLE --------------------
@guide.get("/{id}", response_model=GuideSchema)
async def get_guide(id: int, session: Session = Depends(get_session)):
    guide_row = session.query(GuideModel).filter(GuideModel.id == id).first()

    if guide_row is None:
        raise HTTPException(status_code=404, detail="Guide not found")

    return guide_row

# -------------------- PDF DINÁMICO --------------------
@guide.get("/{id}/pdf")
def get_guide_pdf(
    id: int,
    session: Session = Depends(get_session),
):
    pdf_filename = f"guia-{id:02d}.pdf"
    pdf_path = os.path.join(PDF_DIR, pdf_filename)
    json_path = os.path.join(JSON_DIR, f"guia-{id:02d}.json")

    if not os.path.exists(json_path):
        raise HTTPException(status_code=404, detail="JSON no encontrado")

    # 🔹 Generar PDF si no existe
    if not os.path.exists(pdf_path):
        subprocess.run(
            ["node", "pdf/generate_pdf.js", str(id)],
            cwd=BASE_DIR,
            check=True
        )

    # 🔹 GUARDAR SIEMPRE EN BD
    try:
        guide_row = session.query(GuideModel).filter(
            GuideModel.id == id
        ).first()

        if guide_row and guide_row.file_name != pdf_filename:
            guide_row.file_name = pdf_filename
            session.commit()
            session.refresh(guide_row)
    except SQLAlchemyError:
        session.rollback()
        logger.warning("No se pudo actualizar file_name de la guía %s en BD", id, exc_info=True)

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=pdf_filename
    )
