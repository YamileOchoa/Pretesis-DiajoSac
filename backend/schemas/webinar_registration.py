from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


class WebinarRegistrationBase(BaseModel):
    webinar_id: int

    first_name: str
    last_name: str

    email: EmailStr
    phone: str
    company: str

    message: Optional[str] = None


class WebinarRegistrationCreate(WebinarRegistrationBase):
    pass

class WebinarRegistrationResponse(WebinarRegistrationBase):
    id: int
    created_at: datetime
    is_responded: bool = False
    webinar_title: Optional[str] = None

    class Config:
        from_attributes = True
        
class WebinarRegistrationResponse(WebinarRegistrationBase):
    id: int
    created_at: datetime
    is_responded: bool = False

    class Config:
        from_attributes = True
