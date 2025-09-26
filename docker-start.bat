@echo off
chcp 65001 >nul

echo 🚀 启动私有相册管理系统...

REM 检查Docker是否安装
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker 未安装，请先安装 Docker
    pause
    exit /b 1
)

REM 检查Docker Compose是否安装
docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose 未安装，请先安装 Docker Compose
    pause
    exit /b 1
)

REM 提示用户修改管理密码
echo ⚠️  请修改 docker-compose.yml 文件中的管理密码：
echo    在 environment 部分找到 ADMIN_PASSWORD=admin123
echo    将其修改为您的安全密码
echo.
pause

REM 创建数据目录
echo 📁 创建数据目录...
if not exist data mkdir data
if not exist data\database mkdir data\database
if not exist data\images mkdir data\images
if not exist data\images\original mkdir data\images\original
if not exist data\images\large mkdir data\images\large
if not exist data\images\thumb mkdir data\images\thumb

REM 选择启动方式
echo 选择启动方式：
echo 1) 简单模式（仅前后端服务）
echo 2) 完整模式（包含Nginx代理）
set /p choice=请选择 (1-2): 

if "%choice%"=="1" (
    echo 🚀 启动简单模式...
    docker-compose -f docker-compose.simple.yml up -d --build
) else if "%choice%"=="2" (
    echo 🚀 启动完整模式...
    docker-compose up -d --build
) else (
    echo ❌ 无效选择，使用简单模式...
    docker-compose -f docker-compose.simple.yml up -d --build
)

REM 等待服务启动
echo ⏳ 等待服务启动...
timeout /t 10 /nobreak >nul

REM 检查服务状态
echo 📊 检查服务状态...
docker-compose ps

echo.
echo ✅ 服务启动完成！
echo.
echo 🌐 访问地址：
echo    前端应用: http://localhost:3000
echo    后端API: http://localhost:3001
echo.
echo 📝 管理密码配置在 docker-compose.yml 文件中的 ADMIN_PASSWORD
echo.
echo 🔧 常用命令：
echo    查看日志: docker-compose logs -f
echo    停止服务: docker-compose down
echo    重启服务: docker-compose restart
echo.
pause
