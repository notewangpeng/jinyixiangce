# Docker 配置总结

## 重写的文件

### 1. 后端 Dockerfile (`backend/Dockerfile`)
**主要改进：**
- ✅ 支持新的数据目录结构 (`/data/database`, `/data/images`)
- ✅ 添加环境变量支持 (`ADMIN_PASSWORD`)
- ✅ 创建非root用户运行，提高安全性
- ✅ 设置正确的目录权限

### 2. Docker Compose 配置
**完整版 (`docker-compose.yml`)**：
- ✅ 数据目录映射：`./data/database` → `/data/database`
- ✅ 图片目录映射：`./data/images` → `/data/images`
- ✅ 环境变量配置：`ADMIN_PASSWORD`
- ✅ 包含Nginx反向代理服务

**简化版 (`docker-compose.simple.yml`)**：
- ✅ 仅包含前后端服务
- ✅ 适合开发和简单部署

### 3. 环境配置
**环境变量文件 (`env.example`)**：
- ✅ 管理密码配置
- ✅ 数据库路径配置
- ✅ 图片存储路径配置

## 数据目录映射

### 本地目录结构
```
ph/
├── data/                    # 数据根目录
│   ├── database/           # 数据库文件
│   │   └── photo_gallery.db
│   └── images/             # 图片存储
│       ├── original/       # 原始图片
│       ├── large/          # 大图版本
│       └── thumb/          # 缩略图版本
```

### 容器内映射
```
容器内路径         本地路径
/data/database  →  ./data/database
/data/images    →  ./data/images
```

## 安全特性

### 1. 非root用户运行
- 创建专用用户 `nodejs` (UID: 1001)
- 避免以root权限运行应用
- 设置正确的文件权限

### 2. 环境变量配置
- 管理密码通过环境变量配置
- 支持 `.env` 文件配置
- 默认密码可自定义

### 3. 数据隔离
- 数据目录独立映射
- 容器重启不影响数据
- 便于备份和迁移

## 部署方式

### 快速启动
```bash
# Linux/Mac
./docker-start.sh

# Windows
docker-start.bat
```

### 手动启动
```bash
# 简单模式
docker-compose -f docker-compose.simple.yml up -d

# 完整模式
docker-compose up -d
```

### 环境配置
```bash
# 复制环境变量文件
cp env.example .env

# 编辑配置
nano .env
```

## 配置说明

### 必需配置
- `ADMIN_PASSWORD`: 管理页面密码（必须修改）

### 可选配置
- `NODE_ENV`: 运行环境
- `PORT`: 服务端口
- `DB_PATH`: 数据库路径
- `IMAGES_PATH`: 图片存储路径

## 服务端口

| 服务 | 端口 | 说明 |
|------|------|------|
| 前端 | 3000 | React应用 |
| 后端 | 3001 | API服务 |
| Nginx | 80 | 反向代理（可选） |

## 数据持久化

### 数据目录
- **数据库**: `./data/database/photo_gallery.db`
- **图片**: `./data/images/` 下所有文件

### 备份建议
```bash
# 备份数据
tar -czf backup_$(date +%Y%m%d).tar.gz data/

# 恢复数据
tar -xzf backup_20240101.tar.gz
```

## 故障排除

### 常见问题
1. **权限问题**: 检查数据目录权限
2. **端口冲突**: 修改docker-compose.yml中的端口映射
3. **密码问题**: 检查.env文件中的ADMIN_PASSWORD配置

### 调试命令
```bash
# 查看日志
docker-compose logs -f

# 进入容器
docker-compose exec backend sh

# 重启服务
docker-compose restart
```

## 生产环境建议

### 1. 安全配置
- 修改默认管理密码
- 配置防火墙规则
- 使用HTTPS证书

### 2. 性能优化
- 调整Docker资源限制
- 配置图片缓存
- 使用CDN加速

### 3. 监控维护
- 设置日志轮转
- 配置健康检查
- 定期备份数据

## 更新升级

### 代码更新
```bash
# 拉取最新代码
git pull

# 重新构建
docker-compose up -d --build
```

### 数据迁移
数据目录结构变更会自动处理，无需手动干预。
