# 数据目录迁移说明

## 概述
将相册图片和数据库文件从项目内部目录迁移到项目同级的 `data` 目录下，实现数据与代码的分离。

## 目录结构变更

### 迁移前
```
ph/
├── backend/
│   ├── photo_gallery.db          # 数据库文件
│   └── uploads/                  # 图片存储目录
│       ├── original/            # 原始图片
│       ├── large/               # 大图版本
│       └── thumb/               # 缩略图版本
└── frontend/
```

### 迁移后
```
ph/
├── data/                         # 新增数据目录
│   ├── database/                # 数据库目录
│   │   └── photo_gallery.db      # 数据库文件
│   └── images/                  # 图片存储目录
│       ├── original/            # 原始图片
│       ├── large/               # 大图版本
│       └── thumb/               # 缩略图版本
├── backend/
└── frontend/
```

## 修改的文件

### 1. 数据库配置 (`backend/src/database/init.js`)
```javascript
// 修改前
const dbDir = path.join(__dirname, '../..');
const dbPath = path.join(dbDir, 'photo_gallery.db');

// 修改后
const dbDir = path.join(__dirname, '../../../data/database');
const dbPath = path.join(dbDir, 'photo_gallery.db');
```

### 2. 服务器配置 (`backend/src/server.js`)
```javascript
// 修改前
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
const uploadsDir = path.join(__dirname, '../uploads');

// 修改后
app.use('/uploads', express.static(path.join(__dirname, '../../data/images')));
const uploadsDir = path.join(__dirname, '../../data/images');
```

### 3. 图片处理器 (`backend/src/utils/imageProcessor.js`)
```javascript
// 修改前
this.uploadsDir = path.join(__dirname, '../../uploads');

// 修改后
this.uploadsDir = path.join(__dirname, '../../../data/images');
```

## 迁移步骤

1. **创建新目录结构**
   ```bash
   mkdir data
   mkdir data/database
   mkdir data/images
   ```

2. **复制现有数据**
   ```bash
   copy backend\photo_gallery.db data\database\
   xcopy backend\uploads data\images\ /E /I
   ```

3. **修改配置文件**
   - 更新数据库路径配置
   - 更新图片存储路径配置
   - 更新静态文件服务路径

## 优势

1. **数据与代码分离**：数据文件不再与源代码混合
2. **便于备份**：只需备份 `data` 目录即可保存所有用户数据
3. **便于部署**：可以独立管理数据目录的权限和位置
4. **便于迁移**：数据目录可以轻松移动到其他位置

## 注意事项

1. **路径依赖**：所有相关代码都已更新路径配置
2. **数据完整性**：现有数据已完整迁移到新位置
3. **服务重启**：需要重启后端服务以应用新的配置
4. **备份建议**：建议定期备份 `data` 目录

## 验证

迁移完成后，可以通过以下方式验证：

1. 检查 `data/database/photo_gallery.db` 文件是否存在
2. 检查 `data/images/` 目录下是否有 original、large、thumb 三个子目录
3. 启动后端服务，确认数据库连接正常
4. 访问前端，确认图片显示正常
