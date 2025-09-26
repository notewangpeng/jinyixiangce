#!/bin/bash

# 私有相册管理系统 Docker 快速启动脚本

echo "🚀 启动私有相册管理系统..."

# 检查Docker是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

# 检查Docker Compose是否安装
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

# 提示用户修改管理密码
echo "⚠️  请修改 docker-compose.yml 文件中的管理密码："
echo "   在 environment 部分找到 ADMIN_PASSWORD=admin123"
echo "   将其修改为您的安全密码"
echo ""
read -p "修改完成后按回车键继续..."

# 创建数据目录
echo "📁 创建数据目录..."
mkdir -p data/database data/images/original data/images/large data/images/thumb

# 设置目录权限
echo "🔐 设置目录权限..."
chmod 755 data/database data/images
chmod 755 data/images/original data/images/large data/images/thumb

# 选择启动方式
echo "选择启动方式："
echo "1) 简单模式（仅前后端服务）"
echo "2) 完整模式（包含Nginx代理）"
read -p "请选择 (1-2): " choice

case $choice in
    1)
        echo "🚀 启动简单模式..."
        docker-compose -f docker-compose.simple.yml up -d --build
        ;;
    2)
        echo "🚀 启动完整模式..."
        docker-compose up -d --build
        ;;
    *)
        echo "❌ 无效选择，使用简单模式..."
        docker-compose -f docker-compose.simple.yml up -d --build
        ;;
esac

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 10

# 检查服务状态
echo "📊 检查服务状态..."
docker-compose ps

echo ""
echo "✅ 服务启动完成！"
echo ""
echo "🌐 访问地址："
echo "   前端应用: http://localhost:3000"
echo "   后端API: http://localhost:3001"
echo ""
echo "📝 管理密码配置在 docker-compose.yml 文件中的 ADMIN_PASSWORD"
echo ""
echo "🔧 常用命令："
echo "   查看日志: docker-compose logs -f"
echo "   停止服务: docker-compose down"
echo "   重启服务: docker-compose restart"
echo ""
