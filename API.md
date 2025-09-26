# API 接口文档

私有图片展示网站提供 RESTful API 接口，用于管理相册和照片。

## 基础信息

- **基础URL**: `http://localhost:3001/api`
- **认证方式**: 无需认证
- **数据格式**: JSON
- **字符编码**: UTF-8

## 通用响应格式

```json
{
  "success": true,
  "data": {},
  "message": "操作成功"
}
```

错误响应：
```json
{
  "success": false,
  "message": "错误信息",
  "error": "详细错误描述"
}
```

## 相册管理 API

### 获取所有相册

```http
GET /api/groups
```

响应示例：
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "家庭聚会",
      "description": "2024年春节家庭聚会照片",
      "cover_image_id": 5,
      "photo_count": 12,
      "cover_thumb": "uploads/thumb/abc123.jpg",
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### 获取指定相册详情

```http
GET /api/groups/{id}
```

参数：
- `id` (path): 相册ID

响应示例：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "家庭聚会",
    "description": "2024年春节家庭聚会照片",
    "cover_image_id": 5,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-15T10:30:00Z",
    "photos": [
      {
        "id": 1,
        "group_id": 1,
        "filename": "photo1.jpg",
        "original_path": "uploads/original/abc123.jpg",
        "large_path": "uploads/large/abc123.jpg",
        "thumb_path": "uploads/thumb/abc123.jpg",
        "title": "全家福",
        "description": "2024年春节全家福照片",
        "taken_at": "2024-01-01T12:00:00Z",
        "file_size": 2048576,
        "width": 4000,
        "height": 3000,
        "mime_type": "image/jpeg",
        "created_at": "2024-01-01T12:30:00Z"
      }
    ]
  }
}
```

### 创建新相册

```http
POST /api/groups
```

请求体：
```json
{
  "name": "相册名称",
  "description": "相册描述（可选）"
}
```

响应示例：
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "相册名称",
    "description": "相册描述"
  },
  "message": "Photo group created successfully"
}
```

### 更新相册封面

```http
PUT /api/groups/{id}/cover
```

参数：
- `id` (path): 相册ID

请求体：
```json
{
  "photoId": 10
}
```

### 删除相册

```http
DELETE /api/groups/{id}
```

参数：
- `id` (path): 相册ID

## 图片上传 API

### 批量上传图片

```http
POST /api/upload
Content-Type: multipart/form-data
```

表单参数：
- `groupId` (form-data): 目标相册ID
- `photos` (form-data): 图片文件（支持多个）
- `title` (form-data, 可选): 图片标题
- `description` (form-data, 可选): 图片描述

响应示例：
```json
{
  "success": true,
  "data": {
    "uploaded": 3,
    "failed": 1,
    "photos": [
      {
        "id": 15,
        "group_id": 1,
        "filename": "abc123.jpg",
        "original_path": "uploads/original/abc123.jpg",
        "large_path": "uploads/large/abc123.jpg",
        "thumb_path": "uploads/thumb/abc123.jpg",
        "title": null,
        "description": null,
        "file_size": 2048576,
        "width": 4000,
        "height": 3000,
        "mime_type": "image/jpeg"
      }
    ]
  },
  "errors": [
    {
      "filename": "invalid.txt",
      "error": "Unsupported file type"
    }
  ],
  "message": "Successfully uploaded 3 photos"
}
```

### 单个图片上传

```http
POST /api/upload/single
Content-Type: multipart/form-data
```

表单参数：
- `groupId` (form-data): 目标相册ID
- `photo` (form-data): 图片文件
- `title` (form-data, 可选): 图片标题
- `description` (form-data, 可选): 图片描述

### 获取存储统计信息

```http
GET /api/upload/stats
```

响应示例：
```json
{
  "success": true,
  "data": {
    "totalFiles": 150,
    "totalSize": 524288000,
    "breakdown": {
      "original": {
        "count": 50,
        "size": 314572800
      },
      "large": {
        "count": 50,
        "size": 157286400
      },
      "thumb": {
        "count": 50,
        "size": 52428800
      }
    }
  }
}
```

## 静态文件访问

### 图片文件

```http
GET /uploads/{type}/{filename}
```

参数：
- `type`: 图片类型，可选值：`original`、`large`、`thumb`
- `filename`: 文件名

示例：
- 原图: `http://localhost:3001/uploads/original/abc123.jpg`
- 大图: `http://localhost:3001/uploads/large/abc123.jpg`
- 缩略图: `http://localhost:3001/uploads/thumb/abc123.jpg`

## 健康检查

### 服务状态检查

```http
GET /health
```

响应示例：
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00Z",
  "uptime": 3600
}
```

## 错误代码

| HTTP状态码 | 说明 |
|-----------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 404 | 资源未找到 |
| 500 | 服务器内部错误 |

## 文件格式支持

支持的图片格式：
- JPEG/JPG
- PNG
- WebP
- GIF
- BMP
- TIFF

## 限制说明

- 单个文件最大 50MB
- 批量上传最多 20 个文件
- 文件名会自动重命名为 UUID 格式
- 图片会自动生成三种尺寸：原图、大图(1920px)、缩略图(300px)

## 使用示例

### JavaScript 示例

```javascript
// 获取所有相册
async function getGroups() {
  const response = await fetch('/api/groups');
  const data = await response.json();
  return data.data;
}

// 上传图片
async function uploadPhotos(groupId, files) {
  const formData = new FormData();
  formData.append('groupId', groupId);
  
  for (let file of files) {
    formData.append('photos', file);
  }
  
  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });
  
  return await response.json();
}
```

### cURL 示例

```bash
# 获取所有相册
curl -X GET http://localhost:3001/api/groups

# 创建相册
curl -X POST http://localhost:3001/api/groups \
  -H "Content-Type: application/json" \
  -d '{"name":"我的相册","description":"测试相册"}'

# 上传图片
curl -X POST http://localhost:3001/api/upload \
  -F "groupId=1" \
  -F "photos=@photo1.jpg" \
  -F "photos=@photo2.jpg"
```