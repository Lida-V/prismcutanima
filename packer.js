import { applyChromaKey } from './processor.js';

export const packerState = {
    images: [], // { id, src, img, name, scale, offsetX, offsetY, chromaEnabled, chromaColor, chromaTolerance, chromaFeather }
    cols: 0, // 0 = auto
    rows: 0, // 0 = auto
    padding: 0,
    fitMode: 'contain', // contain, cover, stretch
    align: 'center', // center, top, bottom, left, right
    zoom: 1,
    autoSize: true,
    canvasW: 1024,
    canvasH: 1024,
    selectedIndex: -1
};

let packerCanvas, packerCtx;
let packerImageList;

// UI Elements for Individual Settings
let individualSection, selectedNameDisplay;
let itemScaleInput, itemOffsetXInput, itemOffsetYInput;
let itemChromaEnabled, itemChromaColor, itemChromaTolerance, itemChromaFeather, itemChromaPicker;
let autoSizeCheckbox, manualSizeDiv, canvasWInput, canvasHInput;
let formatSelect;

// Drag State
let isDraggingCanvas = false;
let dragStartX = 0;
let dragStartY = 0;
let initialItemOffsetX = 0;
let initialItemOffsetY = 0;

export function initPacker() {
    packerCanvas = document.getElementById('packerCanvas');
    packerCtx = packerCanvas.getContext('2d');
    packerImageList = document.getElementById('packerImageList');

    individualSection = document.getElementById('packerIndividualSettings');
    selectedNameDisplay = document.getElementById('packerSelectedName');
    itemScaleInput = document.getElementById('packerItemScale');
    itemOffsetXInput = document.getElementById('packerItemOffsetX');
    itemOffsetYInput = document.getElementById('packerItemOffsetY');

    itemChromaEnabled = document.getElementById('packerItemChromaEnabled');
    itemChromaColor = document.getElementById('packerItemChromaColor');
    itemChromaTolerance = document.getElementById('packerItemChromaTolerance');
    itemChromaFeather = document.getElementById('packerItemChromaFeather');
    itemChromaPicker = document.getElementById('packerItemChromaPicker');

    autoSizeCheckbox = document.getElementById('packerAutoSize');
    manualSizeDiv = document.getElementById('packerManualSize');
    canvasWInput = document.getElementById('packerCanvasW');
    canvasHInput = document.getElementById('packerCanvasH');

    formatSelect = document.getElementById('packerFormatSelect');

    setupPackerListeners();
}

function setupPackerListeners() {
    const dropArea = document.getElementById('packerDropArea');
    const fileInput = document.getElementById('packerFileInput');
    const uploadBtn = document.getElementById('packerUploadBtn');

    // Upload
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handlePackerFiles(e.target.files));

    // Drag & Drop Upload
    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('drag-over');
    });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('drag-over'));
    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('drag-over');
        handlePackerFiles(e.dataTransfer.files);
    });

    // Global Settings
    document.getElementById('packerColInput').addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        packerState.cols = isNaN(val) ? 0 : val;
        renderPacker();
    });
    document.getElementById('packerRowInput').addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        packerState.rows = isNaN(val) ? 0 : val;
        renderPacker();
    });
    document.getElementById('packerPaddingInput').addEventListener('input', (e) => {
        packerState.padding = parseInt(e.target.value) || 0;
        renderPacker();
    });
    document.getElementById('packerFitMode').addEventListener('change', (e) => {
        packerState.fitMode = e.target.value;
        renderPacker();
    });
    document.getElementById('packerAlign').addEventListener('change', (e) => {
        packerState.align = e.target.value;
        renderPacker();
    });

    // Canvas Size Settings
    autoSizeCheckbox.addEventListener('change', (e) => {
        packerState.autoSize = e.target.checked;
        manualSizeDiv.style.display = packerState.autoSize ? 'none' : 'flex';
        renderPacker();
    });
    canvasWInput.addEventListener('input', (e) => {
        packerState.canvasW = parseInt(e.target.value) || 1024;
        if (!packerState.autoSize) renderPacker();
    });
    canvasHInput.addEventListener('input', (e) => {
        packerState.canvasH = parseInt(e.target.value) || 1024;
        if (!packerState.autoSize) renderPacker();
    });

    // Individual Settings
    itemScaleInput.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].scale = parseFloat(e.target.value) || 1;
            renderPacker();
        }
    });
    itemOffsetXInput.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].offsetX = parseInt(e.target.value) || 0;
            renderPacker();
        }
    });
    itemOffsetYInput.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].offsetY = parseInt(e.target.value) || 0;
            renderPacker();
        }
    });

    // Individual Chroma Key Settings
    itemChromaEnabled.addEventListener('change', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].chromaEnabled = e.target.checked;
            renderPacker();
        }
    });
    itemChromaColor.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].chromaColor = e.target.value;
            renderPacker();
        }
    });
    itemChromaTolerance.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].chromaTolerance = parseInt(e.target.value);
            renderPacker();
        }
    });
    itemChromaFeather.addEventListener('input', (e) => {
        if (packerState.selectedIndex >= 0) {
            packerState.images[packerState.selectedIndex].chromaFeather = parseInt(e.target.value);
            renderPacker();
        }
    });

    // EyeDropper
    itemChromaPicker.addEventListener('click', async () => {
        if (!window.EyeDropper) {
            alert('このブラウザはスポイト機能をサポートしていません。');
            return;
        }
        try {
            const eyeDropper = new EyeDropper();
            const result = await eyeDropper.open();
            if (packerState.selectedIndex >= 0) {
                packerState.images[packerState.selectedIndex].chromaColor = result.sRGBHex;
                itemChromaColor.value = result.sRGBHex;
                renderPacker();
            }
        } catch (e) {
            console.log('EyeDropper canceled');
        }
    });

    // Zoom
    document.getElementById('packerZoomIn').addEventListener('click', () => setPackerZoom(packerState.zoom + 0.1));
    document.getElementById('packerZoomOut').addEventListener('click', () => setPackerZoom(packerState.zoom - 0.1));

    // Download
    document.getElementById('packerDownloadBtn').addEventListener('click', downloadAtlas);

    // Canvas Dragging
    packerCanvas.addEventListener('mousedown', handleCanvasMouseDown);
    window.addEventListener('mousemove', handleCanvasMouseMove);
    window.addEventListener('mouseup', handleCanvasMouseUp);
}

function handleCanvasMouseDown(e) {
    if (packerState.images.length === 0) return;

    const rect = packerCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / packerState.zoom;
    const y = (e.clientY - rect.top) / packerState.zoom;

    // Determine which cell was clicked
    const { cols, rows, cellW, cellH, padding } = calculateGridMetrics();

    if (cellW === 0 || cellH === 0) return;

    const cellTotalW = cellW + padding;
    const cellTotalH = cellH + padding;

    const col = Math.floor(x / cellTotalW);
    const row = Math.floor(y / cellTotalH);

    // Check if click is within valid grid range
    if (col >= 0 && col < cols && row >= 0 && row < rows) {
        const index = row * cols + col;
        if (index >= 0 && index < packerState.images.length) {
            selectImage(index);

            // Start Dragging
            isDraggingCanvas = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            initialItemOffsetX = packerState.images[index].offsetX;
            initialItemOffsetY = packerState.images[index].offsetY;

            packerCanvas.style.cursor = 'grabbing';
        } else {
            selectImage(-1);
        }
    } else {
        selectImage(-1);
    }
}

function handleCanvasMouseMove(e) {
    if (!isDraggingCanvas || packerState.selectedIndex === -1) return;

    const dx = (e.clientX - dragStartX) / packerState.zoom;
    const dy = (e.clientY - dragStartY) / packerState.zoom;

    const item = packerState.images[packerState.selectedIndex];
    item.offsetX = Math.round(initialItemOffsetX + dx);
    item.offsetY = Math.round(initialItemOffsetY + dy);

    // Update Inputs
    itemOffsetXInput.value = item.offsetX;
    itemOffsetYInput.value = item.offsetY;

    renderPacker();
}

function handleCanvasMouseUp() {
    if (isDraggingCanvas) {
        isDraggingCanvas = false;
        packerCanvas.style.cursor = 'default';
    }
}

async function handlePackerFiles(files) {
    for (const file of files) {
        if (!file.type.startsWith('image/')) continue;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                packerState.images.push({
                    id: Date.now() + Math.random(),
                    src: e.target.result,
                    img: img,
                    name: file.name,
                    scale: 1,
                    offsetX: 0,
                    offsetY: 0,
                    chromaEnabled: false,
                    chromaColor: '#00ff00',
                    chromaTolerance: 20,
                    chromaFeather: 2
                });
                updatePackerList();
                renderPacker();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

function updatePackerList() {
    packerImageList.innerHTML = '';
    packerState.images.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = `image-list-item ${index === packerState.selectedIndex ? 'selected' : ''}`;
        div.draggable = true;
        div.innerHTML = `
            <img src="${item.src}">
            <span class="name">${item.name}</span>
            <button class="remove-btn" data-index="${index}">×</button>
        `;

        // Select
        div.addEventListener('click', () => {
            selectImage(index);
        });

        // Remove
        div.querySelector('.remove-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            packerState.images.splice(index, 1);
            if (packerState.selectedIndex === index) {
                selectImage(-1);
            } else if (packerState.selectedIndex > index) {
                packerState.selectedIndex--;
            }
            updatePackerList();
            renderPacker();
        });

        // Drag & Drop Reordering
        div.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index);
        });
        div.addEventListener('dragover', (e) => e.preventDefault());
        div.addEventListener('drop', (e) => {
            e.preventDefault();
            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const toIndex = index;

            if (fromIndex !== toIndex) {
                const movedItem = packerState.images.splice(fromIndex, 1)[0];
                packerState.images.splice(toIndex, 0, movedItem);

                // Update selection if moved
                if (packerState.selectedIndex === fromIndex) {
                    packerState.selectedIndex = toIndex;
                } else if (fromIndex < packerState.selectedIndex && toIndex >= packerState.selectedIndex) {
                    packerState.selectedIndex--;
                } else if (fromIndex > packerState.selectedIndex && toIndex <= packerState.selectedIndex) {
                    packerState.selectedIndex++;
                }

                updatePackerList();
                renderPacker();
            }
        });

        packerImageList.appendChild(div);
    });
}

function selectImage(index) {
    packerState.selectedIndex = index;
    updatePackerList(); // To update styles

    if (index >= 0) {
        const item = packerState.images[index];
        individualSection.style.display = 'block';
        selectedNameDisplay.textContent = item.name;
        itemScaleInput.value = item.scale;
        itemOffsetXInput.value = item.offsetX;
        itemOffsetYInput.value = item.offsetY;

        itemChromaEnabled.checked = item.chromaEnabled;
        itemChromaColor.value = item.chromaColor;
        itemChromaTolerance.value = item.chromaTolerance;
        itemChromaFeather.value = item.chromaFeather;
    } else {
        individualSection.style.display = 'none';
    }
    renderPacker(); // To redraw selection highlight on canvas
}

function calculateGridMetrics() {
    const count = packerState.images.length;
    let cols = packerState.cols;
    let rows = packerState.rows;

    // Auto Cols
    if (cols <= 0) {
        cols = Math.ceil(Math.sqrt(count));
    }
    if (cols === 0) cols = 1;

    // Auto Rows
    if (rows <= 0) {
        rows = Math.ceil(count / cols);
    }
    if (rows === 0) rows = 1;

    let cellW = 0;
    let cellH = 0;
    const padding = packerState.padding;

    if (packerState.autoSize) {
        // Auto Size: Cell size is determined by largest image
        packerState.images.forEach(item => {
            cellW = Math.max(cellW, item.img.width);
            cellH = Math.max(cellH, item.img.height);
        });
    } else {
        // Manual Size: Cell size is determined by Canvas Size / Grid
        // W = cols * cellW + (cols-1) * padding
        // canvasW = cols * cellW + padding * cols - padding
        // canvasW + padding = cols * (cellW + padding)
        // cellW = ((canvasW + padding) / cols) - padding

        // Simplified: Available space for cells = Canvas - Padding*(Cols-1)
        const availableW = packerState.canvasW - (padding * (cols - 1));
        const availableH = packerState.canvasH - (padding * (rows - 1));

        cellW = Math.max(1, availableW / cols);
        cellH = Math.max(1, availableH / rows);
    }

    return { cols, rows, cellW, cellH, padding };
}

function renderPacker() {
    if (packerState.images.length === 0) {
        packerCanvas.width = 0;
        packerCanvas.height = 0;
        return;
    }

    const { cols, rows, cellW, cellH, padding } = calculateGridMetrics();

    // Calculate Total Size (Only for Auto Size mode, otherwise use manual)
    let totalW, totalH;

    if (packerState.autoSize) {
        totalW = cellW * cols + padding * (cols - 1);
        totalH = cellH * rows + padding * (rows - 1);
        // Ensure minimum size
        totalW = Math.max(1, totalW);
        totalH = Math.max(1, totalH);

        packerCanvas.width = totalW;
        packerCanvas.height = totalH;
    } else {
        // Manual Size
        packerCanvas.width = packerState.canvasW;
        packerCanvas.height = packerState.canvasH;
    }

    // 3. Draw
    packerCtx.clearRect(0, 0, packerCanvas.width, packerCanvas.height);

    packerState.images.forEach((item, index) => {
        const c = index % cols;
        const r = Math.floor(index / cols);

        // If index exceeds grid (e.g. fixed grid smaller than count), skip or draw outside?
        // Let's draw it anyway, it might be outside canvas.

        const cellX = c * (cellW + padding);
        const cellY = r * (cellH + padding);

        // Draw Selection Highlight
        if (index === packerState.selectedIndex) {
            packerCtx.fillStyle = 'rgba(137, 207, 240, 0.2)';
            packerCtx.fillRect(cellX, cellY, cellW, cellH);
            packerCtx.strokeStyle = '#89cff0';
            packerCtx.lineWidth = 2;
            packerCtx.strokeRect(cellX, cellY, cellW, cellH);
        }

        drawItemInCell(item, cellX, cellY, cellW, cellH);
    });

    document.getElementById('packerImageInfo').textContent = `${packerCanvas.width} x ${packerCanvas.height} px`;
}

// Helper canvas for chroma processing
const tempCanvas = document.createElement('canvas');
const tempCtx = tempCanvas.getContext('2d');

function drawItemInCell(item, x, y, w, h) {
    const { fitMode, align } = packerState;
    const { img, scale, offsetX, offsetY, chromaEnabled, chromaColor, chromaTolerance, chromaFeather } = item;

    let sourceImg = img;

    // Apply Chroma Key if enabled
    if (chromaEnabled) {
        tempCanvas.width = img.width;
        tempCanvas.height = img.height;
        tempCtx.clearRect(0, 0, img.width, img.height);
        tempCtx.drawImage(img, 0, 0);

        const imageData = tempCtx.getImageData(0, 0, img.width, img.height);

        // Convert hex color to rgb
        const r = parseInt(chromaColor.slice(1, 3), 16);
        const g = parseInt(chromaColor.slice(3, 5), 16);
        const b = parseInt(chromaColor.slice(5, 7), 16);

        const processed = applyChromaKey(imageData, { r, g, b }, chromaTolerance, chromaFeather || 0);

        tempCtx.putImageData(processed, 0, 0);
        sourceImg = tempCanvas; // Use processed canvas as source
    }

    let drawW = img.width;
    let drawH = img.height;
    let drawX = x;
    let drawY = y;

    // Base Scaling (before individual scale)
    // We apply individual scale ON TOP of the fit mode

    let baseW = img.width;
    let baseH = img.height;

    if (fitMode === 'stretch') {
        baseW = w;
        baseH = h;
    } else if (fitMode === 'contain') {
        const s = Math.min(w / img.width, h / img.height);
        baseW = img.width * s;
        baseH = img.height * s;
    } else if (fitMode === 'cover') {
        const s = Math.max(w / img.width, h / img.height);
        baseW = img.width * s;
        baseH = img.height * s;
    }

    // Apply Individual Scale
    drawW = baseW * scale;
    drawH = baseH * scale;

    // Alignment (within the cell box w x h)
    // Horizontal
    if (align === 'left') {
        drawX = x;
    } else if (align === 'right') {
        drawX = x + (w - drawW);
    } else { // center
        drawX = x + (w - drawW) / 2;
    }

    // Vertical
    if (align === 'top') {
        drawY = y;
    } else if (align === 'bottom') {
        drawY = y + (h - drawH);
    } else { // center
        drawY = y + (h - drawH) / 2;
    }

    // Apply Individual Offset
    drawX += offsetX;
    drawY += offsetY;

    // Clipping for Cover mode (optional, but good for atlas)
    // If we want to allow "overflow" with offset, we shouldn't clip strictly to cell.
    // But usually atlas cells shouldn't overlap.
    // Let's clip to cell area.
    packerCtx.save();
    packerCtx.beginPath();
    packerCtx.rect(x, y, w, h);
    packerCtx.clip();

    packerCtx.drawImage(sourceImg, drawX, drawY, drawW, drawH);

    packerCtx.restore();
}

function setPackerZoom(level) {
    packerState.zoom = Math.max(0.1, Math.min(5, level));
    packerCanvas.style.transform = `scale(${packerState.zoom})`;
    document.getElementById('packerZoomLevel').textContent = `${Math.round(packerState.zoom * 100)}%`;
}

function downloadAtlas() {
    if (packerState.images.length === 0) return;

    const link = document.createElement('a');
    const name = document.getElementById('packerFileName').value || 'atlas';
    const format = formatSelect.value; // image/png, image/jpeg, image/webp

    // Determine extension
    let ext = 'png';
    if (format === 'image/jpeg') ext = 'jpg';
    if (format === 'image/webp') ext = 'webp';

    link.download = `${name}.${ext}`;
    link.href = packerCanvas.toDataURL(format);
    link.click();
}
