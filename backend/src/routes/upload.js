const express = require('express');
const multer = require('multer');
const ImageProcessor = require('../utils/imageProcessor');
const PhotoService = require('../database/service');

const router = express.Router();
const imageProcessor = new ImageProcessor();
const photoService = new PhotoService();

// 配置 multer 用于文件上传（使用内存存储）
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    // 取消文件大小限制
    // 取消文件数量限制
  },
  fileFilter: (req, file, cb) => {
    // 验证文件类型
    if (imageProcessor.isValidImageType(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
    }
  }
});

// 批量上传图片到指定组
router.post('/', upload.array('photos'), async (req, res) => {
  try {
    const { groupId, title, description } = req.body;
    const files = req.files;

    // 验证参数
    if (!groupId || isNaN(parseInt(groupId))) {
      return res.status(400).json({
        success: false,
        message: 'Valid group ID is required'
      });
    }

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    // 验证组是否存在
    const group = await photoService.getGroupById(parseInt(groupId));
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Photo group not found'
      });
    }

    // 处理所有上传的图片
    const { results, errors } = await imageProcessor.processImages(files, parseInt(groupId));

    // 将处理成功的图片保存到数据库
    const savedPhotos = [];
    const saveErrors = [];

    for (const result of results) {
      try {
        const photoData = {
          group_id: parseInt(groupId),
          filename: result.filename,
          original_path: result.original_path,
          large_path: result.large_path,
          thumb_path: result.thumb_path,
          title: title || null,
          description: description || null,
          taken_at: null, // 可以从EXIF数据中提取
          file_size: result.file_size,
          width: result.width,
          height: result.height,
          mime_type: result.mime_type
        };

        const savedPhoto = await photoService.addPhotoToGroup(photoData);
        savedPhotos.push(savedPhoto);
      } catch (error) {
        saveErrors.push({
          filename: result.originalName,
          error: error.message
        });
      }
    }

    // 如果是第一张图片且组没有封面，设置为封面
    if (savedPhotos.length > 0 && !group.cover_image_id) {
      try {
        await photoService.updateGroupCover(parseInt(groupId), savedPhotos[0].id);
      } catch (error) {
        console.error('Error setting group cover:', error);
      }
    }

    // 返回结果
    const response = {
      success: true,
      data: {
        uploaded: savedPhotos.length,
        failed: errors.length + saveErrors.length,
        photos: savedPhotos
      },
      message: `Successfully uploaded ${savedPhotos.length} photos`
    };

    if (errors.length > 0 || saveErrors.length > 0) {
      response.errors = [...errors, ...saveErrors];
    }

    res.status(201).json(response);

  } catch (error) {
    console.error('Error uploading photos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload photos',
      error: error.message
    });
  }
});

// 单文件上传
router.post('/single', upload.single('photo'), async (req, res) => {
  try {
    const { groupId, title, description } = req.body;
    const file = req.file;

    if (!groupId || isNaN(parseInt(groupId))) {
      return res.status(400).json({
        success: false,
        message: 'Valid group ID is required'
      });
    }

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // 验证组是否存在
    const group = await photoService.getGroupById(parseInt(groupId));
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Photo group not found'
      });
    }

    // 确保目录存在
    const dirs = await imageProcessor.ensureDirectories(parseInt(groupId));
    
    // 处理图片
    const result = await imageProcessor.processImage(
      file.buffer,
      file.originalname,
      file.mimetype,
      dirs
    );

    // 保存到数据库
    const photoData = {
      group_id: parseInt(groupId),
      filename: result.filename,
      original_path: result.original_path,
      large_path: result.large_path,
      thumb_path: result.thumb_path,
      title: title || null,
      description: description || null,
      taken_at: null,
      file_size: result.file_size,
      width: result.width,
      height: result.height,
      mime_type: result.mime_type
    };

    const savedPhoto = await photoService.addPhotoToGroup(photoData);

    // 如果是第一张图片且组没有封面，设置为封面
    if (!group.cover_image_id) {
      try {
        await photoService.updateGroupCover(parseInt(groupId), savedPhoto.id);
      } catch (error) {
        console.error('Error setting group cover:', error);
      }
    }

    res.status(201).json({
      success: true,
      data: savedPhoto,
      message: 'Photo uploaded successfully'
    });

  } catch (error) {
    console.error('Error uploading photo:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload photo',
      error: error.message
    });
  }
});

// 获取存储统计信息
router.get('/stats', async (req, res) => {
  try {
    const stats = await imageProcessor.getStorageStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error getting storage stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get storage statistics',
      error: error.message
    });
  }
});

module.exports = router;