from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import ContactMessage as ContactMessageModel
from schemas.contact_message import ContactMessage as ContactMessageSchema

admin_contacts = APIRouter(
    prefix="/contacts",
    tags=["Admin - Contacts"]
)

# Listar todos los mensajes de contacto
@admin_contacts.get("/", response_model=list[ContactMessageSchema])
async def get_contacts(session: Session = Depends(get_session)):
    try:
        contacts = (
            session.query(ContactMessageModel)
            .order_by(ContactMessageModel.created_at.desc())
            .all()
        )
        return contacts
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    
# Obtener mensaje por ID
@admin_contacts.get("/{id}", response_model=ContactMessageSchema)
async def get_contact(id: int, session: Session = Depends(get_session)):
    contact = session.query(ContactMessageModel).filter(
        ContactMessageModel.id == id
    ).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado")
    return contact

@admin_contacts.patch("/{id}/respond", response_model=ContactMessageSchema)
async def toggle_respond_contact(id: int, session: Session = Depends(get_session)):
    contact = session.query(ContactMessageModel).filter(
        ContactMessageModel.id == id
    ).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado")
    contact.is_responded = not contact.is_responded
    session.commit()
    session.refresh(contact)
    return contact

# Eliminar mensaje
@admin_contacts.delete("/{id}")
async def delete_contact(
    id: int,
    session: Session = Depends(get_session)
):
    contact = session.query(ContactMessageModel).filter(
        ContactMessageModel.id == id
    ).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado")

    session.delete(contact)
    session.commit()
    return {"message": "Mensaje eliminado exitosamente"}