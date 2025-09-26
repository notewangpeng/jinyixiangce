# 私有图片展示网站 - 成长记录相册

一个具有科幻风格动画效果的私有图片展示网站，用于记录家庭成长照片。

## 功能特色

- 🎯 **科幻动画**: 环形动态展示，GSAP 流畅动画
- 📸 **图片组管理**: 以相册组为单位组织照片
- 🚀 **高性能**: 自动生成缩略图，懒加载优化
- 🐳 **容器化部署**: Docker 一键启动
- 🎨 **黑科幻主题**: 发光效果、悬浮动画

## 技术栈

### 后端
- Node.js + Express
- SQLite 数据库
- Sharp 图片处理
- Multer 文件上传

### 前端
- React 18 + Vite
- GSAP 动画库
- Canvas 2D 渲染
- 响应式设计

## 项目结构

```
ph/
├── backend/           # 后端 API 服务
│   ├── src/
│   ├── uploads/       # 图片存储目录
│   └── database/      # SQLite 数据库
├── frontend/          # 前端 React 应用
│   ├── src/
│   └── public/
├── docker-compose.yml # Docker 编排配置
└── README.md
```

## 快速开始

### 使用 Docker（推荐）
```bash
docker-compose up -d
```

### 手动启动
```bash
# 启动后端
cd backend
npm install
npm start

# 启动前端
cd frontend
npm install
npm run dev
```

## API 接口

- `GET /api/groups` - 获取所有图片组
- `GET /api/groups/:id` - 获取指定图片组详情
- `POST /api/upload` - 上传图片到指定组
- `POST /api/groups` - 创建新的图片组

## 图片存储

图片按以下规则存储：
- `uploads/original/` - 原始图片
- `uploads/large/` - 查看用大图 (1920px)
- `uploads/thumb/` - 缩略图 (300px)

数据库只存储图片元数据，不存储图片内容。