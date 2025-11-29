@echo off
setlocal
title SpliteCut Launcher

echo ==========================================
echo       SpliteCut 起動ツール
echo ==========================================

cd /d "%~dp0"

echo [1/3] 依存関係を確認しています...
if not exist "node_modules" (
    echo 初回起動のため、必要なファイルをインストールします...
    call npm install
    if errorlevel 1 (
        echo [エラー] インストールに失敗しました。Node.jsがインストールされているか確認してください。
        pause
        exit /b
    )
)

echo [2/3] サーバーを起動準備中...
echo ブラウザが自動的に開きます (http://localhost:5173)
echo 終了するには、このウィンドウを閉じるか Ctrl+C を押してください。

start "" "http://localhost:5173"

echo [3/3] 起動中...
call npm run dev

pause
