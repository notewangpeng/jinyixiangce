@echo off
echo 🔍 检查 Node.js 版本...
node --version

echo.
echo 🔍 检查 npm 版本...
npm --version

echo.
echo 🔍 验证版本要求...
for /f "tokens=2 delims=v." %%a in ('node --version') do (
    if %%a GEQ 18 (
        echo ✅ Node.js 版本符合要求 ^(需要 18+^)
    ) else (
        echo ❌ Node.js 版本不符合要求 ^(当前 %%a, 需要 18+^)
    )
)

echo.
echo 🚀 准备启动前端开发服务器...
echo 请按任意键继续...
pause >nul

cd frontend
echo 启动前端服务...
npm run dev