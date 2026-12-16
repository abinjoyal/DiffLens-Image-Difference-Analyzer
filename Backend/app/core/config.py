from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Image Difference Analyzer"
    API_V1_STR: str = "/api/v1"
    
    # Enable CORS for React frontend (default vite port 5173)
    BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    class Config:
        case_sensitive = True

settings = Settings()
