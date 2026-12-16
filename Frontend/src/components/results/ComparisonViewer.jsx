import React, { useState, useRef, useEffect, useMemo } from 'react';
import { scaleCoordinates } from '../../utils/coordinateUtils';
import DifferenceMarker from './DifferenceMarker';
import { Target, Info, LayoutGrid, SlidersHorizontal, AlertTriangle, CheckCircle2 } from 'lucide-react';
import ImageSlider from './ImageSlider';

const ComparisonViewer = ({ originalImage, comparisonImage, resultData }) => {
  const [selectedDiffId, setSelectedDiffId] = useState(null);
  const [viewMode, setViewMode] = useState('slider'); // 'slider' | 'side-by-side'
  const [dimensions, setDimensions] = useState({ naturalWidth: 0, naturalHeight: 0, clientWidth: 0, clientHeight: 0 });
  const imgRef = useRef(null);

  // Update dimensions when image loads or window resizes
  const updateDimensions = () => {
    if (imgRef.current) {
      setDimensions({
        naturalWidth: imgRef.current.naturalWidth,
        naturalHeight: imgRef.current.naturalHeight,
        clientWidth: imgRef.current.clientWidth,
        clientHeight: imgRef.current.clientHeight,
      });
    }
  };

  useEffect(() => {
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Deduplicate backend results by difference_id/id so duplicate markers never appear
  const differences = useMemo(() => {
    const raw = resultData?.differences || [];
    const seen = new Set();
    return raw.filter((diff) => {
      const key = diff.difference_id ?? diff.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [resultData]);

  const validatedDifferences = useMemo(
    () => differences.filter((d) => !d.validation_status || d.validation_status === 'verified'),
    [differences]
  );

  const expectedTotal = resultData?.expected_differences ?? resultData?.total_differences ?? differences.length;
  const foundCount = resultData?.validated_differences ?? validatedDifferences.length;
  const selectedDiff = differences.find((d) => (d.difference_id ?? d.id) === selectedDiffId);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Viewers (Left Side - takes up 2 columns) */}
      <div className="xl:col-span-2 flex flex-col gap-4">
        
        {/* View Mode Toggle */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl w-fit self-end shadow-inner ring-1 ring-black/5">
          <button 
            onClick={() => setViewMode('slider')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'slider' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}
          >
            <SlidersHorizontal className="w-4 h-4" /> Swipe Slider
          </button>
          <button 
            onClick={() => setViewMode('side-by-side')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'side-by-side' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}
          >
            <LayoutGrid className="w-4 h-4" /> Side-by-Side
          </button>
        </div>

        {viewMode === 'slider' ? (
          <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-white shadow-lg shadow-indigo-900/5 relative h-fit group hover:shadow-xl transition-all duration-300">
            <h3 className="text-xs font-bold text-slate-500 mb-4 uppercase tracking-widest flex items-center justify-between">
              <span>Interactive Comparison</span>
              {foundCount > 0 && (
                <span className="bg-gradient-to-r from-rose-500 to-red-500 text-white px-3 py-1 rounded-full text-xs normal-case font-bold shadow-md shadow-red-500/20">
                  {foundCount} Differences Found
                </span>
              )}
            </h3>
            <ImageSlider 
              originalImage={originalImage}
              comparisonImage={comparisonImage}
              differences={differences}
              selectedDiffId={selectedDiffId}
              setSelectedDiffId={setSelectedDiffId}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Comparison Image with Markers */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-white shadow-lg shadow-indigo-900/5 relative h-fit group hover:shadow-xl transition-all duration-300">
              <h3 className="text-xs font-bold text-slate-500 mb-4 uppercase tracking-widest flex items-center justify-between">
                <span>Comparison Image</span>
                {differences.length > 0 && (
                  <span className="bg-gradient-to-r from-rose-500 to-red-500 text-white px-3 py-1 rounded-full text-xs normal-case font-bold shadow-md shadow-red-500/20">
                    {differences.length} Differences Found
                  </span>
                )}
              </h3>
              
              <div className="relative inline-block w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-900/5">
                <img 
                  ref={imgRef}
                  src={comparisonImage.previewUrl} 
                  alt="Comparison" 
                  className="w-full h-auto block" 
                  onLoad={updateDimensions}
                  onClick={() => setSelectedDiffId(null)} // Click image to deselect marker
                />
                
                {/* Render Markers */}
                {dimensions.clientWidth > 0 && differences.map((diff) => {
                  const scaledDiff = scaleCoordinates(
                    diff, 
                    dimensions.naturalWidth, 
                    dimensions.naturalHeight, 
                    dimensions.clientWidth, 
                    dimensions.clientHeight
                  );
                  
                  return (
                    <DifferenceMarker 
                      key={diff.id}
                      id={diff.id}
                      markerX={scaledDiff.markerX}
                      markerY={scaledDiff.markerY}
                      scaledWidth={scaledDiff.scaledWidth}
                      scaledHeight={scaledDiff.scaledHeight}
                      isSelected={selectedDiffId === diff.id}
                      onClick={setSelectedDiffId}
                    />
                  );
                })}
              </div>
            </div>

            {/* Original Image */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-white shadow-lg shadow-indigo-900/5 h-fit opacity-95 group hover:opacity-100 hover:shadow-xl transition-all duration-300">
              <h3 className="text-xs font-bold text-slate-500 mb-4 uppercase tracking-widest">Original Reference</h3>
              <img src={originalImage.previewUrl} alt="Original" className="w-full h-auto rounded-xl bg-slate-100 ring-1 ring-slate-900/5" />
            </div>
          </div>
        )}
      </div>

      {/* Details Panel (Right Side - 1 column) */}
      <div className="flex flex-col gap-6">
        {/* Summary Card */}
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-indigo-900/5 border border-white p-7">
          <h3 className="text-lg font-bold text-slate-800 mb-5 border-b border-slate-100 pb-3">Analysis Summary</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50/80 p-5 rounded-2xl text-center border border-slate-100 shadow-inner">
              <span className="block text-4xl font-black text-slate-700 drop-shadow-sm">{expectedTotal}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 block">Total</span>
            </div>
            <div className="bg-gradient-to-b from-rose-50 to-red-50 p-5 rounded-2xl text-center border border-red-100 shadow-inner">
              <span className="block text-4xl font-black text-rose-600 drop-shadow-sm">{foundCount}</span>
              <span className="text-[10px] text-rose-500 font-bold uppercase tracking-widest mt-1 block">Found</span>
            </div>
          </div>
          {resultData?.needs_manual_review && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Manual Review Recommended</p>
                <p className="text-amber-700 mt-0.5">{resultData.review_reason}</p>
              </div>
            </div>
          )}
        </div>

        {/* Selected Difference Details */}
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-lg shadow-indigo-900/5 border border-white p-7 flex-grow flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-32 bg-indigo-50 rounded-full blur-3xl opacity-50 -z-10 -translate-y-1/2 translate-x-1/3"></div>
          
          <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Target className="w-5 h-5 text-indigo-500" /> Selected Finding
          </h3>
          
          {selectedDiff ? (
            <div className="space-y-6 flex-grow animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-600 font-bold text-xl shadow-sm border border-red-200 shrink-0">
                  {selectedDiff.difference_id ?? selectedDiff.id}
                </span>
                <div>
                  <h4 className="font-bold text-lg text-gray-900">{selectedDiff.label || 'Object-level difference'}</h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-gray-500 font-medium uppercase">{selectedDiff.type}</p>
                    {selectedDiff.validation_status && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> {selectedDiff.validation_status}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selectedDiff.description && (
                <p className="text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  {selectedDiff.description}
                </p>
              )}
              
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Confidence Score</span>
                  <span className="text-sm font-bold text-green-600">
                    {selectedDiff.confidence_score ?? selectedDiff.confidence}%
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3 border border-gray-200 overflow-hidden">
                  <div 
                    className="bg-green-500 h-3 rounded-full transition-all duration-1000 ease-out" 
                    style={{ width: `${selectedDiff.confidence_score ?? selectedDiff.confidence}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-grow text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 p-6">
              <Info className="w-12 h-12 mb-3 text-gray-300" />
              <p className="font-medium text-gray-500">Click on a 🔴 marker in the comparison image to view AI analysis details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComparisonViewer;
