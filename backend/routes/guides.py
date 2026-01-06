from fastapi import APIRouter, HTTPException, Depends
from fastapi_pagination import Page, Params, add_pagination
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy.orm import Session
from sqlalchemy.future import select

from models.models import Guide as GuideModel
from schemas.guide import Guide as GuideSchema
from config.db import get_session

# Definimos el router con el prefijo `/api`
guide = APIRouter(prefix="/guides", tags=["guides"])

# Añadimos soporte para paginación
add_pagination(guide)

@guide.get("/", response_model=Page[GuideSchema])
async def get_guides(
    params: Params = Depends(),
    session: Session = Depends(get_session),
):

    query = select(GuideModel)  

    return paginate(session, query, params)  


@guide.get("/{id}", response_model= GuideSchema)
async def get_guide(id: int, session: Session = Depends(get_session)):
    """
    Devuelve una guía por su ID.

    Parameters:
        id: El ID de la guía que se desea obtener.

    Returns:
        GuideSchema: El objeto de guía con el ID especificado.

    Raises:
        HTTPException: Si no se encuentra la guía.
    """
    guide_row = session.query(GuideModel).filter(GuideModel.id == id).first()


    if guide_row is None:
        raise HTTPException(status_code=404, detail="Guide not found")

    return guide_row
