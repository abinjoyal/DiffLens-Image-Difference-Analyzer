from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.schemas.difference_schema import ImageAnalysisResponse
from app.services.comparison_service import ComparisonService

router = APIRouter()

@router.post("/analyze", response_model=ImageAnalysisResponse)
async def analyze_images(
    original: UploadFile = File(...),
    comparison: UploadFile = File(...),
    expected_count: int = Form(3),
):
    # Basic validation
    if not original.content_type.startswith("image/") or not comparison.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded files must be images")
    
    try:
        # Read file bytes directly into memory
        original_bytes = await original.read()
        comparison_bytes = await comparison.read()

        # Send to OpenCV comparison service
        response = ComparisonService.compare_images(
            original_bytes,
            comparison_bytes,
            expected_count=expected_count,
        )
        return response
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing images: {str(e)}")
