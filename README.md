# DiffLens — Image Difference Analyzer

An AI-powered visual comparison web app that detects, verifies, and highlights object-level differences between two images.

## Concept

1. **Upload:** Provide an **Original Reference** image and a **Comparison** image in the React UI.
2. **Preprocess & Align:** The FastAPI backend resizes and aligns both images using ORB + rigid affine estimation (`estimateAffinePartial2D`) without perspective skew, picking the highest-SSIM alignment.
3. **Detect & Verify:** Computes SSIM + perceptual Lab color difference, merges nearby fragments, removes duplicates via Non-Maximum Suppression (NMS), and validates each candidate region independently to filter out compression, lighting, or anti-aliasing noise.
4. **Visualize:** Displays validated findings in **Swipe Slider** and **Side-by-Side** views using non-obstructive outline circles with numbered arrow badges (`1, 2, 3...`), confidence scores, and manual-review flags when the count differs from the expected target.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Axios, Lucide Icons
- **Backend:** FastAPI, OpenCV (`opencv-python`), scikit-image (`SSIM`), NumPy, Pydantic

## Project Structure

```text
├── backend/
│   ├── app/
│   │   ├── api/routes/image_analysis.py   # POST /analyze endpoint
│   │   ├── schemas/difference_schema.py   # Structured JSON response models
│   │   └── services/comparison_service.py # Alignment, SSIM + Lab verification, NMS
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/results/            # ComparisonViewer, ImageSlider, DifferenceMarker
    │   ├── components/upload/             # ImageUploader
    │   └── services/api.js                # Backend API client
    └── package.json
```

## How to Run

### 1. Backend (FastAPI)
```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

