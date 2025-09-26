import axios from 'axios';

// 创建 axios 实例
const api = axios.create({
  baseURL: '/api',
  timeout: 0, // 取消超时限制
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 添加认证头
    const token = sessionStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('Response Error:', error.response?.status, error.response?.data);
    
    if (error.response?.status === 401) {
      // 未认证，清除认证状态并跳转到登录页
      sessionStorage.removeItem('isAuthenticated');
      sessionStorage.removeItem('authToken');
      window.location.href = '/auth';
      return;
    } else if (error.response?.status === 404) {
      throw new Error('资源未找到');
    } else if (error.response?.status === 500) {
      throw new Error('服务器内部错误');
    } else if (error.code === 'NETWORK_ERROR') {
      throw new Error('网络连接错误');
    }
    
    throw error;
  }
);

// 图片组相关API
export const groupsAPI = {
  // 获取所有图片组
  getAll: () => api.get('/groups'),
  
  // 获取指定图片组详情
  getById: (id) => api.get(`/groups/${id}`),
  
  // 创建新图片组
  create: (data) => api.post('/groups', data),
  
  // 更新图片组信息
  update: (id, data) => api.put(`/groups/${id}`, data),
  
  // 删除图片组
  deleteGroup: (id) => api.delete(`/groups/${id}`),
  
  // 更新图片组封面
  updateCover: (id, photoId) => api.put(`/groups/${id}/cover`, { photoId }),
  
  // 获取相册照片列表
  getPhotos: (id) => api.get(`/groups/${id}/photos`),
  
  // 更新照片排序
  updatePhotoOrder: (id, photoOrders) => api.put(`/groups/${id}/photos/order`, { photoOrders }),
  
  // 删除单张照片
  deletePhoto: (groupId, photoId) => api.delete(`/groups/${groupId}/photos/${photoId}`),
  
  // 批量删除照片
  deletePhotos: (groupId, photoIds) => api.delete(`/groups/${groupId}/photos`, { data: { photoIds } }),
  
  // 更新相册排序
  updateOrder: (groupOrders) => api.put('/groups/order', { groupOrders })
};

// 图片上传相关API
export const uploadAPI = {
  // 批量上传图片
  uploadMultiple: (formData, onProgress) => {
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(progress);
        }
      },
    });
  },
  
  // 单个图片上传
  uploadSingle: (formData, onProgress) => {
    return api.post('/upload/single', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(progress);
        }
      },
    });
  },
  
  // 获取存储统计信息
  getStats: () => api.get('/upload/stats'),
};

// 工具函数
export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  // 如果已经是完整URL，直接返回
  if (imagePath.startsWith('http')) return imagePath;
  // 如果已经包含uploads路径，不需要重复添加
  if (imagePath.startsWith('/uploads')) {
    // 对于服务器提供的绝对路径，直接返回
    return imagePath;
  }
  // 如果是相对路径格式（如uploads/...），添加前导斜杠
  if (imagePath.startsWith('uploads/')) {
    return `/${imagePath}`;
  }
  // 如果是相对路径格式（如original/...），添加/uploads/前缀
  if (imagePath.startsWith('original/') || imagePath.startsWith('large/') || imagePath.startsWith('thumb/')) {
    return `/uploads/${imagePath}`;
  }
  // 如果路径不包含uploads，添加/uploads/前缀
  if (!imagePath.includes('uploads')) {
    return `/uploads/${imagePath}`;
  }
  // 其他情况，直接返回路径
  return imagePath;
};

// 格式化文件大小
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 验证图片文件类型
export const isValidImageFile = (file) => {
  const validTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp'
  ];
  return validTypes.includes(file.type.toLowerCase());
};

// 错误处理函数
export const handleApiError = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  } else if (error.message) {
    return error.message;
  } else {
    return '发生未知错误';
  }
};

export default api;