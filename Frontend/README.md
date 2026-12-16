# DiffLens — Image Difference Analyzer

Professional React/Vite frontend concept for comparing two images and highlighting detected differences.

## Features
- Original + comparison image upload
- Drag/drop-style upload UI
- Analysis loading state
- Side-by-side comparison workspace
- Red numbered difference markers
- Difference list with confidence
- Selected finding details
- Responsive layout
- Export/reset UI placeholders

## Run
```bash
npm install
npm run dev
```

## Backend contract
Connect `src/services/imageAnalysisApi.js` to your FastAPI backend. Expected result can contain:
```json
{"differences":[{"id":1,"type":"Object Added","label":"Chair","confidence":96,"x":420,"y":280,"width":80,"height":100}]}
```
Map backend pixel coordinates to rendered image coordinates in `coordinateUtils.js`.
