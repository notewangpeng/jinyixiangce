import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Upload, Trash2, Eye, FolderPlus, X, CheckCircle, AlertCircle } from 'lucide-react';
import { groupsAPI, uploadAPI, isValidImageFile, formatFileSize, handleApiError } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import './AdminPage.css';

const AdminPage = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  
  const [creating, setCreating] = useState(false); // 新增创建状态
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const response = await groupsAPI.getAll();
      setGroups(response.data.data || []);
      
      // 如果没有选中组且有组存在，选择第一个
      if (!selectedGroup && response.data.data.length > 0) {
        setSelectedGroup(response.data.data[0]);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async (groupData) => {
    // 防止重复提交
    if (creating) {
      return;
    }
    
    // 检查相册名称是否已存在
    const existingGroup = groups.find(group => 
      group.name.toLowerCase() === groupData.name.toLowerCase()
    );
    
    if (existingGroup) {
      setUploadResults({
        success: false,
        message: `相册名称 "${groupData.name}" 已存在，请使用其他名称`
      });
      return;
    }
    
    try {
      setCreating(true);
      const response = await groupsAPI.create(groupData);
      if (response.data.success) {
        // 立即更新本地状态，无需等待重新获取
        const newGroup = response.data.data;
        setGroups(prevGroups => [...prevGroups, newGroup]);
        setSelectedGroup(newGroup);
        setShowCreateGroup(false);
        setUploadResults({
          success: true,
          message: `相册 "${groupData.name}" 创建成功！`
        });
      }
    } catch (error) {
      console.error('Error creating group:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    } finally {
      setCreating(false);
    }
  };

  const handleFileSelect = (files) => {
    if (!selectedGroup) {
      setUploadResults({
        success: false,
        message: '请先选择或创建一个相册'
      });
      return;
    }

    const validFiles = Array.from(files).filter(file => {
      if (!isValidImageFile(file)) {
        console.warn(`Invalid file type: ${file.name}`);
        return false;
      }
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        console.warn(`File too large: ${file.name}`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) {
      setUploadResults({
        success: false,
        message: '没有有效的图片文件'
      });
      return;
    }

    uploadFiles(validFiles);
  };

  const uploadFiles = async (files) => {
    try {
      setUploading(true);
      setUploadProgress(0);
      setUploadResults(null);

      const formData = new FormData();
      formData.append('groupId', selectedGroup.id);
      
      files.forEach(file => {
        formData.append('photos', file);
      });

      const response = await uploadAPI.uploadMultiple(formData, (progress) => {
        setUploadProgress(progress);
      });

      if (response.data.success) {
        setUploadResults({
          success: true,
          message: `成功上传 ${response.data.data.uploaded} 张照片`,
          details: response.data
        });
        
        // 刷新组列表
        await fetchGroups();
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files);
    }
  };

  const handleDeleteGroup = async (group) => {
    if (!window.confirm(`确定要删除相册 "${group.name}" 吗？这将删除所有相关照片。`)) {
      return;
    }

    try {
      await groupsAPI.delete(group.id);
      await fetchGroups();
      
      if (selectedGroup?.id === group.id) {
        setSelectedGroup(groups.length > 1 ? groups.find(g => g.id !== group.id) : null);
      }
      
      setUploadResults({
        success: true,
        message: `相册 "${group.name}" 已删除`
      });
    } catch (error) {
      console.error('Error deleting group:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    }
  };

  if (loading) {
    return <LoadingSpinner message="加载管理页面中..." />;
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1 className="page-title">
          <Upload className="title-icon" />
          相册管理
        </h1>
        <p className="page-subtitle">上传和管理您的珍贵照片</p>
      </div>

      <div className="admin-content">
        {/* 左侧相册列表 */}
        <div className="groups-sidebar">
          <div className="sidebar-header">
            <h3>相册列表</h3>
            <button
              onClick={() => setShowCreateGroup(true)}
              className="create-group-button glow-hover"
              title="创建新相册"
            >
              <FolderPlus size={20} />
            </button>
          </div>

          <div className="groups-list">
            {groups.length === 0 ? (
              <div className="empty-groups">
                <p>还没有相册</p>
                <button
                  onClick={() => setShowCreateGroup(true)}
                  className="create-first-group glow-hover"
                >
                  创建第一个相册
                </button>
              </div>
            ) : (
              groups.map(group => (
                <div
                  key={group.id}
                  className={`group-item ${selectedGroup?.id === group.id ? 'selected' : ''}`}
                  onClick={() => setSelectedGroup(group)}
                >
                  <div className="group-info">
                    <h4 className="group-name">{group.name}</h4>
                    <p className="group-count">{group.photo_count || 0} 张照片</p>
                    {group.description && (
                      <p className="group-desc">{group.description}</p>
                    )}
                  </div>
                  <div className="group-actions">
                    <Link
                      to={`/group/${group.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="action-button view-button"
                      title="查看相册"
                    >
                      <Eye size={16} />
                    </Link>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteGroup(group);
                      }}
                      className="action-button delete-button"
                      title="删除相册"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 右侧上传区域 */}
        <div className="upload-area">
          {selectedGroup ? (
            <div className="upload-container">
              <div className="selected-group-info">
                <h3>上传到: {selectedGroup.name}</h3>
                <p>当前有 {selectedGroup.photo_count || 0} 张照片</p>
              </div>

              <div
                className={`drop-zone ${dragOver ? 'drag-over' : ''} ${uploading ? 'uploading' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !uploading && fileInputRef.current?.click()}
              >
                {uploading ? (
                  <div className="upload-progress">
                    <div className="progress-circle">
                      <div className="progress-bar" style={{ '--progress': `${uploadProgress}%` }}></div>
                    </div>
                    <p>上传中... {uploadProgress}%</p>
                  </div>
                ) : (
                  <div className="drop-zone-content">
                    <Upload className="upload-icon" size={48} />
                    <h3>拖拽图片到这里或点击选择</h3>
                    <p>支持 JPG, JPEG, PNG, WebP, GIF, BMP 格式</p>
                    <p>单个文件最大 50MB，最多同时上传 20 个文件</p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => handleFileSelect(e.target.files)}
                style={{ display: 'none' }}
              />
            </div>
          ) : (
            <div className="no-group-selected">
              <FolderPlus size={64} className="no-group-icon" />
              <h3>请选择或创建一个相册</h3>
              <p>在左侧选择现有相册，或创建一个新相册开始上传照片</p>
              <button
                onClick={() => setShowCreateGroup(true)}
                className="create-group-cta glow-hover"
              >
                创建新相册
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 创建相册弹窗 */}
      {showCreateGroup && (
        <CreateGroupModal
          onClose={() => setShowCreateGroup(false)}
          onSubmit={handleCreateGroup}
        />
      )}

      {/* 结果提示 */}
      {uploadResults && (
        <ResultToast
          result={uploadResults}
          onClose={() => setUploadResults(null)}
        />
      )}
    </div>
  );
};

// 创建相册弹窗组件
const CreateGroupModal = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.name.trim() && !submitting) {
      setSubmitting(true);
      try {
        await onSubmit(formData);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <h3>创建新相册</h3>
          <button onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="groupName">相册名称 *</label>
            <input
              id="groupName"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="输入相册名称"
              required
              autoFocus
              disabled={submitting}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="groupDesc">相册描述</label>
            <textarea
              id="groupDesc"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="输入相册描述（可选）"
              rows={3}
              disabled={submitting}
            />
          </div>
          
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="button-secondary" disabled={submitting}>
              取消
            </button>
            <button 
              type="submit" 
              className="button-primary glow-hover" 
              disabled={submitting || !formData.name.trim()}
            >
              {submitting ? '创建中...' : '创建相册'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 结果提示组件
const ResultToast = ({ result, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`result-toast ${result.success ? 'success' : 'error'} animate-slide-in`}>
      <div className="toast-content">
        <div className="toast-icon">
          {result.success ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
        </div>
        <div className="toast-message">
          <p className="toast-title">{result.message}</p>
          {result.details && result.details.errors && result.details.errors.length > 0 && (
            <div className="toast-details">
              <p>失败的文件:</p>
              <ul>
                {result.details.errors.map((error, index) => (
                  <li key={index}>{error.filename}: {error.error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <button onClick={onClose} className="toast-close">
        <X size={16} />
      </button>
    </div>
  );
};

export default AdminPage;