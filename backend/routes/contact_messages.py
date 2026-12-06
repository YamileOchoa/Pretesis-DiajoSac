import logging
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.future import select
from config.db import get_session
from schemas.contact_message import ContactMessageCreate, ContactMessage as ContactMessageSchema
from models.models import ContactMessage as ContactMessageModel
from config.mail import send_email
from sqlalchemy.orm import Session
import os
from dotenv import load_dotenv
from config.filter import analyze_text
import requests
from starlette.concurrency import run_in_threadpool  # Para ejecutar tareas bloqueantes en un hilo separado

logger = logging.getLogger(__name__)

# Crear el enrutador para los endpoints relacionados con los mensajes de contacto
contact_form_router = APIRouter(prefix="/contact-forms", tags=["contact-forms"])
load_dotenv()  # Cargar variables de entorno del archivo .env

async def send_email_task(contact_form_dict):
    """
    Tarea en segundo plano para enviar un correo con los datos del mensaje de contacto.
    """
    # Ejecuta send_email en un hilo separado para no bloquear el hilo principal de la API
    await run_in_threadpool(send_email, "Diajo Web Solicitud", os.getenv("ADDRESS_SENDER"), contact_form_dict)

@contact_form_router.post("/")
async def create_contact_form(contact_message_data: ContactMessageCreate, background_tasks: BackgroundTasks, session: Session = Depends(get_session)):
    """
    Crea un nuevo mensaje de contacto y lo inserta en la base de datos.

    Args:
        contact_message_data (ContactMessageCreate): Datos del mensaje de contacto a crear.
        background_tasks (BackgroundTasks): Tareas en segundo plano.

    Returns:
        ContactMessage: El mensaje de contacto creado.

    Raises:
        HTTPException: Si ocurre un error al insertar el mensaje o al enviar el correo.
    """
    try:
        campos_a_validar = ["sender_first_name", "sender_last_name", "sender_email", "sender_phone", "sender_company", "message"]

        # Validar el contenido de los campos
        for campo in campos_a_validar:
            valor = getattr(contact_message_data, campo)
            if valor:  # Verificar que no esté vacío
                print(valor)
                try:
                    score = analyze_text(valor)
                    print(f"Toxicity Score para {campo}: {score}")  # Para depuración
                    if score is not None and score > 0.6:  # Ajusta el umbral si es necesario
                        raise HTTPException(status_code=400, detail=f"El contenido es inapropiado.")
                except requests.exceptions.RequestException:
                    raise HTTPException(status_code=503, detail="Servicio de análisis de texto no disponible.")
       
        # Insertar los datos del mensaje de contacto en la base de datos
        new_contact_message = ContactMessageModel(**contact_message_data.model_dump())  # Usar model_dump

        session.add(new_contact_message)
        session.commit()
        session.refresh(new_contact_message)

        # Agregar la tarea de envío de correo en segundo plano
        background_tasks.add_task(send_email_task, contact_message_data.model_dump())  # Usar model_dump

        # Devolver el mensaje de contacto insertado con sus datos
        return new_contact_message

    except HTTPException:
        session.rollback()
        raise
    except SQLAlchemyError:
        session.rollback()
        logger.exception("Error de base de datos al guardar formulario de contacto")
        raise HTTPException(
            status_code=503,
            detail="El servicio de base de datos no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos.",
        )
    except Exception:
        session.rollback()
        logger.exception("Error inesperado al procesar formulario de contacto")
        raise HTTPException(
            status_code=500,
            detail="Error al enviar el mensaje de contacto. Por favor, intenta nuevamente.",
        )
