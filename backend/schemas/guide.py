from pydantic import BaseModel
from datetime import datetime

class GuideBase(BaseModel):
    title: str
    description: str
    image_url: str
    file_name: str
    created_at: datetime

    class Config:
        from_attributes = True  # Esto permite que se pueda trabajar con objetos ORM (como SQLAlchemy)


class Guide(GuideBase):
    id: int  # Agregamos el id para que se pueda retornar en la respuesta

    class Config:
        from_attributes = True

class GuideCreate(BaseModel):
    title: str
    description: str
    image_url: str
    file_name: str

    class Config:
        from_attributes = True

