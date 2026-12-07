from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.db import get_session
from models.models import BulkQuoteRequest, ContactMessage as ContactMessageModel
from schemas.contact_message import ContactMessage as ContactMessageSchema

admin_contacts = APIRouter(
    prefix="/contacts",
    tags=["Admin - Contacts"]
)

def _attach_quotes(session: Session, contacts: list) -> list:
    """Marca cada mensaje con su cotización (si vino del formulario de cotización)."""
    if not contacts:
        return contacts
    quotes = (
        session.query(BulkQuoteRequest)
        .filter(BulkQuoteRequest.contact_form_id.in_([c.id for c in contacts]))
        .all()
    )
    by_contact = {q.contact_form_id: q for q in quotes}
    for c in contacts:
        q = by_contact.get(c.id)
        c.quote_id = q.id if q else None
        c.quote_status = q.status.value if q else None
    return contacts


# Listar todos los mensajes de contacto
@admin_contacts.get("/", response_model=list[ContactMessageSchema])
async def get_contacts(session: Session = Depends(get_session)):
    try:
        contacts = (
            session.query(ContactMessageModel)
            .order_by(ContactMessageModel.created_at.desc())
            .all()
        )
        return _attach_quotes(session, contacts)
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
    _attach_quotes(session, [contact])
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
    _attach_quotes(session, [contact])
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