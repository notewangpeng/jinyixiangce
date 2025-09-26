import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize, X, Info, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';
import { groupsAPI, getImageUrl } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ImageViewer from '../components/ImageViewer';
import './GroupDetailPage.css';

const GroupDetailPage = () => {
  const { id } = useParams();
  const location = useLocation(); // 用于获取URL参数
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false); // 默认非全屏模式
  const [showThumbnailView, setShowThumbnailView] = useState(true); // 默认缩略图视图模式
  const [showDescriptionModal, setShowDescriptionModal] = useState(false); // 描述弹窗状态
  const [viewerScale, setViewerScale] = useState(1); // 图片查看器缩放
  const [viewerRotation, setViewerRotation] = useState(0); // 图片查看器旋转

  // 图片查看器控制函数
  const handleZoomIn = () => {
    const newScale = Math.min(4, viewerScale * 1.2);
    setViewerScale(newScale);
  };

  const handleZoomOut = () => {
    const newScale = Math.max(0.1, viewerScale / 1.2);
    setViewerScale(newScale);
  };

  const handleRotate = () => {
    const newRotation = viewerRotation + 90;
    setViewerRotation(newRotation);
  };

  const handleResetView = () => {
    setViewerScale(1);
    setViewerRotation(0);
  };

  // 解析URL参数获取目标图片索引
  const getTargetPhotoIndex = () => {
    const searchParams = new URLSearchParams(location.search);
    const photoIndex = searchParams.get('photoIndex');
    return photoIndex ? parseInt(photoIndex, 10) : 0;
  };

  // 在组件卸载时保存当前相册ID到 sessionStorage
  useEffect(() => {
    return () => {
      // 保存当前相册ID到 sessionStorage，以便返回首页时恢复
      console.log('💾 保存相册ID到sessionStorage:', id);
      sessionStorage.setItem('selectedGroupId', id);
    };
  }, [id]);

  useEffect(() => {
    fetchGroupDetail().then(() => {
      // 在获取到相册详情后，设置目标图片索引
      const targetIndex = getTargetPhotoIndex();
      if (targetIndex >= 0) {
        setCurrentPhotoIndex(targetIndex);
      }
    });
  }, [id]);

  // 当有照片时，自动进入全屏模式
  useEffect(() => {
    if (group?.photos?.length > 0) {
      setViewerOpen(true);
      setShowThumbnailView(false);
    } else {
      setViewerOpen(false);
      setShowThumbnailView(true);
    }
  }, [group]);

  useEffect(() => {
    // 键盘导航
    const handleKeyDown = (event) => {
      // 如果没有照片，只处理ESC键
      if (!group?.photos?.length) {
        if (event.key === 'Escape') {
          // 检查是否应该返回到管理页面
          if (window.history.length > 1) {
            const referrer = document.referrer;
            if (referrer && referrer.includes('/admin')) {
              navigate('/admin');
            } else {
              navigate(-1);
            }
          } else {
            navigate('/');
          }
        }
        return;
      }
      
      switch (event.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          event.preventDefault();
          previousPhoto();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          event.preventDefault();
          nextPhoto();
          break;
        case 'Escape':
          if (viewerOpen) {
            // 如果正在查看图片，关闭图片查看器
            setViewerOpen(false);
            setShowThumbnailView(true);
          } else {
            // 如果在照片列表页面，先保存相册ID，然后返回上一页或首页
            console.log('💾 ESC键退出，保存相册ID到sessionStorage:', id);
            sessionStorage.setItem('selectedGroupId', id);
            
            // 检查是否应该返回到管理页面
            if (window.history.length > 1) {
              // 尝试检查上一页是否是管理页面
              const referrer = document.referrer;
              if (referrer && referrer.includes('/admin')) {
                navigate('/admin');
              } else {
                navigate(-1); // 返回上一页
              }
            } else {
              navigate('/'); // 如果没有历史记录，返回首页
            }
          }
          break;
        case 'Enter':
        case ' ':
          if (currentPhoto) {
            event.preventDefault();
            setViewerOpen(true);
            setShowThumbnailView(false);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [group, currentPhotoIndex, viewerOpen, navigate]);

  const fetchGroupDetail = async () => {
    try {
      setError(null);
      const response = await groupsAPI.getById(id);
      if (response.data.success) {
        setGroup(response.data.data);
      } else {
        setError('加载相册详情失败');
      }
    } catch (err) {
      console.error('Error fetching group detail:', err);
      setError('加载相册详情失败，请稍后再试');
    }
  };

  const nextPhoto = () => {
    if (group?.photos?.length > 1) {
      setCurrentPhotoIndex((prev) => 
        prev === group.photos.length - 1 ? 0 : prev + 1
      );
    }
  };

  const previousPhoto = () => {
    if (group?.photos?.length > 1) {
      setCurrentPhotoIndex((prev) => 
        prev === 0 ? group.photos.length - 1 : prev - 1
      );
    }
  };

  const handleThumbnailClick = (index) => {
    setCurrentPhotoIndex(index);
    setViewerOpen(true);
    setShowThumbnailView(false);
  };

  if (false) { // 移除加载检查，根据项目规范不显示加载动画
    return <LoadingSpinner message="加载相册详情中..." />;
  }

  if (error) {
    return (
      <div className="group-detail-page error-state">
        <div className="error-message">
          <h2>❌ {error}</h2>
          <div className="error-actions">
            <button onClick={fetchGroupDetail} className="retry-button glow-hover">
              重新加载
            </button>
            <button onClick={() => {
              if (window.history.length > 1) {
                const referrer = document.referrer;
                if (referrer && referrer.includes('/admin')) {
                  navigate('/admin');
                } else {
                  navigate(-1);
                }
              } else {
                navigate('/');
              }
            }} className="back-button glow-hover">
              返回上一页
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="group-detail-page error-state">
        <div className="error-message">
          <h2>📷 相册未找到</h2>
          <button onClick={() => {
            if (window.history.length > 1) {
              const referrer = document.referrer;
              if (referrer && referrer.includes('/admin')) {
                navigate('/admin');
              } else {
                navigate(-1);
              }
            } else {
              navigate('/');
            }
          }} className="back-button glow-hover">
            返回上一页
          </button>
        </div>
      </div>
    );
  }

  const currentPhoto = group.photos?.[currentPhotoIndex];

  return (
    <div className="group-detail-page">

      {/* 主要内容区域 */}
      {group.photos?.length > 0 ? (
        <>
          {showThumbnailView ? (
            /* 缩略图网格视图 */
            <div className="thumbnail-grid-view">
              <div className="photo-grid">
                {group.photos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className={`grid-item ${index === currentPhotoIndex ? 'active' : ''}`}
                    onClick={() => handleThumbnailClick(index)}
                  >
                    <img
                      src={getImageUrl(photo.large_path)}
                      alt={photo.title || `照片 ${index + 1}`}
                      loading="lazy"
                    />
                    <div className="grid-item-overlay">
                      <div className="item-number">{index + 1}</div>
                      {photo.title && (
                        <div className="item-title">{photo.title}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* 操作提示 */}
          {showThumbnailView && (
            <div className="controls-hint">
              <div className="hint-item">
                <span className="hint-key">Enter</span>
                <span className="hint-text">全屏查看</span>
              </div>
              <div className="hint-item">
                <span className="hint-key">Esc</span>
                <span className="hint-text">返回首页</span>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="empty-group">
          <div className="empty-icon">📷</div>
          <h3>这个相册还没有照片</h3>
          <p>去管理页面添加一些照片吧！</p>
        </div>
      )}

      {/* 描述弹窗 */}
      {showDescriptionModal && (
        <div className="description-modal-overlay" onClick={() => setShowDescriptionModal(false)}>
          <div className="description-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="description-modal-header">
              <h3>相册描述</h3>
              <button 
                className="description-modal-close"
                onClick={() => setShowDescriptionModal(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="description-modal-body">
              <p>{group.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* 全屏图片查看器 */}
      {viewerOpen && currentPhoto && (
        <ImageViewer
          photos={group.photos}
          currentIndex={currentPhotoIndex}
          onClose={() => {
            setViewerOpen(false);
            setShowThumbnailView(true);
          }}
          onIndexChange={setCurrentPhotoIndex}
          scale={viewerScale}
          rotation={viewerRotation}
          onScaleChange={setViewerScale}
          onRotationChange={setViewerRotation}
          group={group}
          viewerScale={viewerScale}
          viewerRotation={viewerRotation}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onRotate={handleRotate}
          onResetView={handleResetView}
          onDescriptionClick={() => setShowDescriptionModal(true)}
        />
      )}
    </div>
  );
};

export default GroupDetailPage;