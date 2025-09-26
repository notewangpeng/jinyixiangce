# Docker 部署指南

## 概述
本指南介绍如何使用Docker和Docker Compose部署私有相册管理系统。

## 目录结构
```
ph/
├── data/                         # 数据目录（映射到容器）
│   ├── database/                # 数据库文件
│   │   └── photo_gallery.db
│   └── images/                  # 图片存储
│       ├── original/            # 原始图片
│       ├── large/               # 大图版本
│       └── thumb/               # 缩略图版本
├── backend/                     # 后端代码
├── frontend/                    # 前端代码
├── docker-compose.yml           # Docker Compose配置
├── nginx.conf                   # Nginx配置
└── env.example                  # 环境变量示例
```

## 快速开始

### 1. 环境准备
确保已安装：
- Docker
- Docker Compose

### 2. 配置环境变量
```bash
# 复制环境变量示例文件
cp env.example .env

# 编辑环境变量文件
nano .env
```

**重要配置项：**
```bash
# 设置管理密码（必须修改）
ADMIN_PASSWORD=your_secure_password_here
```

### 3. 启动服务
```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 访问应用
- **前端应用**: http://localhost:3000
- **后端API**: http://localhost:3001
- **Nginx代理**: http://localhost:80 (如果启用)

## 服务说明

### 后端服务 (backend)
- **端口**: 3001
- **数据映射**: 
  - `./data/database` → `/data/database`
  - `./data/images` → `/data/images`
- **环境变量**:
  - `ADMIN_PASSWORD`: 管理页面密码
  - `NODE_ENV`: 运行环境
  - `PORT`: 服务端口

### 前端服务 (frontend)
- **端口**: 3000
- **构建**: 基于Nginx的静态文件服务
- **依赖**: 后端服务

### Nginx代理 (nginx)
- **端口**: 80, 443
- **功能**: 反向代理和静态文件服务
- **图片映射**: `./data/images` → `/var/www/uploads`

## 数据管理

### 数据持久化
所有数据都存储在 `./data` 目录下：
- **数据库**: `./data/database/photo_gallery.db`
- **图片**: `./data/images/` 目录下的所有文件

### 备份数据
```bash
# 备份整个数据目录
tar -czf photo_gallery_backup_$(date +%Y%m%d).tar.gz data/

# 恢复数据
tar -xzf photo_gallery_backup_20240101.tar.gz
```

### 迁移数据
```bash
# 停止服务
docker-compose down

# 复制数据到新位置
cp -r data/ /new/location/

# 修改docker-compose.yml中的映射路径
# 重新启动服务
docker-compose up -d
```

## 安全配置

### 1. 修改默认密码
```bash
# 在.env文件中设置强密码
ADMIN_PASSWORD=your_very_secure_password_123
```

### 2. 网络安全
- 默认情况下，所有服务都在内部网络中
- 只有指定的端口对外暴露
- 可以通过防火墙进一步限制访问

### 3. 数据权限
- 容器以非root用户运行
- 数据目录权限已正确设置

## 故障排除

### 查看日志
```bash
# 查看所有服务日志
docker-compose logs

# 查看特定服务日志
docker-compose logs backend
docker-compose logs frontend
```

### 重启服务
```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

### 重建服务
```bash
# 重建并启动服务
docker-compose up -d --build

# 强制重建（不使用缓存）
docker-compose build --no-cache
```

### 清理资源
```bash
# 停止并删除容器
docker-compose down

# 删除容器和网络
docker-compose down --volumes

# 清理未使用的镜像
docker system prune
```

## 生产环境建议

### 1. 使用环境变量文件
```bash
# 创建生产环境配置
cp env.example .env.production

# 使用特定环境文件
docker-compose --env-file .env.production up -d
```

### 2. 配置反向代理
在生产环境中，建议使用Nginx或Traefik作为反向代理，处理SSL证书和负载均衡。

### 3. 监控和日志
- 配置日志轮转
- 设置监控告警
- 定期备份数据

### 4. 性能优化
- 调整Docker资源限制
- 配置图片缓存策略
- 使用CDN加速图片访问

## 更新应用

### 更新代码
```bash
# 拉取最新代码
git pull

# 重新构建并启动
docker-compose up -d --build
```

### 数据库迁移
数据库结构变更会自动处理，无需手动干预。

## 常见问题

### Q: 忘记管理密码怎么办？
A: 修改 `.env` 文件中的 `ADMIN_PASSWORD` 值，然后重启服务。

### Q: 图片无法显示？
A: 检查 `./data/images` 目录权限和映射配置。

### Q: 数据库连接失败？
A: 检查 `./data/database` 目录是否存在且有正确权限。

### Q: 如何扩展存储？
A: 修改 `docker-compose.yml` 中的卷映射路径，指向更大的存储位置。
