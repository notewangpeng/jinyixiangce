const express = require('express');
const router = express.Router();

// 获取管理密码，支持环境变量配置
const getAdminPassword = () => {
  return process.env.ADMIN_PASSWORD || 'admin123'; // 默认密码
};

// 获取首页访问密码，支持环境变量配置
const getHomepagePassword = () => {
  return process.env.HOMEPAGE_PASSWORD || 'admin123'; // 默认密码
};

/**
 * POST /api/auth/verify
 * 验证管理员密码
 */
router.post('/verify', (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: '密码不能为空'
      });
    }
    
    const adminPassword = getAdminPassword();
    
    if (password === adminPassword) {
      // 生成简单的会话token（实际项目中应该使用JWT）
      const token = Buffer.from(`admin_${Date.now()}`).toString('base64');
      
      res.json({
        success: true,
        message: '验证成功',
        data: {
          token,
          expiresIn: 24 * 60 * 60 * 1000 // 24小时
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: '密码错误'
      });
    }
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(500).json({
      success: false,
      message: '验证失败，请稍后重试'
    });
  }
});

/**
 * POST /api/auth/check
 * 检查token是否有效
 */
router.post('/check', (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }
    
    // 简单的token验证（实际项目中应该验证JWT）
    try {
      const decoded = Buffer.from(token, 'base64').toString();
      if (decoded.startsWith('admin_')) {
        const timestamp = parseInt(decoded.replace('admin_', ''));
        const now = Date.now();
        const tokenAge = now - timestamp;
        
        // 检查token是否过期（24小时）
        if (tokenAge < 24 * 60 * 60 * 1000) {
          return res.json({
            success: true,
            message: 'Token有效'
          });
        }
      }
    } catch (decodeError) {
      console.log('Token decode error:', decodeError);
    }
    
    res.status(401).json({
      success: false,
      message: 'Token无效或已过期'
    });
  } catch (error) {
    console.error('Auth check error:', error);
    res.status(500).json({
      success: false,
      message: '认证检查失败'
    });
  }
});

/**
 * POST /api/auth/verify-homepage
 * 验证首页访问密码
 */
router.post('/verify-homepage', (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: '密码不能为空'
      });
    }
    
    const homepagePassword = getHomepagePassword();
    
    if (password === homepagePassword) {
      // 生成简单的会话token
      const token = Buffer.from(`homepage_${Date.now()}`).toString('base64');
      
      res.json({
        success: true,
        message: '验证成功',
        data: {
          token,
          expiresIn: 24 * 60 * 60 * 1000 // 24小时
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: '密码错误'
      });
    }
  } catch (error) {
    console.error('Homepage auth verification error:', error);
    res.status(500).json({
      success: false,
      message: '验证失败，请稍后重试'
    });
  }
});

module.exports = router;