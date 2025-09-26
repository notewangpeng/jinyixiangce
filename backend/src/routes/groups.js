const express = require('express');
const PhotoService = require('../database/service');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const photoService = new PhotoService();

// 所有路由都需要认证
router.use(verifyToken);

// 获取所有图片组
router.get('/', async (req, res) => {
  try {
    const groups = await photoService.getAllGroups();
    res.json({
      success: true,
      data: groups
    });
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch photo groups',
      error: error.message
    });
  }
});

// 更新相册排序
router.put('/order', async (req, res) => {
  try {
    const { groupOrders } = req.body;
    
    if (!Array.isArray(groupOrders)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group order format. Expected: [{groupId: number, sortOrder: number}]'
      });
    }

    // 验证数据格式
    for (const order of groupOrders) {
      if (typeof order.groupId !== 'number' || typeof order.sortOrder !== 'number') {
        return res.status(400).json({
          success: false,
          message: 'Invalid group order format. Expected: [{groupId: number, sortOrder: number}]'
        });
      }
    }

    await photoService.updateGroupOrder(groupOrders);
    
    res.json({
      success: true,
      message: 'Group order updated successfully'
    });
  } catch (error) {
    console.error('Error updating group order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update group order',
      error: error.message
    });
  }
});

// 获取指定图片组详情
router.get('/:id', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    
    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    const group = await photoService.getGroupById(groupId);
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Photo group not found'
      });
    }

    res.json({
      success: true,
      data: group
    });
  } catch (error) {
    console.error('Error fetching group details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch group details',
      error: error.message
    });
  }
});

// 创建新的图片组
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Group name is required'
      });
    }

    const groupData = {
      name: name.trim(),
      description: description ? description.trim() : null
    };

    const newGroup = await photoService.createGroup(groupData);
    
    res.status(201).json({
      success: true,
      data: newGroup,
      message: 'Photo group created successfully'
    });
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create photo group',
      error: error.message
    });
  }
});

// 更新相册信息
router.put('/:id', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const { name, description } = req.body;

    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Group name is required'
      });
    }

    const groupData = {
      name: name.trim(),
      description: description ? description.trim() : null
    };

    const result = await photoService.updateGroup(groupId, groupData);
    
    if (!result.updated) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // 获取更新后的相册信息
    const updatedGroup = await photoService.getGroupById(groupId);

    res.json({
      success: true,
      data: updatedGroup,
      message: 'Group updated successfully'
    });
  } catch (error) {
    console.error('Error updating group:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update photo group',
      error: error.message
    });
  }
});

// 更新图片组封面
router.put('/:id/cover', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const { photoId } = req.body;

    if (isNaN(groupId) || !photoId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID or photo ID'
      });
    }

    const result = await photoService.updateGroupCover(groupId, photoId);
    
    if (!result.updated) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    res.json({
      success: true,
      message: 'Group cover updated successfully'
    });
  } catch (error) {
    console.error('Error updating group cover:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update group cover',
      error: error.message
    });
  }
});

// 删除图片组
router.delete('/:id', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    
    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    const result = await photoService.deleteGroup(groupId);
    
    if (!result.deleted) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    res.json({
      success: true,
      message: 'Photo group deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting group:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete photo group',
      error: error.message
    });
  }
});

// 更新照片排序
router.put('/:id/photos/order', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const { photoOrders } = req.body;

    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    if (!Array.isArray(photoOrders)) {
      return res.status(400).json({
        success: false,
        message: 'photoOrders must be an array'
      });
    }

    // 验证数据格式
    const isValidFormat = photoOrders.every(item => 
      typeof item.photoId === 'number' && 
      typeof item.sortOrder === 'number'
    );

    if (!isValidFormat) {
      return res.status(400).json({
        success: false,
        message: 'Invalid photo order format. Expected: [{photoId: number, sortOrder: number}]'
      });
    }

    const result = await photoService.updatePhotoOrder(groupId, photoOrders);
    
    if (result.updated) {
      res.json({
        success: true,
        message: 'Photo order updated successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to update photo order'
      });
    }
  } catch (error) {
    console.error('Error updating photo order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update photo order',
      error: error.message
    });
  }
});

// 获取相册照片列表
router.get('/:id/photos', async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    
    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    const photos = await photoService.getGroupPhotos(groupId);
    
    res.json({
      success: true,
      data: photos
    });
  } catch (error) {
    console.error('Error fetching group photos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch group photos',
      error: error.message
    });
  }
});

// 删除单张照片
router.delete('/:groupId/photos/:photoId', async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const photoId = parseInt(req.params.photoId);
    
    if (isNaN(groupId) || isNaN(photoId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID or photo ID'
      });
    }

    // 验证照片是否属于该相册
    const photos = await photoService.getGroupPhotos(groupId);
    const photo = photos.find(p => p.id === photoId);
    
    if (!photo) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found in this group'
      });
    }

    const result = await photoService.deletePhoto(photoId);
    
    if (!result.deleted) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
    }

    res.json({
      success: true,
      message: 'Photo deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting photo:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete photo',
      error: error.message
    });
  }
});

// 批量删除照片
router.delete('/:groupId/photos', async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const { photoIds } = req.body;
    
    if (isNaN(groupId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid group ID'
      });
    }

    if (!Array.isArray(photoIds) || photoIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'photoIds must be a non-empty array'
      });
    }

    // 验证所有照片ID都是数字
    const validPhotoIds = photoIds.filter(id => typeof id === 'number' && !isNaN(id));
    
    if (validPhotoIds.length !== photoIds.length) {
      return res.status(400).json({
        success: false,
        message: 'All photo IDs must be valid numbers'
      });
    }

    // 验证照片是否属于该相册
    const photos = await photoService.getGroupPhotos(groupId);
    const validPhotos = photos.filter(p => validPhotoIds.includes(p.id));
    
    if (validPhotos.length !== validPhotoIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Some photos do not belong to this group'
      });
    }

    // 批量删除照片
    const deletePromises = validPhotoIds.map(photoId => photoService.deletePhoto(photoId));
    const results = await Promise.all(deletePromises);
    
    const deletedCount = results.filter(result => result.deleted).length;

    res.json({
      success: true,
      message: `Successfully deleted ${deletedCount} photos`,
      deletedCount
    });
  } catch (error) {
    console.error('Error batch deleting photos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete photos',
      error: error.message
    });
  }
});

module.exports = router;