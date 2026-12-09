from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session

import models
import schemas
from database import engine, Base, SessionLocal
from fastapi.middleware.cors import CORSMiddleware
from fastapi import HTTPException

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def home():
    return {"message": "Hello, World!"}


# Create a new letter
@app.post("/letters")
def create_letter(letter: schemas.LetterCreate, db: Session = Depends(get_db)):

    new_letter = models.Letter(
        title=letter.title,
        recipient=letter.recipient,
        message=letter.message,
        unlock_date=letter.unlock_date
    )

    db.add(new_letter)
    db.commit()
    db.refresh(new_letter)

    return {
        "message": "Letter created successfully!",
        "letter_id": new_letter.id
    }


@app.get("/letters")
def get_letters(db: Session = Depends(get_db)):
    letters = db.query(models.Letter).all()

    return letters

from datetime import datetime

@app.get("/letters")
def get_letters(db: Session = Depends(get_db)):
    letters = db.query(models.Letter).all()

    result = []

    for letter in letters:
        unlocked = letter.unlock_date <= datetime.utcnow()

        result.append({
            "id": letter.id,
            "title": letter.title,
            "recipient": letter.recipient,
            "unlock_date": letter.unlock_date,
            "is_unlocked": unlocked,
            "message": letter.message if unlocked else None
        })

    return result

@app.delete("/letters/{letter_id}")
def delete_letter(letter_id: int, db: Session = Depends(get_db)):

    letter = db.query(models.Letter).filter(
        models.Letter.id == letter_id
    ).first()

    if letter is None:
        raise HTTPException(
            status_code=404,
            detail="Letter not found"
        )

    db.delete(letter)
    db.commit()

    return {"message": "Letter deleted successfully"}


@app.put("/letters/{letter_id}")
def update_letter(
    letter_id: int,
    updated_letter: schemas.LetterCreate,
    db: Session = Depends(get_db)
):
    letter = db.query(models.Letter).filter(
        models.Letter.id == letter_id
    ).first()

    if letter is None:
        raise HTTPException(
            status_code=404,
            detail="Letter not found"
        )

    letter.title = updated_letter.title
    letter.recipient = updated_letter.recipient
    letter.message = updated_letter.message
    letter.unlock_date = updated_letter.unlock_date

    db.commit()
    db.refresh(letter)

    return {
        "message": "Letter updated successfully",
        "letter_id": letter.id
    }

