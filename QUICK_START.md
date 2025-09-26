# 快速启动指南

## 一、修改管理密码

**重要：启动前必须先修改管理密码！**

编辑 `docker-compose.yml` 文件，找到以下部分：

```yaml
environment:
  - NODE_ENV=production
  - PORT=3001
  - ADMIN_PASSWORD=admin123  # 管理密码，请修改为您的密码
```

将 `admin123` 修改为您的安全密码，例如：

```yaml
environment:
  - NODE_ENV=production
  - PORT=3001
  - ADMIN_PASSWORD=my_secure_password_2024
```

## 二、启动服务

### 方式一：使用启动脚本（推荐）

**Linux/Mac：**
```bash
chmod +x docker-start.sh
./docker-start.sh
```

**Windows：**
```cmd
docker-start.bat
```

### 方式二：手动启动

**简单模式（推荐）：**
```bash
# 创建数据目录
mkdir -p data/database data/images/{original,large,thumb}

# 启动服务
docker-compose -f docker-compose.simple.yml up -d --build
```

**完整模式（包含Nginx）：**
```bash
# 创建数据目录
mkdir -p data/database data/images/{original,large,thumb}

# 启动服务
docker-compose up -d --build
```

## 三、访问应用

- **前端应用**: http://localhost:3000
- **后端API**: http://localhost:3001
- **健康检查**: http://localhost:3001/health

## 四、常用命令

```bash
# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart

# 停止服务
docker-compose down
```

## 五、数据目录

所有数据存储在 `data/` 目录下：
- 数据库：`data/database/photo_gallery.db`
- 图片：`data/images/` 下的所有文件

## 六、故障排除

### 端口冲突
如果3000或3001端口被占用，修改 `docker-compose.yml` 中的端口映射：
```yaml
ports:
  - "3002:3001"  # 将本地3001改为3002
```

### 权限问题
```bash
# Linux/Mac
chmod -R 755 data/
chown -R $USER:$USER data/
```

### 查看详细错误
```bash
docker-compose logs backend
docker-compose logs frontend
```

## 七、安全提醒

1. **必须修改默认密码**：`ADMIN_PASSWORD=admin123` 是默认密码，必须修改
2. **数据备份**：定期备份 `data/` 目录
3. **网络安全**：生产环境请配置防火墙和HTTPS
