const sharp = require('sharp');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

class ImageProcessor {
  constructor() {
    this.uploadsDir = path.join(__dirname, '../../../data/images');

    // 图片尺寸配置
    this.config = {
      large: {
        width: 1920,
        height: 1080,
        quality: 85,
        format: 'jpeg'
      },
      thumb: {
        width: 300,
        height: 300,
        quality: 80,
        format: 'jpeg'
      }
    };
  }

  // 确保上传目录存在（按相册ID分组）
  async ensureDirectories(groupId) {
    try {
      const groupDir = path.join(this.uploadsDir, `group_${groupId}`);
      const originalDir = path.join(groupDir, 'original');
      const largeDir = path.join(groupDir, 'large');
      const thumbDir = path.join(groupDir, 'thumb');
      
      await fs.ensureDir(originalDir);
      await fs.ensureDir(largeDir);
      await fs.ensureDir(thumbDir);
      
      return {
        groupDir,
        originalDir,
        largeDir,
        thumbDir
      };
    } catch (error) {
      console.error('Error creating upload directories:', error);
      throw error;
    }
  }

  // 生成唯一文件名
  generateFileName(originalName) {
    const ext = path.extname(originalName).toLowerCase();
    const baseName = uuidv4();
    return `${baseName}${ext}`;
  }

  // 验证图片文件类型
  isValidImageType(mimetype) {
    const validTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/webp',
      'image/gif',
      'image/bmp',
      'image/tiff'
    ];
    return validTypes.includes(mimetype.toLowerCase());
  }

  // 获取图片元数据
  async getImageMetadata(filePath) {
    try {
      const metadata = await sharp(filePath).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size || 0
      };
    } catch (error) {
      console.error('Error getting image metadata:', error);
      throw error;
    }
  }

  // 处理单张图片（生成大图和缩略图）
  async processImage(inputBuffer, originalName, mimetype, dirs) {
    try {
      // 验证文件类型
      if (!this.isValidImageType(mimetype)) {
        throw new Error(`Unsupported image type: ${mimetype}`);
      }

      const fileName = this.generateFileName(originalName);
      const baseName = path.parse(fileName).name;

      // 定义输出路径（使用传入的目录结构）
      const paths = {
        original: path.join(dirs.originalDir, fileName),
        large: path.join(dirs.largeDir, `${baseName}.jpg`),
        thumb: path.join(dirs.thumbDir, `${baseName}.jpg`)
      };

      // 保存原始文件
      await fs.writeFile(paths.original, inputBuffer);

      // 获取原始图片的元数据
      const originalMetadata = await this.getImageMetadata(paths.original);

      // 生成大图（用于查看）
      await sharp(inputBuffer)
        .resize(this.config.large.width, this.config.large.height, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ 
          quality: this.config.large.quality,
          progressive: true
        })
        .toFile(paths.large);

      // 生成缩略图（正方形裁剪）
      await sharp(inputBuffer)
        .resize(this.config.thumb.width, this.config.thumb.height, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ 
          quality: this.config.thumb.quality,
          progressive: true
        })
        .toFile(paths.thumb);

      // 获取文件大小
      const stats = await fs.stat(paths.original);

      // 返回处理结果（使用新的路径格式）
      const groupId = path.basename(dirs.groupDir).replace('group_', '');
      return {
        filename: fileName,
        original_path: `uploads/group_${groupId}/original/${fileName}`,
        large_path: `uploads/group_${groupId}/large/${baseName}.jpg`,
        thumb_path: `uploads/group_${groupId}/thumb/${baseName}.jpg`,
        file_size: stats.size,
        width: originalMetadata.width,
        height: originalMetadata.height,
        mime_type: mimetype
      };

    } catch (error) {
      console.error('Error processing image:', error);
      throw error;
    }
  }

  // 批量处理图片
  async processImages(files, groupId) {
    const results = [];
    const errors = [];

    // 确保目录存在
    const dirs = await this.ensureDirectories(groupId);

    for (const file of files) {
      try {
        const result = await this.processImage(
          file.buffer, 
          file.originalname, 
          file.mimetype,
          dirs
        );
        results.push({
          ...result,
          originalName: file.originalname
        });
      } catch (error) {
        errors.push({
          filename: file.originalname,
          error: error.message
        });
      }
    }

    return { results, errors };
  }

  // 删除图片文件
  async deleteImageFiles(imagePaths) {
    const deletePromises = [];

    if (imagePaths.original_path) {
      deletePromises.push(this.safeDeleteFile(path.join(__dirname, '../../../', imagePaths.original_path)));
    }
    if (imagePaths.large_path) {
      deletePromises.push(this.safeDeleteFile(path.join(__dirname, '../../../', imagePaths.large_path)));
    }
    if (imagePaths.thumb_path) {
      deletePromises.push(this.safeDeleteFile(path.join(__dirname, '../../../', imagePaths.thumb_path)));
    }

    try {
      await Promise.all(deletePromises);
      return true;
    } catch (error) {
      console.error('Error deleting image files:', error);
      return false;
    }
  }

  // 安全删除文件（忽略不存在的文件）
  async safeDeleteFile(filePath) {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
      // 文件不存在，忽略错误
    }
  }

  // 获取图片统计信息
  async getStorageStats() {
    try {
      const stats = {
        original: await this.getDirectoryStats(this.originalDir),
        large: await this.getDirectoryStats(this.largeDir),
        thumb: await this.getDirectoryStats(this.thumbDir)
      };

      return {
        totalFiles: stats.original.count + stats.large.count + stats.thumb.count,
        totalSize: stats.original.size + stats.large.size + stats.thumb.size,
        breakdown: stats
      };
    } catch (error) {
      console.error('Error getting storage stats:', error);
      return null;
    }
  }

  // 获取目录统计信息
  async getDirectoryStats(dirPath) {
    try {
      const files = await fs.readdir(dirPath);
      let totalSize = 0;
      
      for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = await fs.stat(filePath);
        if (stats.isFile()) {
          totalSize += stats.size;
        }
      }

      return {
        count: files.length,
        size: totalSize
      };
    } catch (error) {
      return { count: 0, size: 0 };
    }
  }
}

module.exports = ImageProcessor;