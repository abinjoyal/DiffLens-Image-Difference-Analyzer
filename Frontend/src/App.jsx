import React, { useState } from 'react';
import { Loader2, AlertCircle, Target } from 'lucide-react';
import ImageUploader from './components/upload/ImageUploader';
import ComparisonViewer from './components/results/ComparisonViewer';
import { analyzeImages } from './services/api';

function App() {
  // Application states
  const [showResult, setShowResult] = useState(false);
  
  // Image states
  const [originalImage, setOriginalImage] = useState(null);
  const [comparisonImage, setComparisonImage] = useState(null);
  
  // API states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [apiError, setApiError] = useState(null);

  const handleAnalyze = async () => {
    if (!originalImage || !comparisonImage) return;
    
    setIsAnalyzing(true);
    setApiError(null);
    
    try {
      // Send the actual File objects to the API
      const result = await analyzeImages(originalImage.file, comparisonImage.file);
      setAnalysisResult(result);
      setShowResult(true);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    // Reset back to upload screen
    setShowResult(false);
    setOriginalImage(null);
    setComparisonImage(null);
    setAnalysisResult(null);
    setApiError(null);
  };

  const canAnalyze = originalImage && comparisonImage && !isAnalyzing;

  return (
    <div className="min-h-screen p-4 md:p-8 font-sans bg-gradient-to-br from-indigo-50 via-white to-purple-50 text-slate-800 selection:bg-indigo-100">
      <header className="max-w-6xl mx-auto mb-10 flex flex-col md:flex-row items-center justify-between">
        <div className="text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 tracking-tight pb-1">
            DiffLens
          </h1>
          <p className="text-slate-500 mt-2 font-medium tracking-wide">AI-Powered Image Difference Analyzer</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto">
        {!showResult ? (
          /* -------------- UPLOAD SCREEN -------------- */
          <div className="p-8 md:p-12 bg-white/70 backdrop-blur-2xl rounded-3xl shadow-xl shadow-indigo-900/5 border border-white/80 ring-1 ring-black/5">
            <h2 className="text-2xl font-bold mb-8 text-slate-800 flex items-center gap-3">
              <span className="bg-indigo-100 text-indigo-600 p-2 rounded-xl"><Target className="w-6 h-6" /></span>
              Upload Images to Compare
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
              <ImageUploader 
                label="Original Reference"
                selectedImage={originalImage}
                onImageSelected={setOriginalImage}
                onClear={() => setOriginalImage(null)}
              />
              <ImageUploader 
                label="Comparison Image"
                selectedImage={comparisonImage}
                onImageSelected={setComparisonImage}
                onClear={() => setComparisonImage(null)}
              />
            </div>
            
            <div className="flex flex-col items-center border-t border-indigo-50 pt-10 mt-4">
              {apiError && (
                <div className="flex items-center gap-3 mb-6 text-red-600 text-sm bg-red-50 p-4 rounded-xl border border-red-100 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p className="font-medium">{apiError}</p>
                </div>
              )}
              
              <button 
                onClick={handleAnalyze}
                disabled={!canAnalyze}
                className={`flex items-center justify-center min-w-[260px] px-8 py-4 font-bold rounded-2xl transition-all duration-300 transform
                  ${canAnalyze 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xl shadow-indigo-600/20 hover:shadow-indigo-600/40 hover:-translate-y-1 cursor-pointer' 
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'}
                `}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                    Analyzing pixels...
                  </>
                ) : (
                  'Analyze Differences'
                )}
              </button>
            </div>
          </div>
        ) : (
          /* -------------- RESULT SCREEN -------------- */
          <div className="bg-white/70 backdrop-blur-2xl rounded-3xl shadow-xl shadow-indigo-900/5 border border-white/80 p-8 ring-1 ring-black/5">
             <div className="flex flex-col sm:flex-row justify-between items-center mb-8 border-b border-indigo-50 pb-6 gap-4">
                <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Analysis Results</h2>
                <button 
                  onClick={resetAnalysis}
                  className="px-6 py-2.5 text-sm text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all font-bold shadow-sm flex items-center gap-2 hover:-translate-y-0.5"
                >
                  <Target className="w-4 h-4" /> New Analysis
                </button>
             </div>
             
             <ComparisonViewer 
                originalImage={originalImage}
                comparisonImage={comparisonImage}
                resultData={analysisResult}
             />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
