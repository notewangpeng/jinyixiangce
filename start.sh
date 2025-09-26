#!/bin/bash

# 私有图片展示网站启动脚本

echo "🚀 启动私有图片展示网站..."
echo ""

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

# 检查端口是否被占用
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo "⚠️  端口 $port 已被占用，请关闭占用该端口的程序或修改配置"
        return 1
    fi
    return 0
}

echo "🔍 检查端口占用情况..."
if ! check_port 80 || ! check_port 3000 || ! check_port 3001; then
    echo ""
    echo "如果您想使用不同的端口，请修改 docker-compose.yml 文件中的端口映射"
    exit 1
fi

# 创建必要的目录
echo "📁 创建必要的目录结构..."
mkdir -p backend/uploads/original
mkdir -p backend/uploads/large
mkdir -p backend/uploads/thumb

# 构建和启动服务
echo ""
echo "🔨 构建 Docker 镜像..."
docker-compose build

echo ""
echo "🚀 启动服务..."
docker-compose up -d

# 检查服务状态
echo ""
echo "⏳ 等待服务启动..."
sleep 10

echo ""
echo "🔍 检查服务状态..."
docker-compose ps

# 显示访问信息
echo ""
echo "✅ 启动完成！"
echo ""
echo "📍 访问地址："
echo "   🌐 网站首页: http://localhost"
echo "   🌐 管理页面: http://localhost/admin"
echo "   🌐 API 接口: http://localhost/api"
echo "   🌐 健康检查: http://localhost/health"
echo ""
echo "📊 服务状态："
echo "   后端 API: http://localhost:3001"
echo "   前端应用: http://localhost:3000"
echo "   Nginx 代理: http://localhost:80"
echo ""
echo "📝 其他命令："
echo "   查看日志: docker-compose logs -f"
echo "   停止服务: docker-compose down"
echo "   重启服务: docker-compose restart"
echo ""
echo "🎯 现在可以访问 http://localhost 开始使用您的私人相册了！"