import React, { useEffect, useState, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, Info, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { getImageUrl } from '../services/api';
import './ImageViewer.css';

const ImageViewer = ({ 
  photos, 
  currentIndex, 
  onClose, 
  onIndexChange, 
  scale, 
  rotation, 
  onScaleChange, 
  onRotationChange,
  group,
  viewerScale,
  viewerRotation,
  onZoomIn,
  onZoomOut,
  onRotate,
  onResetView,
  onDescriptionClick
}) => {
  const [internalScale, setInternalScale] = useState(scale || 1);
  const [internalRotation, setInternalRotation] = useState(rotation || 0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef(null);
  const containerRef = useRef(null);
  const onZoomInRef = useRef(onZoomIn);
  const onZoomOutRef = useRef(onZoomOut);
  const onRotateRef = useRef(onRotate);
  const navigate = useNavigate();

  const currentPhoto = photos[currentIndex];

  // 使用外部传入的控制函数
  const zoomIn = onZoomIn;
  const zoomOut = onZoomOut;
  const rotate = onRotate;
  const resetView = onResetView;

  // 更新 ref 的值
  useEffect(() => {
    onZoomInRef.current = onZoomIn;
  }, [onZoomIn]);

  useEffect(() => {
    onZoomOutRef.current = onZoomOut;
  }, [onZoomOut]);

  useEffect(() => {
    onRotateRef.current = onRotate;
  }, [onRotate]);

  // 同步外部传入的缩放和旋转状态
  useEffect(() => {
    if (scale !== undefined) {
      setInternalScale(scale);
    }
  }, [scale]);

  useEffect(() => {
    if (rotation !== undefined) {
      setInternalRotation(rotation);
    }
  }, [rotation]);

  useEffect(() => {
    // 阻止背景滚动
    document.body.style.overflow = 'hidden';
    
    // 动画进入
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }
      );
    }

    // 添加 wheel 事件监听器，设置 passive: false 以允许 preventDefault
    const handleWheelEvent = (event) => {
      event.preventDefault();
      if (event.deltaY > 0) {
        // 向下滚动，缩小
        onZoomOutRef.current();
      } else {
        // 向上滚动，放大
        onZoomInRef.current();
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheelEvent, { passive: false });
    }

    return () => {
      if (container) {
        container.removeEventListener('wheel', handleWheelEvent);
      }
      document.body.style.overflow = 'auto';
    };
  }, []);

  // 注释掉切换图片时的重置，保持用户的缩放和旋转状态
  // useEffect(() => {
  //   // 重置视图状态当切换图片时
  //   resetView();
  // }, [currentIndex]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          handleClose();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          previousPhoto();
          break;
        case 'ArrowRight':
          event.preventDefault();
          nextPhoto();
          break;
        case '+':
        case '=':
          event.preventDefault();
          zoomIn();
          break;
        case '-':
          event.preventDefault();
          zoomOut();
          break;
        case '0':
          event.preventDefault();
          resetView();
          break;
        case 'r':
        case 'R':
          event.preventDefault();
          onRotateRef.current();
          break;
        case 'h':
        case 'H':
          event.preventDefault();
          navigate('/');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, photos.length]);

  const handleClose = () => {
    gsap.to(containerRef.current, {
      opacity: 0,
      scale: 0.8,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: onClose
    });
  };

  const previousPhoto = () => {
    if (photos.length > 1) {
      const newIndex = currentIndex === 0 ? photos.length - 1 : currentIndex - 1;
      onIndexChange(newIndex);
    }
  };

  const nextPhoto = () => {
    if (photos.length > 1) {
      const newIndex = currentIndex === photos.length - 1 ? 0 : currentIndex + 1;
      onIndexChange(newIndex);
    }
  };

  const handleMouseDown = (event) => {
    if (internalScale > 1) {
      setIsDragging(true);
      setDragStart({
        x: event.clientX - position.x,
        y: event.clientY - position.y
      });
      event.preventDefault();
    }
  };

  const handleMouseMove = (event) => {
    if (isDragging && internalScale > 1) {
      setPosition({
        x: event.clientX - dragStart.x,
        y: event.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (event) => {
    event.preventDefault();
    const delta = event.deltaY > 0 ? 0.9 : 1.1;
    setScale(prev => Math.max(0.1, Math.min(4, prev * delta)));
  };

  if (!currentPhoto) return null;

  return (
    <div 
      ref={containerRef}
      className="image-viewer-overlay"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="image-viewer-container">

        {/* 主图像区域 */}
        <div 
          className="image-container"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {photos.length > 1 && (
            <button 
              onClick={previousPhoto}
              className="nav-arrow nav-arrow-left"
              title="上一张 (←)"
            >
              <ChevronLeft size={36} />
            </button>
          )}

          <img
            ref={imageRef}
            src={getImageUrl(currentPhoto.large_path)}
            alt={currentPhoto.title || `照片 ${currentIndex + 1}`}
            className="main-image"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${internalScale}) rotate(${internalRotation}deg)`,
              cursor: internalScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
            }}
            draggable={false}
            onLoad={() => {
              // 图片加载完成后的处理
              // 注释掉重置，保持用户的缩放和旋转状态
              // resetView();
            }}
          />

          {photos.length > 1 && (
            <button 
              onClick={nextPhoto}
              className="nav-arrow nav-arrow-right"
              title="下一张 (→)"
            >
              <ChevronRight size={36} />
            </button>
          )}
        </div>

        {/* 底部信息和控制 */}
        <div className="viewer-footer">
          {/* 相册信息 */}
          <div className="viewer-group-info">
            <div className="viewer-group-title-container">
              <h1 className="viewer-group-title">{group?.name}</h1>
              {group?.description && (
                <button 
                  className="viewer-description-info-btn"
                  onClick={onDescriptionClick}
                  title="查看相册描述"
                >
                  <Info size={14} />
                </button>
              )}
              <div className="viewer-group-stats">
                <span className="viewer-photo-count">{group?.photos?.length || 0} 张照片</span>
                {group?.created_at && (
                  <span className="viewer-created-date">
                    创建于 {new Date(group.created_at).toLocaleDateString('zh-CN')}
                  </span>
                )}
                <span className="viewer-photo-position">
                  {currentIndex + 1}/{group?.photos?.length || 0}
                </span>
              </div>
            </div>
          </div>

          {/* 控制按钮 */}
          <div className="viewer-controls-footer">
            <button onClick={onZoomOut} className="viewer-control-button" title="缩小 (-)">
              <ZoomOut size={14} />
            </button>
            <span className="viewer-zoom-level">{Math.round(viewerScale * 100)}%</span>
            <button onClick={onZoomIn} className="viewer-control-button" title="放大 (+)">
              <ZoomIn size={14} />
            </button>
            <button onClick={onRotate} className="viewer-control-button" title="旋转 (R)">
              <RotateCw size={14} />
            </button>
            <button onClick={onResetView} className="viewer-control-button" title="还原 (0)">
              还原
            </button>
            <button onClick={onClose} className="viewer-control-button" title="列表 (Esc)">
              列表
            </button>
            <button onClick={() => navigate('/')} className="viewer-control-button" title="返回首页 (H)">
              <Home size={14} />
            </button>
          </div>

          {/* 快捷键提示 */}
          <div className="viewer-keyboard-shortcuts">
            <div className="viewer-shortcut-group">
              <span className="viewer-shortcut-key">←/→</span>
              <span>切换</span>
            </div>
            <div className="viewer-shortcut-group">
              <span className="viewer-shortcut-key">+/-</span>
              <span>缩放</span>
            </div>
            <div className="viewer-shortcut-group">
              <span className="viewer-shortcut-key">R</span>
              <span>旋转</span>
            </div>
            <div className="viewer-shortcut-group">
              <span className="viewer-shortcut-key">0</span>
              <span>还原</span>
            </div>
            <div className="viewer-shortcut-group">
              <span className="viewer-shortcut-key">Esc</span>
              <span>列表</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageViewer;