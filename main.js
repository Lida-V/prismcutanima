import { applyChromaKey } from './processor.js';
import { generateSpriteZip } from './exporter.js';
import { initPacker } from './packer.js';
import { initGifAnimator } from './gif_animator.js';


// State
const state = {
    image: null,
    originalImageData: null, // Keep original for non-destructive edits
    cols: 4,
    rows: 1,
    chromaEnabled: false,
    keyColor: { r: 0, g: 255, b: 0 }, // Default Green
    tolerance: 20,
    feather: 2,
    zoom: 1,
    filename: 'sprite.png'
};

// Elements
const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const dropArea = document.getElementById('dropArea');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const colInput = document.getElementById('colInput');
const rowInput = document.getElementById('rowInput');
const cutSizeDisplay = document.getElementById('cutSizeDisplay');
const chromaToggle = document.getElementById('chromaToggle');
const colorPreview = document.getElementById('colorPreview');
const pickerBtn = document.getElementById('pickerBtn');
const toleranceRange = document.getElementById('toleranceRange');
const featherRange = document.getElementById('featherRange');
const downloadBtn = document.getElementById('downloadBtn');
const namePrefix = document.getElementById('namePrefix');
const formatSelect = document.getElementById('formatSelect');
const imageInfo = document.getElementById('imageInfo');
const zoomIn = document.getElementById('zoomIn');
const zoomOut = document.getElementById('zoomOut');
const zoomLevel = document.getElementById('zoomLevel');

// Initialization
function init() {
    setupEventListeners();
    updateColorPreview();

    try {
        initPacker();
    } catch (e) {
        console.error('Packer init failed:', e);
    }

    try {
        initGifAnimator();
    } catch (e) {
        console.error('GIF Animator init failed:', e);
    }

    setupModeSwitch();

    // Help Modal Logic
    const helpBtn = document.getElementById('helpBtn');
    const helpModal = document.getElementById('helpModal');
    const helpModalClose = document.getElementById('helpModalClose');

    if (helpBtn && helpModal) {
        helpBtn.addEventListener('click', () => {
            helpModal.style.display = 'flex';
        });
    }

    if (helpModalClose && helpModal) {
        helpModalClose.addEventListener('click', () => {
            helpModal.style.display = 'none';
        });
    }

    if (helpModal) {
        helpModal.addEventListener('click', (e) => {
            if (e.target === helpModal) {
                helpModal.style.display = 'none';
            }
        });
    }
}

function setupModeSwitch() {
    const modeCutter = document.getElementById('modeCutter');
    const modePacker = document.getElementById('modePacker');
    const modeGif = document.getElementById('modeGif');

    const cutterApp = document.getElementById('cutterApp');
    const packerApp = document.getElementById('packerApp');
    const gifApp = document.getElementById('gifApp');

    modeCutter.addEventListener('click', () => {
        modeCutter.classList.add('active');
        modePacker.classList.remove('active');
        modeGif.classList.remove('active');

        cutterApp.style.display = 'flex';
        packerApp.style.display = 'none';
        gifApp.style.display = 'none';
    });

    modePacker.addEventListener('click', () => {
        modePacker.classList.add('active');
        modeCutter.classList.remove('active');
        modeGif.classList.remove('active');

        packerApp.style.display = 'flex';
        cutterApp.style.display = 'none';
        gifApp.style.display = 'none';
    });

    modeGif.addEventListener('click', () => {
        modeGif.classList.add('active');
        modeCutter.classList.remove('active');
        modePacker.classList.remove('active');

        gifApp.style.display = 'flex';
        cutterApp.style.display = 'none';
        packerApp.style.display = 'none';
    });
}

function setupEventListeners() {
    // File Upload
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);

    // Drag & Drop
    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('drag-over');
    });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('drag-over'));
    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('drag-over');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    // Grid Inputs
    colInput.addEventListener('input', (e) => {
        state.cols = parseInt(e.target.value) || 1;
        updateGrid();
    });
    rowInput.addEventListener('input', (e) => {
        state.rows = parseInt(e.target.value) || 1;
        updateGrid();
    });

    // Chroma Controls
    chromaToggle.addEventListener('change', (e) => {
        state.chromaEnabled = e.target.checked;
        render();
    });
    toleranceRange.addEventListener('input', (e) => {
        state.tolerance = parseInt(e.target.value);
        render();
    });
    featherRange.addEventListener('input', (e) => {
        state.feather = parseInt(e.target.value);
        render();
    });

    // Color Picker
    pickerBtn.addEventListener('click', activateEyeDropper);

    // Canvas Click for Color Picking (Fallback)
    canvas.addEventListener('click', (e) => {
        if (document.body.style.cursor === 'crosshair') {
            pickColorFromCanvas(e);
            document.body.style.cursor = 'default';
        }
    });

    // Zoom
    zoomIn.addEventListener('click', () => setZoom(state.zoom + 0.1));
    zoomOut.addEventListener('click', () => setZoom(state.zoom - 0.1));

    // Export
    downloadBtn.addEventListener('click', handleDownload);
}

function handleFileSelect(e) {
    if (e.target.files.length) {
        handleFile(e.target.files[0]);
    }
}

function handleFile(file) {
    if (!file.type.startsWith('image/')) return;

    state.filename = file.name;
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            state.image = img;
            state.cols = 4; // Reset defaults or try to detect?
            state.rows = 1;
            colInput.value = 4;
            rowInput.value = 1;

            // Resize canvas to image size
            canvas.width = img.width;
            canvas.height = img.height;

            // Draw original to get data
            ctx.drawImage(img, 0, 0);
            state.originalImageData = ctx.getImageData(0, 0, img.width, img.height);

            imageInfo.textContent = `${img.width} x ${img.height} px`;
            render();
            updateGrid(); // Just updates text info
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

let renderRequested = false;
function render() {
    if (!renderRequested) {
        renderRequested = true;
        requestAnimationFrame(() => {
            doRender();
            renderRequested = false;
        });
    }
}

function doRender() {
    if (!state.image || !state.originalImageData) return;

    // Restore original data
    ctx.putImageData(state.originalImageData, 0, 0);

    if (state.chromaEnabled) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const processed = applyChromaKey(imageData, state.keyColor, state.tolerance, state.feather);
        ctx.putImageData(processed, 0, 0);
    }

    drawGridLines();
}

function drawGridLines() {
    if (!state.image) return;

    const w = canvas.width / state.cols;
    const h = canvas.height / state.rows;

    ctx.strokeStyle = 'rgba(137, 207, 240, 0.8)'; // Angelic Blue
    ctx.lineWidth = 1;
    ctx.beginPath();

    // Vertical lines
    for (let i = 1; i < state.cols; i++) {
        ctx.moveTo(i * w, 0);
        ctx.lineTo(i * w, canvas.height);
    }

    // Horizontal lines
    for (let i = 1; i < state.rows; i++) {
        ctx.moveTo(0, i * h);
        ctx.lineTo(canvas.width, i * h);
    }

    ctx.stroke();

    // Update info display
    cutSizeDisplay.textContent = `${Math.round(w)} x ${Math.round(h)}`;
}

function updateGrid() {
    render();
}

function updateColorPreview() {
    colorPreview.style.backgroundColor = `rgb(${state.keyColor.r}, ${state.keyColor.g}, ${state.keyColor.b})`;
}

async function activateEyeDropper() {
    if (!window.EyeDropper) {
        // Fallback
        alert('画像をクリックして色を選択してください。');
        document.body.style.cursor = 'crosshair';
        return;
    }

    try {
        const eyeDropper = new EyeDropper();
        const result = await eyeDropper.open();
        const hex = result.sRGBHex;
        // Convert hex to rgb
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);

        state.keyColor = { r, g, b };
        updateColorPreview();
        if (state.chromaEnabled) render();
    } catch (e) {
        console.log('EyeDropper canceled');
    }
}

function pickColorFromCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // Get pixel from ORIGINAL image data
    const index = (Math.floor(y) * canvas.width + Math.floor(x)) * 4;
    if (state.originalImageData && index >= 0 && index < state.originalImageData.data.length) {
        const r = state.originalImageData.data[index];
        const g = state.originalImageData.data[index + 1];
        const b = state.originalImageData.data[index + 2];
        state.keyColor = { r, g, b };
        updateColorPreview();
        if (state.chromaEnabled) render();
    }
}

function setZoom(level) {
    state.zoom = Math.max(0.1, Math.min(5, level));
    canvas.style.transform = `scale(${state.zoom})`;
    zoomLevel.textContent = `${Math.round(state.zoom * 100)}%`;
}

async function handleDownload() {
    if (!state.image) return;

    downloadBtn.textContent = '処理中...';
    downloadBtn.disabled = true;

    try {
        // 1. Clear grid by restoring image and applying chroma
        ctx.putImageData(state.originalImageData, 0, 0);
        if (state.chromaEnabled) {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const processed = applyChromaKey(imageData, state.keyColor, state.tolerance, state.feather);
            ctx.putImageData(processed, 0, 0);
        }

        // 2. Generate ZIP
        const prefix = namePrefix.value || 'sprite_';
        const format = formatSelect.value;
        const blob = await generateSpriteZip(canvas, state.rows, state.cols, prefix, format);

        // 3. Download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${prefix}sprites.zip`;
        a.click();
        URL.revokeObjectURL(url);

        // 4. Restore grid
        drawGridLines();

    } catch (err) {
        console.error(err);
        alert('エクスポートに失敗しました');
    } finally {
        downloadBtn.textContent = '一括ダウンロード (ZIP)';
        downloadBtn.disabled = false;
    }
}




init();
