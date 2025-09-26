# Docker 部署步骤指南

## 一、打镜像步骤

### 1. 构建后端镜像
```bash
# 进入后端目录
cd backend

# 构建后端镜像
docker build -t photo-gallery-backend:latest .

# 查看构建的镜像
docker images | grep photo-gallery-backend
```

### 2. 构建前端镜像
```bash
# 进入前端目录
cd ../frontend

# 构建前端镜像
docker build -t photo-gallery-frontend:latest .

# 查看构建的镜像
docker images | grep photo-gallery-frontend
```

### 3. 验证镜像构建
```bash
# 查看所有镜像
docker images

# 应该看到类似输出：
# REPOSITORY                TAG       IMAGE ID       CREATED         SIZE
# photo-gallery-frontend    latest    xxxxxxxxxx     X minutes ago   XX MB
# photo-gallery-backend     latest    xxxxxxxxxx     X minutes ago   XX MB
```

## 二、本地Docker Compose启动步骤

### 1. 环境准备
```bash
# 确保在项目根目录
cd /path/to/your/project

# 检查必要文件是否存在
ls -la
# 应该看到：docker-compose.yml, docker-compose.simple.yml
```

### 2. 配置管理密码
```bash
# 编辑 docker-compose.yml 文件
nano docker-compose.yml
# 或者使用其他编辑器
# code docker-compose.yml
# vim docker-compose.yml
```

**必须修改的配置：**
```yaml
# 在 docker-compose.yml 文件中找到并修改
environment:
  - ADMIN_PASSWORD=your_secure_password_here  # 修改为您的安全密码
```

### 3. 创建数据目录
```bash
# 创建数据目录结构
mkdir -p data/database
mkdir -p data/images/original
mkdir -p data/images/large
mkdir -p data/images/thumb

# 设置目录权限（Linux/Mac）
chmod 755 data/database data/images
chmod 755 data/images/original data/images/large data/images/thumb
```

### 4. 选择启动方式

#### 方式一：简单模式（推荐开发使用）
```bash
# 使用简化版配置启动
docker-compose -f docker-compose.simple.yml up -d --build

# 查看服务状态
docker-compose -f docker-compose.simple.yml ps
```

#### 方式二：完整模式（包含Nginx代理）
```bash
# 使用完整配置启动
docker-compose up -d --build

# 查看服务状态
docker-compose ps
```

### 5. 验证服务启动
```bash
# 查看所有容器状态
docker ps

# 查看服务日志
docker-compose logs -f

# 或者查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 6. 访问应用
- **前端应用**: http://localhost:3000
- **后端API**: http://localhost:3001
- **健康检查**: http://localhost:3001/health

## 三、快速启动脚本

### Linux/Mac 快速启动
```bash
# 给脚本执行权限
chmod +x docker-start.sh

# 运行启动脚本
./docker-start.sh
```

### Windows 快速启动
```cmd
# 运行批处理文件
docker-start.bat
```

## 四、常用管理命令

### 查看服务状态
```bash
# 查看所有服务
docker-compose ps

# 查看服务日志
docker-compose logs

# 实时查看日志
docker-compose logs -f
```

### 重启服务
```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
docker-compose restart frontend
```

### 停止服务
```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷
docker-compose down --volumes
```

### 更新服务
```bash
# 重新构建并启动
docker-compose up -d --build

# 强制重新构建（不使用缓存）
docker-compose build --no-cache
docker-compose up -d
```

## 五、故障排除

### 1. 端口冲突
```bash
# 检查端口占用
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001

# 修改端口映射（编辑docker-compose.yml）
# ports:
#   - "3002:3001"  # 将本地3001改为3002
```

### 2. 权限问题
```bash
# 检查数据目录权限
ls -la data/

# 修复权限
chmod -R 755 data/
chown -R $USER:$USER data/
```

### 3. 镜像构建失败
```bash
# 清理Docker缓存
docker system prune -a

# 重新构建
docker-compose build --no-cache
```

### 4. 服务无法启动
```bash
# 查看详细错误信息
docker-compose logs backend
docker-compose logs frontend

# 检查配置文件
docker-compose config
```

## 六、生产环境部署

### 1. 使用不同的compose文件
```bash
# 创建生产环境配置
cp docker-compose.yml docker-compose.production.yml

# 修改生产环境配置中的密码
# 然后使用特定配置文件启动
docker-compose -f docker-compose.production.yml up -d
```

### 2. 数据备份
```bash
# 备份数据目录
tar -czf backup_$(date +%Y%m%d_%H%M%S).tar.gz data/

# 恢复数据
tar -xzf backup_20240101_120000.tar.gz
```

### 3. 监控和维护
```bash
# 查看资源使用情况
docker stats

# 清理未使用的资源
docker system prune

# 查看磁盘使用情况
docker system df
```

## 七、完整部署流程示例

```bash
# 1. 克隆项目（如果从远程）
git clone <repository-url>
cd photo-gallery

# 2. 配置管理密码
nano docker-compose.yml  # 修改ADMIN_PASSWORD

# 3. 创建数据目录
mkdir -p data/{database,images/{original,large,thumb}}

# 4. 构建镜像
docker-compose build

# 5. 启动服务
docker-compose up -d

# 6. 验证服务
curl http://localhost:3001/health
curl http://localhost:3000

# 7. 查看日志
docker-compose logs -f
```

## 八、服务访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端应用 | http://localhost:3000 | 用户界面 |
| 后端API | http://localhost:3001 | API接口 |
| 健康检查 | http://localhost:3001/health | 服务状态 |
| 静态文件 | http://localhost:3001/uploads | 图片访问 |
| Nginx代理 | http://localhost:80 | 反向代理（完整模式） |

## 九、数据目录结构

```
data/
├── database/
│   └── photo_gallery.db    # SQLite数据库文件
└── images/
    ├── original/           # 原始图片
    ├── large/             # 大图版本
    └── thumb/             # 缩略图版本
```

## 十、注意事项

1. **首次启动**：确保修改 `docker-compose.yml` 文件中的 `ADMIN_PASSWORD`
2. **数据持久化**：所有数据存储在 `data/` 目录下
3. **端口冲突**：确保3000和3001端口未被占用
4. **权限问题**：确保Docker有权限访问数据目录
5. **防火墙**：确保相关端口在防火墙中开放
