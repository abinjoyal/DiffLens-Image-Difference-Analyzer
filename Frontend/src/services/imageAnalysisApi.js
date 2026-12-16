// Replace this mock with your FastAPI API client.
// POST /analyze-images with multipart/form-data: original, comparison.
export async function analyzeImages(original, comparison) {
  const form = new FormData();
  form.append("original", original);
  form.append("comparison", comparison);
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/analyze-images`, {
    method: "POST", body: form
  });
  if (!response.ok) throw new Error("Image analysis failed");
  return response.json();
}
