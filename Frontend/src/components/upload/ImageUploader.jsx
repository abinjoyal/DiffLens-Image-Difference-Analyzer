import React, { useState, useRef } from 'react';
import { UploadCloud, X, AlertCircle } from 'lucide-react';

const MAX_SIZE_MB = 10;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ImageUploader = ({ label, selectedImage, onImageSelected, onClear }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  // Validate format and size
  const validateFile = (file) => {
    if (!file) return false;
    
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Invalid format. Please upload JPG, PNG, or WEBP.');
      return false;
    }
    
    if (file.size > MAX_SIZE_BYTES) {
      setError(`File size exceeds ${MAX_SIZE_MB}MB.`);
      return false;
    }
    
    setError(null);
    return true;
  };

  const handleFile = (file) => {
    if (validateFile(file)) {
      // Create a local URL to show preview immediately
      const previewUrl = URL.createObjectURL(file);
      onImageSelected({ file, previewUrl });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full flex flex-col gap-2">
      <p className="text-sm font-medium text-gray-700">{label}</p>
      
      {!selectedImage ? (
        // Upload Area
        <div 
          className={`relative h-72 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer
            ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}
            ${error ? 'border-red-300 bg-red-50' : ''}
          `}
          onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); }}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input 
            ref={inputRef}
            type="file" 
            className="hidden" 
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
          />
          
          <div className="flex flex-col items-center gap-4 p-6 text-center">
            <div className={`p-4 rounded-full shadow-sm transition-colors ${dragActive ? 'bg-blue-100' : 'bg-white'}`}>
              <UploadCloud className={`w-10 h-10 ${dragActive ? 'text-blue-600' : 'text-blue-500'}`} />
            </div>
            <div>
              <p className="text-base font-semibold text-gray-800">
                Click to upload <span className="font-normal">or drag and drop</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">PNG, JPG or WEBP (max {MAX_SIZE_MB}MB)</p>
            </div>
          </div>
        </div>
      ) : (
        // Preview Area
        <div className="relative h-72 rounded-xl border border-gray-200 overflow-hidden bg-gray-900 group">
          <img 
            src={selectedImage.previewUrl} 
            alt={label} 
            className="w-full h-full object-contain"
          />
          
          {/* Overlay that appears on hover to remove image */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
             <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  // Revoke the object URL to avoid memory leaks
                  URL.revokeObjectURL(selectedImage.previewUrl);
                  onClear(); 
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-all transform hover:scale-105 shadow-sm"
             >
               <X className="w-5 h-5" /> Remove Image
             </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 mt-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
