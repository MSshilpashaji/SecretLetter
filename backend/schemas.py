from pydantic import BaseModel
from datetime import datetime

class LetterCreate(BaseModel):
    title: str
    recipient: str
    message: str
    unlock_date: datetime
