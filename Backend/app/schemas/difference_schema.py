from pydantic import BaseModel
from typing import List, Optional


class NormalizedCoordinates(BaseModel):
    x: float
    y: float
    width: float
    height: float


class CoordinateBox(BaseModel):
    x: int
    y: int
    width: int
    height: int
    normalized: NormalizedCoordinates


class DifferenceItem(BaseModel):
    id: int
    difference_id: int
    type: str  # e.g., "changed", "added", "removed", "moved"
    label: str  # e.g., "Object-level difference"
    description: str
    x: int
    y: int
    width: int
    height: int
    original_coordinates: CoordinateBox
    comparison_coordinates: CoordinateBox
    confidence: float
    confidence_score: float
    validation_status: str  # "verified" | "needs_review"


class ImageAnalysisResponse(BaseModel):
    expected_differences: int
    total_differences: int
    validated_differences: int
    needs_manual_review: bool
    review_reason: Optional[str] = None
    differences: List[DifferenceItem]
