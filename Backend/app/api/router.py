from fastapi import APIRouter
from app.api.routes import image_analysis

api_router = APIRouter()
api_router.include_router(image_analysis.router, tags=["Image Analysis"])
