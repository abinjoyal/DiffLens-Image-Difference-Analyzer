import React from 'react';

const DifferenceMarker = ({
  markerX,
  markerY,
  scaledWidth = 28,
  scaledHeight = 28,
  id,
  isSelected,
  onClick,
}) => {
  // Size the outline circle to wrap the detected region without covering its contents
  const diameter = Math.max(30, Math.round(Math.max(scaledWidth, scaledHeight) + 10));
  const radius = diameter / 2;
  // Flip badge below the circle if it would clip off the top edge of the image
  const showBelow = markerY - radius < 28;

  return (
    <div
      className={`absolute cursor-pointer transition-all duration-200 ${
        isSelected ? 'z-30 scale-105' : 'z-10 hover:z-20 hover:scale-105'
      }`}
      style={{
        left: `${markerX - radius}px`,
        top: `${markerY - radius}px`,
        width: `${diameter}px`,
        height: `${diameter}px`,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick(id);
      }}
      title={`Difference #${id}`}
    >
      {/* Transparent outline circle so the actual difference inside stays clearly visible */}
      <div
        className={`w-full h-full rounded-full border-2 transition-all ${
          isSelected
            ? 'border-red-600 ring-4 ring-red-500/30 bg-red-500/5 shadow-md'
            : 'border-red-500 ring-2 ring-white/80 bg-transparent hover:border-red-600'
        }`}
      />

      {/* Numbered badge + arrow pointer outside the outline */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none ${
          showBelow ? 'top-full mt-0.5 flex-col-reverse' : 'bottom-full mb-0.5'
        }`}
      >
        <span
          className={`px-1.5 min-w-[20px] h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white shadow-md ${
            isSelected ? 'bg-red-600 ring-2 ring-white' : 'bg-red-500'
          }`}
        >
          {id}
        </span>
        {/* Small arrow pointing toward the outline circle */}
        <span
          className={`w-0 h-0 border-x-[4px] border-x-transparent ${
            showBelow
              ? `border-b-[5px] ${isSelected ? 'border-b-red-600' : 'border-b-red-500'}`
              : `border-t-[5px] ${isSelected ? 'border-t-red-600' : 'border-t-red-500'}`
          }`}
        />
      </div>
    </div>
  );
};

export default DifferenceMarker;
