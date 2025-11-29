// import GIF from 'gif.js'; // Loaded via script tag
import { applyChromaKey } from './processor.js';

export const gifState = {
    img: null,
    src: null,
    cols: 4,
    rows: 1,
    zoom: 1,
    chromaEnabled: false,
    chromaColor: '#00ff00',
    chromaTolerance: 20,
    chromaFeather: 2,
    timingMode: 'fps', // fps, loops, duration
    timingValue: 12,
    generatedBlob: null
};

let gifCanvas, gifCtx;
let gifCanvasWrapper;

// Modal Elements
let gifPreviewModal;
let gifModalImage;
let gifModalClose;
let gifModalDownloadBtn;
let gifModalFileName;

export function initGifAnimator() {
    gifCanvas = document.getElementById('gifCanvas');
    gifCtx = gifCanvas.getContext('2d');
    gifCanvasWrapper = document.getElementById('gifCanvasWrapper');

    // Modal Init
    gifPreviewModal = document.getElementById('gifPreviewModal');
    gifModalImage = document.getElementById('gifModalImage');
    gifModalClose = document.getElementById('gifModalClose');
    gifModalDownloadBtn = document.getElementById('gifModalDownloadBtn');
    gifModalFileName = document.getElementById('gifModalFileName');

    setupGifListeners();

    // Modal Listeners
    if (gifModalClose) gifModalClose.addEventListener('click', closeGifModal);
    if (gifModalDownloadBtn) gifModalDownloadBtn.addEventListener('click', downloadGifFromModal);
    if (gifPreviewModal) {
        gifPreviewModal.addEventListener('click', (e) => {
            if (e.target === gifPreviewModal) closeGifModal();
        });
    }
}

function setupGifListeners() {
    const dropArea = document.getElementById('gifDropArea');
    const fileInput = document.getElementById('gifFileInput');
    const uploadBtn = document.getElementById('gifUploadBtn');

    // Upload
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleGifFile(e.target.files[0]));

    // Drag & Drop
    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('drag-over');
    });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('drag-over'));
    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('drag-over');
        handleGifFile(e.dataTransfer.files[0]);
    });

    // Grid Settings
    document.getElementById('gifColInput').addEventListener('input', (e) => {
        gifState.cols = Math.max(1, parseInt(e.target.value) || 1);
        renderGifPreview();
    });
    document.getElementById('gifRowInput').addEventListener('input', (e) => {
        gifState.rows = Math.max(1, parseInt(e.target.value) || 1);
        renderGifPreview();
    });

    // Chroma Key
    document.getElementById('gifChromaToggle').addEventListener('change', (e) => {
        gifState.chromaEnabled = e.target.checked;
        renderGifPreview();
    });
    document.getElementById('gifToleranceRange').addEventListener('input', (e) => {
        gifState.chromaTolerance = parseInt(e.target.value);
        renderGifPreview();
    });
    document.getElementById('gifFeatherRange').addEventListener('input', (e) => {
        gifState.chromaFeather = parseInt(e.target.value);
        renderGifPreview();
    });

    // EyeDropper
    document.getElementById('gifPickerBtn').addEventListener('click', async () => {
        if (!window.EyeDropper) {
            alert('このブラウザはスポイト機能をサポートしていません。');
            return;
        }
        try {
            const eyeDropper = new EyeDropper();
            const result = await eyeDropper.open();
            gifState.chromaColor = result.sRGBHex;
            document.getElementById('gifColorPreview').style.backgroundColor = result.sRGBHex;
            renderGifPreview();
        } catch (e) {
            console.log('EyeDropper canceled');
        }
    });

    // GIF Settings
    const timingModeSelect = document.getElementById('gifTimingMode');
    const timingValueInput = document.getElementById('gifTimingValue');

    timingModeSelect.addEventListener('change', (e) => {
        gifState.timingMode = e.target.value;
        updateTimingLimits();
    });
    timingValueInput.addEventListener('input', (e) => {
        gifState.timingValue = parseFloat(e.target.value) || 1;
    });

    // Initial update
    updateTimingLimits();
}

function updateTimingLimits() {
    const { timingMode, cols, rows } = gifState;
    const frameCount = Math.max(1, cols * rows);
    const MIN_DELAY = 20; // ms

    const infoEl = document.getElementById('gifTimingLimitInfo');
    const inputEl = document.getElementById('gifTimingValue');

    let minVal, maxVal, unit;

    if (timingMode === 'fps') {
        // Max FPS = 1000 / 20 = 50
        minVal = 0.1;
        maxVal = 50;
        unit = 'FPS';
        infoEl.textContent = `有効範囲: ${minVal} - ${maxVal} ${unit}`;
    } else if (timingMode === 'loops') {
        // Max Loops/Sec = 50 / frameCount
        // e.g. 10 frames -> 5 loops/sec (50fps)
        minVal = 0.1;
        maxVal = parseFloat((50 / frameCount).toFixed(2));
        unit = 'Loops/Sec';
        infoEl.textContent = `有効範囲: ${minVal} - ${maxVal} ${unit} (最大50FPS)`;
    } else if (timingMode === 'duration') {
        // Min Duration = frameCount * 0.02 (20ms)
        minVal = parseFloat((frameCount * 0.02).toFixed(3));
        maxVal = 600; // Arbitrary max 10 min
        unit = '秒';
        infoEl.textContent = `有効範囲: ${minVal} - ${maxVal} ${unit} (最大50FPS)`;
    }

    inputEl.min = minVal;
    inputEl.max = maxVal;
}

// Generate
document.getElementById('gifGenerateBtn').addEventListener('click', generateGif);

// Zoom
document.getElementById('gifZoomIn').addEventListener('click', () => setGifZoom(gifState.zoom + 0.1));
document.getElementById('gifZoomOut').addEventListener('click', () => setGifZoom(gifState.zoom - 0.1));

// Modal Listeners



function handleGifFile(file) {
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            gifState.img = img;
            gifState.src = e.target.result;

            // Reset view
            gifCanvas.style.display = 'block';
            document.getElementById('gifGridOverlay').style.display = 'block';

            document.getElementById('gifImageInfo').textContent = `${img.width} x ${img.height} px`;
            renderGifPreview();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function renderGifPreview() {
    if (!gifState.img) return;

    gifCanvas.width = gifState.img.width;
    gifCanvas.height = gifState.img.height;

    // Set wrapper size to match image
    if (gifCanvasWrapper) {
        gifCanvasWrapper.style.width = `${gifState.img.width}px`;
        gifCanvasWrapper.style.height = `${gifState.img.height}px`;
    }

    // Draw original image
    gifCtx.drawImage(gifState.img, 0, 0);

    // Apply Chroma Key Preview (on the whole image for preview)
    if (gifState.chromaEnabled) {
        const imageData = gifCtx.getImageData(0, 0, gifCanvas.width, gifCanvas.height);
        const color = gifState.chromaColor;
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);

        const processed = applyChromaKey(imageData, { r, g, b }, gifState.chromaTolerance, gifState.chromaFeather);
        gifCtx.putImageData(processed, 0, 0);
    }

    // Update Grid Overlay
    updateGifGrid();
}

function updateGifGrid() {
    const overlay = document.getElementById('gifGridOverlay');
    overlay.innerHTML = ''; // Clear existing grid

    if (!gifState.img) return;

    const { cols, rows } = gifState;

    // Use CSS Grid for overlay
    overlay.style.display = 'grid';
    overlay.style.width = '100%'; // Match wrapper
    overlay.style.height = '100%'; // Match wrapper
    overlay.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    overlay.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    // Create grid cells
    for (let i = 0; i < cols * rows; i++) {
        const cell = document.createElement('div');
        cell.style.border = '1px solid rgba(137, 207, 240, 0.5)';
        cell.style.boxSizing = 'border-box';
        overlay.appendChild(cell);
    }
}

function setGifZoom(level) {
    gifState.zoom = Math.max(0.1, Math.min(5, level));

    // Scale the WRAPPER
    if (gifCanvasWrapper) {
        gifCanvasWrapper.style.transform = `scale(${gifState.zoom})`;
    }

    document.getElementById('gifZoomLevel').textContent = `${Math.round(gifState.zoom * 100)}%`;
}

async function generateGif() {
    if (!gifState.img) return;

    const generateBtn = document.getElementById('gifGenerateBtn');
    generateBtn.textContent = '生成中...';
    generateBtn.disabled = true;

    try {
        const { cols, rows, timingMode, timingValue } = gifState;
        const cellW = Math.floor(gifState.img.width / cols);
        const cellH = Math.floor(gifState.img.height / rows);
        const frameCount = cols * rows;

        // Calculate Delay (ms)
        // Calculate Delay (ms)
        let delay = 100; // default
        if (timingMode === 'fps') {
            delay = 1000 / timingValue;
        } else if (timingMode === 'loops') {
            // Loops per second -> Duration = 1000 / loops
            // Delay = Duration / frames
            const totalDuration = 1000 / timingValue;
            delay = totalDuration / frameCount;
        } else if (timingMode === 'duration') {
            // Duration per loop (seconds)
            const totalDuration = timingValue * 1000;
            delay = totalDuration / frameCount;
        }

        // Clamp delay to prevent browser throttling (typically < 20ms becomes 100ms)
        // 20ms = 50fps, which is a safe maximum for most GIF viewers
        const MIN_DELAY = 20;
        if (delay < MIN_DELAY) {
            console.warn(`Calculated delay ${delay.toFixed(1)}ms is too fast. Clamping to ${MIN_DELAY}ms.`);
            delay = MIN_DELAY;
        }

        const gif = new GIF({
            workers: 2,
            quality: 10,
            width: cellW,
            height: cellH,
            workerScript: '/gif.worker.js', // Path to worker
            transparent: '0x000000' // Try to handle transparency
        });

        // Helper canvas for extracting frames
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = cellW;
        tempCanvas.height = cellH;
        const tempCtx = tempCanvas.getContext('2d');

        // Prepare Chroma Key Data
        const color = gifState.chromaColor;
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);

        // Extract Frames
        for (let i = 0; i < frameCount; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const sx = col * cellW;
            const sy = row * cellH;

            tempCtx.clearRect(0, 0, cellW, cellH);
            tempCtx.drawImage(gifState.img, sx, sy, cellW, cellH, 0, 0, cellW, cellH);

            if (gifState.chromaEnabled) {
                const imageData = tempCtx.getImageData(0, 0, cellW, cellH);
                const processed = applyChromaKey(imageData, { r, g, b }, gifState.chromaTolerance, gifState.chromaFeather);
                tempCtx.putImageData(processed, 0, 0);
            }

            gif.addFrame(tempCtx, { copy: true, delay: delay });
        }

        gif.on('finished', (blob) => {
            gifState.generatedBlob = blob;
            const url = URL.createObjectURL(blob);

            // Show Modal
            openGifModal(url);

            generateBtn.textContent = 'GIFを生成';
            generateBtn.disabled = false;
        });

        gif.render();

    } catch (e) {
        console.error(e);
        alert('GIF生成中にエラーが発生しました。');
        generateBtn.textContent = 'GIFを生成';
        generateBtn.disabled = false;
    }
}

function openGifModal(url) {
    if (gifModalImage) gifModalImage.src = url;
    if (gifPreviewModal) gifPreviewModal.style.display = 'flex';
}

function closeGifModal() {
    if (gifPreviewModal) gifPreviewModal.style.display = 'none';
    if (gifModalImage) gifModalImage.src = '';
}

function downloadGifFromModal() {
    if (!gifState.generatedBlob) return;

    const link = document.createElement('a');
    const name = gifModalFileName ? (gifModalFileName.value || 'animation') : 'animation';
    link.download = `${name}.gif`;
    link.href = URL.createObjectURL(gifState.generatedBlob);
    link.click();
}
