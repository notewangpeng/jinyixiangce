@echo off
echo 🚀 启动私有图片展示网站...
echo.

REM 检查 Docker 是否安装
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker 未安装，请先安装 Docker Desktop
    pause
    exit /b 1
)

docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose 未安装，请先安装 Docker Compose
    pause
    exit /b 1
)

REM 创建必要的目录
echo 📁 创建必要的目录结构...
if not exist "backend\uploads\original" mkdir backend\uploads\original
if not exist "backend\uploads\large" mkdir backend\uploads\large
if not exist "backend\uploads\thumb" mkdir backend\uploads\thumb

REM 构建和启动服务
echo.
echo 🔨 构建 Docker 镜像...
docker-compose build

echo.
echo 🚀 启动服务...
docker-compose up -d

REM 等待服务启动
echo.
echo ⏳ 等待服务启动...
timeout /t 10 /nobreak >nul

echo.
echo 🔍 检查服务状态...
docker-compose ps

REM 显示访问信息
echo.
echo ✅ 启动完成！
echo.
echo 📍 访问地址：
echo    🌐 网站首页: http://localhost
echo    🌐 管理页面: http://localhost/admin
echo    🌐 API 接口: http://localhost/api
echo    🌐 健康检查: http://localhost/health
echo.
echo 📊 服务状态：
echo    后端 API: http://localhost:3001
echo    前端应用: http://localhost:3000
echo    Nginx 代理: http://localhost:80
echo.
echo 📝 其他命令：
echo    查看日志: docker-compose logs -f
echo    停止服务: docker-compose down
echo    重启服务: docker-compose restart
echo.
echo 🎯 现在可以访问 http://localhost 开始使用您的私人相册了！

REM 询问是否打开浏览器
echo.
set /p open_browser=是否现在打开浏览器？ (y/n): 
if /i "%open_browser%"=="y" (
    start http://localhost
)

pause