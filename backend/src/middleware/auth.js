/**
 * 认证中间件
 * 用于保护需要认证的API路由
 */

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }
    
    const token = authHeader.substring(7); // 移除 "Bearer " 前缀
    
    try {
      const decoded = Buffer.from(token, 'base64').toString();
      
      // 检查token格式
      if (decoded.startsWith('homepage_') || decoded.startsWith('admin_')) {
        const timestamp = parseInt(decoded.replace(/^(homepage_|admin_)/, ''));
        const now = Date.now();
        const tokenAge = now - timestamp;
        
        // 检查token是否过期（24小时）
        if (tokenAge < 24 * 60 * 60 * 1000) {
          req.user = {
            type: decoded.startsWith('homepage_') ? 'homepage' : 'admin',
            timestamp: timestamp
          };
          return next();
        }
      }
    } catch (decodeError) {
      console.log('Token decode error:', decodeError);
    }
    
    return res.status(401).json({
      success: false,
      message: 'Token无效或已过期'
    });
    
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: '认证检查失败'
    });
  }
};

module.exports = {
  verifyToken
};
