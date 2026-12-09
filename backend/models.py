from sqlalchemy import Column, Integer, String, Text, DateTime
from database import Base
from datetime import datetime

class Letter(Base):
    __tablename__ = "letters"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    recipient = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    unlock_date = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)