import JSZip from 'jszip';

/**
 * Cuts the sprite sheet and creates a ZIP file
 * @param {HTMLCanvasElement} canvas - The source canvas (already processed)
 * @param {number} rows 
 * @param {number} cols 
 * @param {string} prefix 
 * @param {string} format - 'png', 'webp', 'jpg'
 * @returns {Promise<Blob>} - The ZIP file blob
 */
export async function generateSpriteZip(canvas, rows, cols, prefix, format) {
    const zip = new JSZip();
    const width = canvas.width / cols;
    const height = canvas.height / rows;
    const mimeType = format === 'jpg' ? 'image/jpeg' : `image/${format}`;
    const ext = format === 'jpg' ? 'jpg' : format;

    // Create a temporary canvas for cutting
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');

    let count = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(
                canvas,
                c * width, r * height, width, height, // Source
                0, 0, width, height // Destination
            );

            // Convert to blob
            const blob = await new Promise(resolve => tempCanvas.toBlob(resolve, mimeType));

            // Add to ZIP
            const filename = `${prefix}${String(count + 1).padStart(2, '0')}.${ext}`;
            zip.file(filename, blob);
            count++;
        }
    }

    return zip.generateAsync({ type: 'blob' });
}
