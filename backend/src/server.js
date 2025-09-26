const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');

// 导入路由
const groupsRouter = require('./routes/groups');
const uploadRouter = require('./routes/upload');
const authRouter = require('./routes/auth');

// 导入数据库初始化
const { createTables } = require('./database/init');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件配置
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'], // 支持 React 开发服务器
  credentials: true
}));

app.use(express.json({ limit: '1gb' })); // 增加到1GB
app.use(express.urlencoded({ extended: true, limit: '1gb' })); // 增加到1GB

// 静态文件服务 - 提供图片访问
app.use('/uploads', express.static(path.join(__dirname, '../../data/images')));

// 提供前端静态文件服务（生产环境）
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../frontend/dist')));
}

// API 路由
app.use('/api/groups', groupsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/auth', authRouter);

// 根路径 - 生产环境返回前端页面
if (process.env.NODE_ENV === 'production') {
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
  });
  
  // 处理前端路由
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
  });
} else {
  // 开发环境返回API信息
  app.get('/', (req, res) => {
    res.json({
      message: 'Private Photo Gallery API',
      version: '1.0.0',
      endpoints: {
        groups: '/api/groups',
        upload: '/api/upload',
        static: '/uploads'
      }
    });
  });
}

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 全局错误处理中间件
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);

  // Multer 错误处理
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: '文件过大，请检查文件大小'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: '文件数量过多，一次最多上传20个文件，请分批上传'
      });
    }
  }

  // 默认错误响应
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 处理（仅在开发环境）
if (process.env.NODE_ENV !== 'production') {
  app.use('*', (req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found'
    });
  });
}

// 初始化数据库并启动服务器
async function startServer() {
  try {
    console.log('Initializing database...');
    await createTables();
    console.log('✓ Database initialized successfully');

    // 确保上传根目录存在（图片现在按相册ID分组存储）
    const uploadsDir = path.join(__dirname, '../../data/images');
    await fs.ensureDir(uploadsDir);
    console.log('✓ Upload root directory ensured');

    app.listen(PORT, () => {
      console.log('');
      console.log('🚀 Private Photo Gallery API Server Started!');
      console.log('');
      console.log(`📍 Server running on: http://localhost:${PORT}`);
      console.log(`📍 API endpoints: http://localhost:${PORT}/api`);
      console.log(`📍 Static files: http://localhost:${PORT}/uploads`);
      console.log(`📍 Health check: http://localhost:${PORT}/health`);
      console.log('');
      console.log('🎯 Ready to serve your private photo gallery!');
      console.log('');
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 处理进程退出
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down gracefully...');
  process.exit(0);
});

// 启动服务器
startServer();