/**
 * This utility converts the coordinates given by the backend AI (which are based on the original image's natural resolution)
 * into the coordinates for the image as it is currently rendered in the browser (which may be scaled down).
 *
 * @param {Object} difference - The difference object from the backend containing x, y, width, height
 * @param {number} naturalWidth - The original width of the image (e.g. 1920)
 * @param {number} naturalHeight - The original height of the image (e.g. 1080)
 * @param {number} clientWidth - The currently rendered width of the image in the browser (e.g. 700)
 * @param {number} clientHeight - The currently rendered height of the image in the browser (e.g. 394)
 * @returns {Object} - The scaled coordinates
 */
export const scaleCoordinates = (difference, naturalWidth, naturalHeight, clientWidth, clientHeight) => {
  if (!naturalWidth || !naturalHeight || !clientWidth || !clientHeight) return difference;

  const scaleX = clientWidth / naturalWidth;
  const scaleY = clientHeight / naturalHeight;

  // Calculate the center point for the marker (using the scaled coordinates)
  const centerX = (difference.x + difference.width / 2) * scaleX;
  const centerY = (difference.y + difference.height / 2) * scaleY;

  return {
    ...difference,
    scaledX: difference.x * scaleX,
    scaledY: difference.y * scaleY,
    scaledWidth: difference.width * scaleX,
    scaledHeight: difference.height * scaleY,
    markerX: centerX,
    markerY: centerY,
  };
};
