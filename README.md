# PrismCut Anima

**PrismCut Anima** は、静止画に命を吹き込み、光のプリズムのように多彩な表現を生み出すWebツールです。
スプライトシートの分割、結合、そしてGIFアニメーション生成を、この一つのアプリケーションで実現します。

**PrismCut Anima** is a web-based tool designed to breathe life into static images, creating diverse expressions like a prism of light. It combines sprite sheet splitting, packing, and GIF animation generation into a single, ethereal application.

![PrismCut Anima OGP](public/OGP.webp)

## ✨ Features (機能)

### 💎 Prism (Split & Pack)
*   **Sprite Cutter (分解モード)**:
    *   一枚の画像をグリッド状に自動分割し、個別のフレームとしてダウンロードできます。
    *   Automatically split a single image into a grid and download individual frames.
*   **Sprite Packer (結合モード)**:
    *   複数の画像をドラッグ＆ドロップで一枚のスプライトシート（アトラス）に結合します。個別の位置調整や並び替えも可能です。
    *   Combine multiple images into a single sprite sheet (atlas). Supports drag-and-drop reordering and individual image adjustments.

### 🦋 Anima (Animation)
*   **GIF Animator**:
    *   スプライトシートからGIFアニメーションを生成します。
    *   Generate GIF animations from sprite sheets.
*   **Timing Control**:
    *   FPS、Loops/Sec、Durationなど、直感的なタイミング調整が可能です。
    *   Precise control over FPS, Loops/Sec, or Duration.
*   **Preview**:
    *   ズームや再生コントロール付きのプレビュー機能で、仕上がりを即座に確認できます。
    *   Instant preview with zoom and playback controls.

### 🎨 Advanced Chroma Key (高精度クロマキー)
*   **HSL-based Keying**:
    *   HSL色空間を使用した高精度な背景透過処理を実現しました。
    *   High-precision background removal using HSL color space.
*   **EyeDropper**:
    *   画面上の任意の色をスポイトで取得し、透過色として設定できます。
    *   Pick any color from the screen to set as the transparent key color.
*   **Feathering**:
    *   境界を滑らかにぼかすことで、ジャギーのない美しい仕上がりになります。
    *   Smooth edge blending for high-quality results.

## 🛠️ Tech Stack
*   **Frontend**: Vanilla JavaScript (ES Modules)
*   **Styling**: Vanilla CSS (Glassmorphism, Ethereal Angelic Theme)
*   **Build Tool**: Vite
*   **Libraries**:
    *   `jszip`: For creating ZIP archives of split images.
    *   `gif.js`: For client-side GIF generation.

## 🚀 Getting Started

### Prerequisites (前提条件)
*   Node.js (v14 or higher)
*   npm (v6 or higher)

### Installation (インストール)

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/prismcut-anima.git
    cd prismcut-anima
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Start the development server:
    ```bash
    npm run dev
    ```

4.  Open your browser and navigate to `http://localhost:5173`.

## 📜 License

This project is licensed under the MIT License - see below for details.

---

### MIT License

Copyright (c) 2024 PrismCut Anima Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
