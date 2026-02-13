from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from models.models import Webinar, WebinarRegistration
from schemas.webinar_registration import (
    WebinarRegistrationCreate,
    WebinarRegistrationResponse
)
from config.db import get_session
from config.filter import analyze_text
from config.mail import send_webinar_email
from starlette.concurrency import run_in_threadpool
import requests
import os
from dotenv import load_dotenv

webinar_registrations = APIRouter(
    prefix="/webinar-registrations",
    tags=["webinar-registrations"]
)

load_dotenv()


def format_spanish_date(date_obj):
    """Formatea fecha en español sin depender de locale del sistema"""
    meses = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
    ]
    return f"{date_obj.day} de {meses[date_obj.month - 1]} de {date_obj.year}"


async def send_webinar_email_task(email_data: dict):
    """Tarea en segundo plano para enviar un correo de confirmación de webinar."""
    try:
        await run_in_threadpool(
            send_webinar_email,
            f"Nueva inscripción - {email_data['webinar_title']}",
            os.getenv("ADDRESS_SENDER"),  
            email_data
        )
        print(f" Email de webinar enviado exitosamente a {os.getenv('ADDRESS_SENDER')}")
    except Exception as e:
        print(f" Error al enviar email de webinar: {str(e)}")


@webinar_registrations.post("/", response_model=WebinarRegistrationResponse)
async def register_to_webinar(
    registration: WebinarRegistrationCreate,
    background_tasks: BackgroundTasks,
    session: Session = Depends(get_session)
):
    """Registra a un usuario en un webinar con validaciones anti-spam."""
    try:
        # Verificar que el webinar exista y esté activo
        webinar = session.query(Webinar).filter(
            Webinar.id == registration.webinar_id,
            Webinar.is_active == 1
        ).first()
        
        if not webinar:
            raise HTTPException(
                status_code=404, 
                detail="El webinar seleccionado no existe o ya no está disponible."
            )

        # Evitar registros duplicados
        existing = session.query(WebinarRegistration).filter(
            WebinarRegistration.webinar_id == registration.webinar_id,
            WebinarRegistration.email == registration.email
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=400, 
                detail="Este correo electrónico ya está registrado para este webinar."
            )

        # Validar contenido (anti-spam)
        campos_a_validar = ["first_name", "last_name", "company", "message"]
        for campo in campos_a_validar:
            valor = getattr(registration, campo)
            if valor:
                try:
                    score = analyze_text(valor)
                    print(f" Análisis de toxicidad - Campo '{campo}': {score}")
                    
                    if score is not None and score > 0.6:
                        # Mensajes más específicos según el campo
                        campo_nombres = {
                            "first_name": "nombres",
                            "last_name": "apellidos",
                            "company": "empresa",
                            "message": "mensaje"
                        }
                        raise HTTPException(
                            status_code=400, 
                            detail=f"El contenido del campo '{campo_nombres.get(campo, campo)}' parece inapropiado o spam. Por favor, ingrese información válida."
                        )
                        
                except requests.exceptions.RequestException as req_err:
                    print(f" Servicio de análisis de texto no disponible: {req_err}")
                    # Permitir el registro si el servicio anti-spam está caído
                    # Si prefieres bloquear cuando el servicio está caído, descomenta la siguiente línea:
                    # raise HTTPException(status_code=503, detail="Servicio de validación temporalmente no disponible. Por favor, intente más tarde.")
                    pass
                    
                except HTTPException:
                    # Re-lanzar las HTTPException de validación
                    raise
                    
                except Exception as e:
                    print(f" Error inesperado al validar '{campo}': {str(e)}")
                    # Continuar con el registro a pesar del error de validación
                    pass

        # Crear registro en la base de datos
        new_registration = WebinarRegistration(**registration.model_dump())
        session.add(new_registration)
        session.commit()
        session.refresh(new_registration)
        
        print(f" Registro guardado exitosamente: {new_registration.email} - Webinar: {webinar.title}")

        # Preparar datos para el email
        email_data = {
            "webinar_title": webinar.title,
            "event_date": format_spanish_date(webinar.event_date),
            "start_time": str(webinar.start_time),
            "end_time": str(webinar.end_time),
            "first_name": new_registration.first_name,
            "last_name": new_registration.last_name,
            "email": new_registration.email,
            "phone": new_registration.phone,
            "company": new_registration.company,
            "message": new_registration.message or "Sin mensaje adicional"
        }

        # Enviar email en segundo plano
        background_tasks.add_task(send_webinar_email_task, email_data)
        print(f" Tarea de envío de email agregada para {new_registration.email}")

        return new_registration

    except HTTPException:
        session.rollback()
        raise
        
    except Exception as e:
        session.rollback()
        print(f" Error general en registro de webinar: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error al procesar la inscripción. Por favor, intente nuevamente."
        )