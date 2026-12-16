import axios from 'axios';

// Replace with your actual FastAPI backend URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const analyzeImages = async (originalFile, comparisonFile) => {
  try {
    const formData = new FormData();
    formData.append('original', originalFile);
    formData.append('comparison', comparisonFile);

    // This points to the /analyze endpoint in your FastAPI backend
    const response = await axios.post(`${API_BASE_URL}/analyze`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error analyzing images:', error);
    
    // Provide user-friendly error messages
    if (error.response) {
      // The request was made and the server responded with a status code outside of 2xx
      throw new Error(error.response.data.message || 'Server error occurred during analysis.');
    } else if (error.request) {
      // The request was made but no response was received
      throw new Error('Unable to reach the server. Please ensure the FastAPI backend is running.');
    } else {
      // Something happened in setting up the request
      throw new Error('An unexpected error occurred.');
    }
  }
};
