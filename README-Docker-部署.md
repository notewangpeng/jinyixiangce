# 今宜相册 Docker 部署指南

## 🚀 快速部署

### 1. 构建镜像
```bash
# 先构建前端
cd frontend && npm run build && cd ..

# 构建Docker镜像
docker build -f Dockerfile.final -t jinyixiangce .
```

### 2. 配置密码
编辑 `docker-compose.yml` 文件，修改密码环境变量：

```yaml
environment:
  - NODE_ENV=production
  - PORT=3000
  - ADMIN_PASSWORD=your_secure_password_here  # 管理页面密码
  - HOMEPAGE_PASSWORD=admin123                # 首页访问密码
```

### 3. 启动服务
```bash
docker compose up -d
```

### 4. 访问应用
- 主页：http://localhost:3000（需要输入首页访问密码）
- 管理页面：http://localhost:3000/admin（需要输入管理密码）

## 🔐 安全配置

### 设置强密码
建议使用包含大小写字母、数字和特殊字符的强密码：

```yaml
environment:
  - ADMIN_PASSWORD=MySecure@Password123!    # 管理页面密码
  - HOMEPAGE_PASSWORD=MyHomepage@Password456!  # 首页访问密码
```

### 使用环境变量文件
创建 `.env` 文件：
```bash
ADMIN_PASSWORD=MySecure@Password123!
HOMEPAGE_PASSWORD=MyHomepage@Password456!
```

然后在 docker-compose.yml 中引用：
```yaml
environment:
  - ADMIN_PASSWORD=${ADMIN_PASSWORD}
  - HOMEPAGE_PASSWORD=${HOMEPAGE_PASSWORD}
```

## 📁 数据持久化

数据存储在 `./data` 目录中：
- 数据库：`./data/database/photo_gallery.db`
- 图片文件：`./data/images/`

## 🛠️ 管理命令

```bash
# 查看容器状态
docker compose ps

# 查看日志
docker compose logs -f

# 停止服务
docker compose down

# 重启服务
docker compose restart

# 更新镜像
docker compose pull
docker compose up -d
```

## 🔧 故障排除

### 检查容器状态
```bash
docker compose ps
```

### 查看详细日志
```bash
docker compose logs -f jinyi-photo-gallery
```

### 进入容器调试
```bash
docker exec -it jinyi-photo-gallery sh
```

## 📊 镜像信息

- **镜像名称**: jinyixiangce
- **镜像大小**: 约500MB (优化后)
- **基础镜像**: node:20-alpine
- **端口**: 3000
- **数据卷**: ./data:/app/data

## ✨ 新功能特性

- 🔐 **双重密码保护**: 首页访问密码 + 管理页面密码
- 🚫 **无超时限制**: 支持上传任意大小和数量的图片
- 📁 **智能存储**: 图片按相册ID分组存储
- 🎨 **美观界面**: 现代化的密码验证页面
- ⚡ **快速启动**: 无示例数据，纯净启动
