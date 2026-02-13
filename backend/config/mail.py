from fastapi import HTTPException
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from string import Template
import os
from dotenv import load_dotenv

# Cargar las variables de entorno desde el archivo .env
load_dotenv()


def send_email(subject: str, recipient: str, form_data: dict):
    """
    Envía un correo electrónico de formulario de contacto.
    
    Args:
        subject (str): Asunto del correo.
        recipient (str): Dirección de correo del destinatario.
        form_data (dict): Datos del formulario para incluir en el correo.
    
    Returns:
        str: Mensaje de éxito.
    
    Raises:
        HTTPException: Si ocurre un error al enviar el correo.
    """
    try:
        # Obtener las credenciales de las variables de entorno
        sender_email = os.getenv("EMAIL_ADDRESS")
        sender_password = os.getenv("EMAIL_PASSWORD")
        smtp_server = os.getenv("SMTP_SERVER")
        smtp_port = int(os.getenv("SMTP_PORT", 465))
        
        # Comprobar si todas las variables de entorno necesarias están presentes
        if not all([sender_email, sender_password, smtp_server, smtp_port]):
            raise ValueError("Faltan variables de entorno necesarias para enviar el correo.")
        
        # Leer la plantilla HTML para el correo de contacto
        with open("templates/email.html", "r", encoding="utf-8") as f:
            html_content = f.read()
        
        # Reemplazar los placeholders en la plantilla por los datos del formulario
        template = Template(html_content)
        html_message = template.safe_substitute(
            sender_first_name=form_data["sender_first_name"],
            sender_last_name=form_data["sender_last_name"],
            sender_email=form_data["sender_email"],
            sender_phone=form_data["sender_phone"],
            sender_company=form_data["sender_company"],
            message=form_data["message"]
        )
        
        # Crear el mensaje de correo utilizando MIMEMultipart
        msg = MIMEMultipart()
        msg["From"] = sender_email
        msg["To"] = recipient
        msg["Subject"] = subject
        msg.attach(MIMEText(html_message, "html"))
        
        # Conectar al servidor SMTP_SSL
        with smtplib.SMTP_SSL(smtp_server, smtp_port) as server:
            print("✅ Conexión exitosa al servidor SMTP")
            server.login(sender_email, sender_password)
            print("✅ Login exitoso")
            response = server.sendmail(sender_email, recipient, msg.as_string())
        
        if response:
            print("⚠️ Errores al enviar el correo:")
            print(response)
        else:
            print(f"✅ Email de contacto enviado exitosamente a {recipient}")
        
        return "Email sent successfully"
    
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except smtplib.SMTPException as smtp_e:
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo (SMTP): {str(smtp_e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo: {str(e)}")


def send_webinar_email(subject: str, recipient: str, webinar_data: dict):
    """
    Envía un correo electrónico de notificación de inscripción a webinar.
    
    Args:
        subject (str): Asunto del correo.
        recipient (str): Dirección de correo del destinatario (empresa).
        webinar_data (dict): Datos del webinar y del inscrito.
    
    Returns:
        str: Mensaje de éxito.
    
    Raises:
        HTTPException: Si ocurre un error al enviar el correo.
    """
    try:
        # Obtener las credenciales de las variables de entorno
        sender_email = os.getenv("EMAIL_ADDRESS")
        sender_password = os.getenv("EMAIL_PASSWORD")
        smtp_server = os.getenv("SMTP_SERVER")
        smtp_port = int(os.getenv("SMTP_PORT", 465))
        
        # Comprobar si todas las variables de entorno necesarias están presentes
        if not all([sender_email, sender_password, smtp_server, smtp_port]):
            raise ValueError("Faltan variables de entorno necesarias para enviar el correo.")
        
        # Leer la plantilla HTML para el correo de webinar
        with open("templates/webinar.html", "r", encoding="utf-8") as f:
            html_content = f.read()
        
        # Reemplazar los placeholders en la plantilla por los datos del webinar
        template = Template(html_content)
        html_message = template.safe_substitute(
            webinar_title=webinar_data["webinar_title"],
            event_date=webinar_data["event_date"],
            start_time=webinar_data["start_time"],
            end_time=webinar_data["end_time"],
            first_name=webinar_data["first_name"],
            last_name=webinar_data["last_name"],
            email=webinar_data["email"],
            phone=webinar_data["phone"],
            company=webinar_data["company"],
            message=webinar_data["message"]
        )
        
        # Crear el mensaje de correo utilizando MIMEMultipart
        msg = MIMEMultipart()
        msg["From"] = sender_email
        msg["To"] = recipient
        msg["Subject"] = subject
        msg.attach(MIMEText(html_message, "html"))
        
        # Conectar al servidor SMTP_SSL
        with smtplib.SMTP_SSL(smtp_server, smtp_port) as server:
            print(" Conexión exitosa al servidor SMTP")
            server.login(sender_email, sender_password)
            print(" Login exitoso")
            response = server.sendmail(sender_email, recipient, msg.as_string())
        
        if response:
            print(" Errores al enviar el correo:")
            print(response)
        else:
            print(f" Email de webinar enviado exitosamente a {recipient}")
        
        return "Email sent successfully"
    
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except smtplib.SMTPException as smtp_e:
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo (SMTP): {str(smtp_e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo: {str(e)}")


# Ejemplo de uso
if __name__ == "__main__":
    # Prueba del formulario de contacto
    example_contact_data = {
        "sender_first_name": "John",
        "sender_last_name": "Doe",
        "sender_email": "john.doe@example.com",
        "sender_phone": "123456789",
        "sender_company": "Diajo sac",
        "message": "Este es un correo de prueba."
    }
    
    # Prueba del webinar
    example_webinar_data = {
        "webinar_title": "Capacitación en Trabajos en Altura",
        "event_date": "15 de febrero de 2026",
        "start_time": "10:00",
        "end_time": "12:00",
        "first_name": "María",
        "last_name": "García",
        "email": "maria.garcia@example.com",
        "phone": "987654321",
        "company": "Tech Corp",
        "message": "Estoy muy interesada en el webinar"
    }
    
    try:
        # Prueba contacto
        print(send_email("Asunto de prueba", "admin@diajosac.com", example_contact_data))
        
        # Prueba webinar
        print(send_webinar_email("Nueva Inscripción Webinar", "admin@diajosac.com", example_webinar_data))
    except HTTPException as e:
        print(f"Error: {e.detail}")