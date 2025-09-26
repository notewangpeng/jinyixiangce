# 私有相册 Docker 部署指南

## 快速开始

### 方法一：使用 Docker Compose（推荐）

```bash
# 构建并启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

### 方法二：使用 Docker 命令

```bash
# 构建镜像
docker build -t photo-gallery .

# 运行容器
docker run -d \
  --name photo-gallery \
  -p 3000:3000 \
  -v $(pwd)/data:/app/data \
  photo-gallery

# 查看日志
docker logs -f photo-gallery

# 停止容器
docker stop photo-gallery
docker rm photo-gallery
```

## 访问应用

- **应用地址**: http://localhost:3000
- **健康检查**: http://localhost:3000/health
- **API文档**: http://localhost:3000/api

## 数据持久化

数据目录 `/app/data` 会映射到宿主机的 `./data` 目录，确保数据持久化。

## 环境变量

- `NODE_ENV`: 运行环境（默认: production）
- `PORT`: 服务端口（默认: 3000）

## 健康检查

容器包含健康检查功能，会自动检测服务状态。

## 日志查看

```bash
# 查看实时日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f photo-gallery
```

## 故障排除

1. **端口冲突**: 确保3000端口未被占用
2. **权限问题**: 确保data目录有写权限
3. **构建失败**: 检查网络连接和Docker版本

## 更新应用

```bash
# 停止服务
docker-compose down

# 重新构建
docker-compose build --no-cache

# 启动服务
docker-compose up -d
```
