from sqlalchemy import create_engine, MetaData
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv
from fastapi import HTTPException

# Cargar las variables de entorno desde el archivo .env
load_dotenv()

# Obtener la URL de la base de datos desde las variables de entorno
DATABASE_URL = os.getenv('DATABASE_URL')

# Verificar que la variable de entorno esté configurada
if DATABASE_URL is None:
    raise HTTPException(status_code=500, detail="DATABASE_URL is not set in environment variables")

# Crear el motor de la base de datos utilizando la URL obtenida
# Agregamos configuraciones para manejar el pool de conexiones
engine = create_engine(
    DATABASE_URL,
    echo=True,  # Imprime las consultas SQL generadas
    pool_size=10,  # Número máximo de conexiones en el pool
    max_overflow=20,  # Número máximo de conexiones adicionales permitidas fuera del pool
    pool_recycle=3600,  # Recicla las conexiones después de 1 hora
    pool_timeout=30,  # Tiempo de espera para obtener una conexión del pool
    pool_pre_ping=True,  # Verifica que la conexión sea válida antes de usarla
)

# Crear una instancia de MetaData (opcional)
meta = MetaData()

# Configuración de la sesión de SQLAlchemy
# La sesión se utiliza para realizar las transacciones en la base de datos
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Función para obtener una sesión de base de datos
# El patrón de generador (yield) garantiza que la sesión se cierre correctamente
def get_session():
    session = SessionLocal()
    try:
        yield session  # Devuelve la sesión para su uso
    except Exception as e:
        session.rollback()  # En caso de error, asegurarse de hacer rollback
        # SOLUCIÓN: Re-lanzar HTTPException tal cual, sin modificar el mensaje
        # Si ya es una HTTPException,
        # la re-lanzamos sin cambios
        if isinstance(e, HTTPException):
            raise e
        # Solo para errores de base de datos reales (no HTTPException), agregar contexto
        raise HTTPException(status_code=500, detail=f"Error de base de datos: {str(e)}")
    finally:
        session.close()  # Asegura que la sesión sea cerrada después de su uso