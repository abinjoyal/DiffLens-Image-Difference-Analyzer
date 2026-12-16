import React, { useState, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';
import DifferenceMarker from './DifferenceMarker';
import { scaleCoordinates } from '../../utils/coordinateUtils';

const ImageSlider = ({ 
  originalImage, 
  comparisonImage, 
  differences, 
  selectedDiffId, 
  setSelectedDiffId 
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const [dimensions, setDimensions] = useState({ clientWidth: 0, clientHeight: 0, naturalWidth: 0, naturalHeight: 0 });

  const updateDimensions = () => {
    if (imgRef.current) {
      setDimensions({
        clientWidth: imgRef.current.clientWidth,
        clientHeight: imgRef.current.clientHeight,
        naturalWidth: imgRef.current.naturalWidth,
        naturalHeight: imgRef.current.naturalHeight
      });
    }
  };

  useEffect(() => {
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const handleMove = (clientX) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPosition(percent);
  };

  const onMouseMove = (e) => handleMove(e.clientX);
  const onTouchMove = (e) => handleMove(e.touches[0].clientX);

  const handleDragEnd = () => setIsDragging(false);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', handleDragEnd);
    } else {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', handleDragEnd);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging]);

  return (
    <div 
      className="relative w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-900/5 select-none touch-none"
      ref={containerRef}
      onMouseDown={(e) => { setIsDragging(true); handleMove(e.clientX); }}
      onTouchStart={(e) => { setIsDragging(true); handleMove(e.touches[0].clientX); }}
    >
      {/* Background: Original Image */}
      <img 
        src={originalImage.previewUrl} 
        alt="Original Reference" 
        className="w-full h-auto block" 
        draggable="false"
      />

      {/* Foreground: Comparison Image (Clipped) */}
      <div 
        className="absolute inset-0 w-full h-full"
        style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
      >
        <img 
          ref={imgRef}
          src={comparisonImage.previewUrl} 
          alt="Comparison" 
          className="absolute inset-0 w-full h-full object-fill block" 
          onLoad={updateDimensions}
          draggable="false"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedDiffId(null);
          }}
        />
        
        {/* Render Markers on top of comparison image */}
        {dimensions.clientWidth > 0 &&
          differences
            .filter((diff, index, self) => {
              const key = diff.difference_id ?? diff.id;
              return self.findIndex((d) => (d.difference_id ?? d.id) === key) === index;
            })
            .map((diff) => {
              const diffId = diff.difference_id ?? diff.id;
              const scaledDiff = scaleCoordinates(
                diff,
                dimensions.naturalWidth,
                dimensions.naturalHeight,
                dimensions.clientWidth,
                dimensions.clientHeight
              );

              return (
                <DifferenceMarker
                  key={diffId}
                  id={diffId}
                  markerX={scaledDiff.markerX}
                  markerY={scaledDiff.markerY}
                  scaledWidth={scaledDiff.scaledWidth}
                  scaledHeight={scaledDiff.scaledHeight}
                  isSelected={selectedDiffId === diffId}
                  onClick={(id) => {
                    setSelectedDiffId(id);
                  }}
                />
              );
            })}
      </div>

      {/* Slider Handle */}
      <div 
        className="absolute top-0 bottom-0 w-1 bg-white/80 cursor-ew-resize flex items-center justify-center z-10 shadow-[0_0_15px_rgba(0,0,0,0.6)]"
        style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
      >
        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-xl border border-slate-200 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform">
          <GripVertical className="w-5 h-5 text-indigo-600" />
        </div>
      </div>
    </div>
  );
};

export default ImageSlider;
