/**
 * Converts RGB to HSL
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 * @returns {object} {h, s, l} (h: 0-360, s: 0-1, l: 0-1)
 */
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s, l };
}

/**
 * Calculates color distance in HSL space
 * We prioritize Hue distance, but also consider Saturation and Lightness
 */
function colorDistance(hsl1, hsl2) {
  // Hue distance (circular)
  let hDist = Math.abs(hsl1.h - hsl2.h);
  if (hDist > 180) hDist = 360 - hDist;
  hDist /= 180; // Normalize to 0-1

  const sDist = Math.abs(hsl1.s - hsl2.s);
  const lDist = Math.abs(hsl1.l - hsl2.l);

  // Weighted distance: Hue is most important for chroma key
  return Math.sqrt(hDist * hDist * 3 + sDist * sDist + lDist * lDist) / Math.sqrt(5);
}

/**
 * Applies chroma key to image data
 * @param {ImageData} imageData - The image data to process
 * @param {object} keyColor - {r, g, b}
 * @param {number} tolerance - 0-100
 * @param {number} feather - 0-20 (pixels) - Note: simple feathering here modifies alpha based on tolerance edge
 */
export function applyChromaKey(imageData, keyColor, tolerance, feather) {
  const data = imageData.data;
  const len = data.length;
  const keyHsl = rgbToHsl(keyColor.r, keyColor.g, keyColor.b);
  
  // Normalize tolerance to 0-1 range roughly
  // Tolerance 0 means exact match, 100 means everything
  // We'll map 0-100 to a distance threshold of 0-0.5 (approx)
  const threshold = tolerance / 200; 
  const featherDist = feather / 200; // Feather range

  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // const a = data[i + 3];

    const pixelHsl = rgbToHsl(r, g, b);
    const dist = colorDistance(pixelHsl, keyHsl);

    if (dist < threshold) {
      // Inside tolerance: fully transparent
      data[i + 3] = 0;
    } else if (dist < threshold + featherDist && featherDist > 0) {
      // Edge region: feathering
      // Linear interpolation from 0 to original alpha
      const factor = (dist - threshold) / featherDist;
      data[i + 3] = Math.floor(data[i + 3] * factor);
    }
  }
  
  return imageData;
}
