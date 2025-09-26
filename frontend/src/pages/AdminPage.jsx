import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Upload, Trash2, Eye, FolderPlus, X, Edit3, ChevronLeft, ChevronRight, MoreHorizontal, Home } from 'lucide-react';
import { groupsAPI, uploadAPI, isValidImageFile, formatFileSize, handleApiError, getImageUrl } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ResultToast from '../components/ResultToast';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import './AdminPage.css';

// 可拖拽的相册卡片组件
const SortableAlbumCard = ({ group, index, isSelected, onSelectGroup, setShowAll, scrollRef, groups }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: group.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`album-card-expanded ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
      {...attributes}
      {...listeners}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelectGroup(group);
        setShowAll(false);
      }}
    >
      {/* 相册序号 */}
      <div className="album-number">
        {index + 1}
      </div>
      
      <div 
        className="album-thumbnail-expanded"
        onClick={(e) => {
          e.stopPropagation();
          onSelectGroup(group);
          setShowAll(false);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onSelectGroup(group);
          setShowAll(false);
        }}
        style={{ cursor: 'pointer' }}
      >
        {group.cover_thumb ? (
          <img 
            src={getImageUrl(group.cover_thumb)} 
            alt={group.name}
            className="thumbnail-img"
          />
        ) : (
          <div className="no-thumbnail">
            <FolderPlus size={24} />
          </div>
        )}
      </div>
      
      <div 
        className="album-info-expanded"
        onClick={(e) => {
          e.stopPropagation();
          onSelectGroup(group);
          setShowAll(false);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onSelectGroup(group);
          setShowAll(false);
        }}
        style={{ cursor: 'pointer' }}
      >
        <h4 className="album-name" title={group.name}>{group.name}</h4>
        <p className="album-count">{group.photo_count || 0} 张照片</p>
        {group.description && (
          <p className="album-desc" title={group.description}>
            {group.description}
          </p>
        )}
      </div>
      
    </div>
  );
};

// 水平相册列表组件 - 参考首页样式
const AlbumHorizontalList = ({ 
  groups, 
  selectedGroup, 
  onSelectGroup, 
  onCreateGroup, 
  onEditGroup, 
  onDeleteGroup,
  onAlbumDragEnd
}) => {
  const [showAll, setShowAll] = useState(false);
  const scrollRef = useRef(null);
  const containerRef = useRef(null);
  const [showExpandButton, setShowExpandButton] = useState(false);
  const [selectedGroupIndex, setSelectedGroupIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const longPressIntervalRef = useRef(null);


  // ESC键关闭弹窗
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && showAll) {
        setShowAll(false);
      }
    };

    if (showAll) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showAll]);
  
  // 检查是否需要显示展开按钮
  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && scrollRef.current) {
        const container = containerRef.current;
        const scrollElement = scrollRef.current;
        setShowExpandButton(scrollElement.scrollWidth > container.clientWidth);
      }
    };
    
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [groups]);
  
  // 更新选中索引
  useEffect(() => {
    if (selectedGroup && groups.length > 0) {
      const index = groups.findIndex(g => g.id === selectedGroup.id);
      if (index !== -1) {
        setSelectedGroupIndex(index);
      }
    }
  }, [selectedGroup, groups]);

  // 当选中的相册改变时，滚动到对应位置
  useEffect(() => {
    if (scrollRef.current && groups.length > 0) {
      // 计算目标位置，让选中的相册居中显示
      const itemWidth = 88; // 80px + 8px gap
      const containerWidth = scrollRef.current.parentElement.offsetWidth;
      const targetScroll = selectedGroupIndex * itemWidth - (containerWidth / 2) + (itemWidth / 2);
      
      // 使用快速滚动动画
      scrollRef.current.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: 'smooth'
      });
    }
  }, [selectedGroupIndex, groups]);

  // 切换到上一个相册（循环）
  const handlePrevious = () => {
    if (groups.length === 0 || isTransitioning) return;
    
    setIsTransitioning(true);
    const newIndex = selectedGroupIndex <= 0 ? groups.length - 1 : selectedGroupIndex - 1;
    setSelectedGroupIndex(newIndex);
    onSelectGroup(groups[newIndex]);
    
    // 重置过渡状态
      setTimeout(() => {
      setIsTransitioning(false);
    }, 150);
  };

  // 切换到下一个相册（循环）
  const handleNext = () => {
    if (groups.length === 0 || isTransitioning) return;
    
    setIsTransitioning(true);
    const newIndex = selectedGroupIndex >= groups.length - 1 ? 0 : selectedGroupIndex + 1;
    setSelectedGroupIndex(newIndex);
    onSelectGroup(groups[newIndex]);
    
    // 重置过渡状态
    setTimeout(() => {
      setIsTransitioning(false);
    }, 150);
  };

  // 选中相册
  const handleSelectGroup = (index) => {
    setSelectedGroupIndex(index);
    onSelectGroup(groups[index]);
  };

  // 长按开始持续向上滚动（切换到上一个相册）
  const handleLongPressScrollUp = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    
    // 清除之前的定时器
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
    }
    
    // 设置定时器，每300ms切换一次相册
    longPressIntervalRef.current = setInterval(() => {
      setSelectedGroupIndex(prevIndex => {
        const newIndex = prevIndex <= 0 ? groups.length - 1 : prevIndex - 1;
        onSelectGroup(groups[newIndex]);
        return newIndex;
      });
    }, 300);
  };

  // 长按开始持续向下滚动（切换到下一个相册）
  const handleLongPressScrollDown = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    
    // 清除之前的定时器
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
    }
    
    // 设置定时器，每300ms切换一次相册
    longPressIntervalRef.current = setInterval(() => {
      setSelectedGroupIndex(prevIndex => {
        const newIndex = prevIndex >= groups.length - 1 ? 0 : prevIndex + 1;
        onSelectGroup(groups[newIndex]);
        return newIndex;
      });
    }, 300);
  };

  // 长按结束，停止快速切换
  const handleLongPressEnd = () => {
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
      longPressIntervalRef.current = null;
    }
  };

  // 滚轮事件处理 - 参考首页样式
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      // 阻止默认滚动行为
      e.preventDefault();
      
      // 添加节流，避免过于频繁的切换
      if (isTransitioning) return;
      
      // 根据滚轮方向切换相册，增加灵敏度
      if (e.deltaY > 5) {
        // 向下滚动，选择下一个相册
        if (groups.length === 0) return;
        setIsTransitioning(true);
        const newIndex = selectedGroupIndex >= groups.length - 1 ? 0 : selectedGroupIndex + 1;
        setSelectedGroupIndex(newIndex);
        onSelectGroup(groups[newIndex]);
    setTimeout(() => {
          setIsTransitioning(false);
        }, 150);
      } else if (e.deltaY < -5) {
        // 向上滚动，选择上一个相册
        if (groups.length === 0) return;
        setIsTransitioning(true);
        const newIndex = selectedGroupIndex <= 0 ? groups.length - 1 : selectedGroupIndex - 1;
        setSelectedGroupIndex(newIndex);
        onSelectGroup(groups[newIndex]);
        setTimeout(() => {
          setIsTransitioning(false);
        }, 150);
      }
    };

    // 添加非被动事件监听器
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [isTransitioning, selectedGroupIndex, groups, onSelectGroup]);
  
  if (groups.length === 0) {
    return (
      <div className="album-list-empty">
        <div className="empty-content">
          <FolderPlus size={32} className="empty-icon" />
          <h3>还没有相册</h3>
          <p>创建您的第一个相册开始管理照片</p>
          <button onClick={onCreateGroup} className="create-album-button glow-hover">
            <Plus size={16} />
            创建相册
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="album-horizontal-list compact">
      
      {showAll ? (
        // 展开状态：网格布局 - 支持拖拽排序
        <div 
          className="album-expanded-overlay"
          onClick={(e) => {
            // 点击空白处关闭弹窗
            if (e.target === e.currentTarget) {
              setShowAll(false);
            }
          }}
        >
          <div className="album-expanded-view">
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={onAlbumDragEnd}
            >
              <SortableContext
                items={groups.map(group => group.id)}
                strategy={rectSortingStrategy}
              >
            <div className="all-albums-grid">
              {groups.map((group, index) => (
                    <SortableAlbumCard
                  key={group.id}
                      group={group}
                      index={index}
                      isSelected={selectedGroup?.id === group.id}
                      onSelectGroup={onSelectGroup}
                      setShowAll={setShowAll}
                      scrollRef={scrollRef}
                      groups={groups}
                    />
                  ))}
              
              </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      ) : (
        // 紧凑状态：水平滚动 - 参考首页样式
        <div className="album-navigation-container">
          {groups.length > 1 && (
            <button 
              onClick={handlePrevious} 
              onMouseDown={() => handleLongPressScrollUp()}
              onMouseUp={handleLongPressEnd}
              onMouseLeave={handleLongPressEnd}
              onTouchStart={() => handleLongPressScrollUp()}
              onTouchEnd={handleLongPressEnd}
              className="nav-btn nav-btn-small"
              title="上一个相册（长按持续切换）"
            >
              <ChevronLeft size={16} />
            </button>
          )}
          
          <div 
            className="album-list-container-small"
            ref={containerRef}
          >
            <div 
              className="album-list-small" 
              ref={scrollRef}
            >
              {groups.map((group, index) => {
                const isSelected = index === selectedGroupIndex;
                
                return (
                <div
                  key={group.id}
                    className={`album-item-small ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectGroup(index)}
                >
                    <div className="album-thumbnail-small">
                      {group.cover_thumb || (group.photos && group.photos.length > 0) ? (
                      <img 
                          src={getImageUrl(group.cover_thumb || group.photos[0]?.thumb_path)} 
                        alt={group.name}
                          className="thumbnail-img-small"
                          onError={(e) => {
                            console.log('缩略图加载失败:', e.target.src);
                            e.target.style.backgroundColor = '#333';
                            e.target.style.objectFit = 'cover';
                          }}
                      />
                    ) : (
                        <div className="no-thumbnail-small">
                          📷
                      </div>
                    )}
                  </div>
                    <div className="album-info-small">
                      <h4 className="album-name-small">{group.name}</h4>
                      <p className="album-count-small">{group.photo_count || 0}</p>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
          
          {groups.length > 1 && (
            <button 
              onClick={handleNext} 
              onMouseDown={() => handleLongPressScrollDown()}
              onMouseUp={handleLongPressEnd}
              onMouseLeave={handleLongPressEnd}
              onTouchStart={() => handleLongPressScrollDown()}
              onTouchEnd={handleLongPressEnd}
              className="nav-btn nav-btn-small"
              title="下一个相册（长按持续切换）"
            >
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      )}
        
        {/* 展开控制按钮 - 放在相册列表边框内 */}
      {groups.length > 0 && (
          <div className="expand-controls-inline">
          <button 
            onClick={() => {
              const newShowAll = !showAll;
              setShowAll(newShowAll);
              
              if (!newShowAll && selectedGroup) {
                // 收起后稍微延迟，然后居中当前选中的相册
                setTimeout(() => {
                  if (scrollRef.current) {
                    const selectedIndex = groups.findIndex(g => g.id === selectedGroup.id);
                    if (selectedIndex !== -1) {
                      const albumCard = scrollRef.current.children[selectedIndex];
                      if (albumCard) {
                        albumCard.scrollIntoView({ 
                          behavior: 'smooth', 
                          inline: 'center',
                          block: 'nearest'
                        });
                      }
                    }
                  }
                }, 350); // 增加延迟时间，确保布局切换完成
              }
            }}
              className={`expand-btn-inline glow-hover ${showAll ? 'expanded' : ''}`}
          >
            <MoreHorizontal size={14} className={showAll ? 'rotate' : ''} />
            {showAll ? '收起' : `展开全部 (${groups.length})`}
          </button>
        </div>
      )}
    </div>
  );
};

// 普通照片组件（无拖拽功能）
const PhotoItem = ({ 
  photo, 
  index, 
  isSelected, 
  onSelect,
  selectionMode 
}) => {
  const handleClick = (e) => {
    if (selectionMode) {
      e.preventDefault();
      e.stopPropagation();
      onSelect(photo.id, e.shiftKey);
    }
  };

  return (
    <div
      className={`photo-grid-item ${isSelected ? 'selected' : ''}`}
      onClick={handleClick}
    >
      <img
        src={getImageUrl(photo.thumb_path)}
        alt={photo.title || `照片 ${index + 1}`}
        className="grid-photo"
        loading="lazy"
        draggable={false}
      />
      <div className="photo-overlay">
        <div className="photo-number">{index + 1}</div>
        {photo.title && (
          <div className="photo-title">{photo.title}</div>
        )}
        {selectionMode && (
          <div className="photo-selection-overlay">
            <div className="selection-checkbox">
              {isSelected && <div className="checkmark">✓</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// 可拖拽的照片组件
const SortablePhotoItem = ({ 
  photo, 
  index, 
  isDragging, 
  isSelected, 
  onSelect,
  selectionMode 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSorting,
  } = useSortable({ id: photo.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSorting ? 0.5 : 1,
  };

  const handleClick = (e) => {
    if (selectionMode) {
      e.preventDefault();
      e.stopPropagation();
      onSelect(photo.id, e.shiftKey);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`photo-grid-item sortable ${isSorting ? 'dragging' : ''} ${isSelected ? 'selected' : ''}`}
      {...attributes}
      {...listeners}
      onClick={handleClick}
    >
      <img
        src={getImageUrl(photo.thumb_path)}
        alt={photo.title || `照片 ${index + 1}`}
        className="grid-photo"
        loading="lazy"
        draggable={false}
      />
      <div className="photo-overlay">
        <div className="photo-number">{index + 1}</div>
        {photo.title && (
          <div className="photo-title">{photo.title}</div>
        )}
        {selectionMode && (
          <div className="photo-selection-overlay">
            <div className="selection-checkbox">
              {isSelected && <div className="checkmark">✓</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AdminPage = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showDeletePhotosConfirm, setShowDeletePhotosConfirm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const [groupPhotos, setGroupPhotos] = useState([]); // 添加照片列表状态
  const [authChecking, setAuthChecking] = useState(true); // 添加身份验证检查状态
  const [selectedPhotos, setSelectedPhotos] = useState([]); // 选中的照片ID列表
  const [selectionMode, setSelectionMode] = useState(false); // 选择模式
  const [lastSelectedIndex, setLastSelectedIndex] = useState(-1); // 上次选中的索引
  const fileInputRef = useRef(null);

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // 验证身份认证 - 检查是否有有效的认证令牌
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('admin_token');
      if (!token) {
        console.log('❌ 没有找到认证令牌，重定向到首页');
        console.log('🔍 navigate函数:', navigate);
        console.log('🔍 当前路径:', window.location.pathname);
        
        // 直接使用window.location.href强制跳转
        console.log('🔄 使用window.location.href强制跳转到首页');
        window.location.href = '/';
        return;
      }

      // 验证token有效性
      fetch('/api/auth/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      })
      .then(response => response.json())
      .then(result => {
        if (result.success) {
          console.log('✅ 认证验证成功，进入管理页面');
          setAuthChecking(false);
    fetchGroups();
        } else {
          console.log('❌ 认证令牌无效，重定向到首页');
          localStorage.removeItem('admin_token');
          navigate('/');
        }
      })
      .catch(error => {
        console.error('认证检查失败:', error);
        localStorage.removeItem('admin_token');
        navigate('/');
      });
    };

    checkAuth();
  }, [navigate]);

  // 监控浏览器关闭、离开管理页面等行为，触发token失效
  useEffect(() => {
    const invalidateToken = () => {
      console.log('🔒 触发token失效，清除认证令牌');
      localStorage.removeItem('admin_token');
    };

    // 监听浏览器关闭/刷新事件
    const handleBeforeUnload = (event) => {
      invalidateToken();
    };

    // 监听页面隐藏事件（切换标签页、最小化等）
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('📱 页面隐藏，触发token失效');
        invalidateToken();
      }
    };

    // 监听页面卸载事件
    const handleUnload = () => {
      invalidateToken();
    };

    // 监听路由变化（离开管理页面）
    const handleRouteChange = () => {
      console.log('🔄 路由变化，触发token失效');
      invalidateToken();
    };

    // 添加事件监听器
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('unload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // 监听路由变化
    const unlisten = navigate(handleRouteChange);

    // 清理函数
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('unload', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (unlisten) unlisten();
    };
  }, [navigate]);

  const fetchGroups = async () => {
    try {
      const response = await groupsAPI.getAll();
      const groupsData = response.data.data || [];
      
      // 按照 sort_order 排序，如果 sort_order 相同则按照创建时间倒序排列
      const sortedGroups = groupsData.sort((a, b) => {
        // 首先按照 sort_order 排序（升序）
        if (a.sort_order !== b.sort_order) {
          return (a.sort_order || 0) - (b.sort_order || 0);
        }
        // 如果 sort_order 相同，按照创建时间倒序排列
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });
      
      setGroups(sortedGroups);
      
      // 如果没有选中组且有组存在，选择第一个（最新的）
      if (!selectedGroup && sortedGroups.length > 0) {
        const firstGroup = sortedGroups[0];
        setSelectedGroup(firstGroup);
        // 同时加载该相册的照片
        await fetchGroupPhotos(firstGroup.id);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  // 处理从详情页返回时的相册选择
  useEffect(() => {
    const savedGroupId = sessionStorage.getItem('selectedGroupId');
    if (savedGroupId && groups.length > 0) {
      const groupIndex = groups.findIndex(group => group.id.toString() === savedGroupId);
      if (groupIndex !== -1) {
        console.log('🔄 从详情页返回，恢复选中的相册:', groupIndex, groups[groupIndex]);
        setSelectedGroup(groups[groupIndex]);
        fetchGroupPhotos(groups[groupIndex].id);
        // 清除已使用的状态
        sessionStorage.removeItem('selectedGroupId');
      }
    }
  }, [groups]);

  // 获取相册照片列表
  const fetchGroupPhotos = async (groupId) => {
    try {
      const response = await groupsAPI.getPhotos(groupId);
      setGroupPhotos(response.data.data || []);
    } catch (error) {
      console.error('Error fetching group photos:', error);
      setGroupPhotos([]);
    }
  };

  // 处理拖拽结束
  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = groupPhotos.findIndex(photo => photo.id === active.id);
      const newIndex = groupPhotos.findIndex(photo => photo.id === over.id);
      
      const newPhotos = arrayMove(groupPhotos, oldIndex, newIndex);
      setGroupPhotos(newPhotos);

      // 保存新的排序到后端
      try {
        const photoOrders = newPhotos.map((photo, index) => ({
          photoId: photo.id,
          sortOrder: index
        }));
        
        await groupsAPI.updatePhotoOrder(selectedGroup.id, photoOrders);
        
        // 更新相册列表以刷新缩略图
        await fetchGroups();
        
        setUploadResults({
          success: true,
          message: '照片排序更新成功'
        });
      } catch (error) {
        console.error('Error updating photo order:', error);
        setUploadResults({
          success: false,
          message: '排序保存失败，请重试'
        });
        // 失败时恢复原排序
        setGroupPhotos(groupPhotos);
      }
    }
  };

  // 处理相册拖拽排序
  const handleAlbumDragEnd = async (event) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = groups.findIndex(group => group.id === active.id);
      const newIndex = groups.findIndex(group => group.id === over.id);
      
      const newGroups = arrayMove(groups, oldIndex, newIndex);
      setGroups(newGroups);

      try {
        // 准备排序数据
        const groupOrders = newGroups.map((group, index) => ({
          groupId: parseInt(group.id),
          sortOrder: index
        }));


        // 保存到数据库
        await groupsAPI.updateOrder(groupOrders);

        // 显示排序成功提示
        setUploadResults({
          success: true,
          message: '相册排序更新成功'
        });
      } catch (error) {
        console.error('保存相册排序失败:', error);
        setUploadResults({
          success: false,
          message: '相册排序保存失败'
        });
      }
    }
  };

  const handleCreateGroup = async (groupData) => {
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
      const response = await groupsAPI.create(groupData);
      if (response.data.success) {
        // 重新获取相册列表以确保正确的排序
        await fetchGroups();
        // 选择新创建的相册
        const newGroup = response.data.data;
        setSelectedGroup(newGroup);
        // 清空当前显示的照片列表，因为新相册是空的
        setGroupPhotos([]);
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
    }
  };

  const handleEditGroup = async (groupData) => {
    // 检查相册名称是否已存在（排除当前编辑的相册）
    const existingGroup = groups.find(group => 
      group.id !== editingGroup.id && 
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
      const response = await groupsAPI.update(editingGroup.id, groupData);
      if (response.data.success) {
        // 立即更新本地状态
        const updatedGroup = response.data.data;
        setGroups(prevGroups => 
          prevGroups.map(group => 
            group.id === editingGroup.id ? updatedGroup : group
          )
        );
        
        // 更新选中的相册（如果正在编辑当前选中的相册）
        if (selectedGroup?.id === editingGroup.id) {
          setSelectedGroup(updatedGroup);
        }
        
        setShowEditGroup(false);
        setEditingGroup(null);
        setUploadResults({
          success: true,
          message: `相册 "${groupData.name}" 更新成功！`
        });
      }
    } catch (error) {
      console.error('Error updating group:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    }
  };

  const handleShowEditGroup = (group) => {
    setEditingGroup(group);
    setShowEditGroup(true);
  };

  const handleFileSelect = (files) => {
    if (!selectedGroup) {
      setUploadResults({
        success: false,
        message: '请先选择或创建一个相册'
      });
      return;
    }

    // 取消文件数量限制，允许上传任意数量的文件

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
        
        // 刷新组列表和当前相册的照片
        await fetchGroups();
        if (selectedGroup) {
          await fetchGroupPhotos(selectedGroup.id);
        }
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

  const handleDeleteGroup = (group) => {
    setDeleteTarget(group);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteGroup = async () => {
    if (!deleteTarget) return;

    try {
      await groupsAPI.deleteGroup(deleteTarget.id);
      await fetchGroups();
      
      if (selectedGroup?.id === deleteTarget.id) {
        // 如果删除的是当前选中的相册，清空照片列表并选择新相册
        setGroupPhotos([]);
        setSelectedGroup(groups.length > 1 ? groups.find(g => g.id !== deleteTarget.id) : null);
        // 如果选择了新相册，需要加载其照片
        if (groups.length > 1) {
          const newGroup = groups.find(g => g.id !== deleteTarget.id);
          if (newGroup) {
            fetchGroupPhotos(newGroup.id);
          }
        }
      }
      
      setUploadResults({
        success: true,
        message: `相册 "${deleteTarget.name}" 已删除`
      });
    } catch (error) {
      console.error('Error deleting group:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    } finally {
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  // 处理照片选择
  const handlePhotoSelect = (photoId, isShiftKey) => {
    if (!selectionMode) return;

    const photoIndex = groupPhotos.findIndex(photo => photo.id === photoId);
    
    if (isShiftKey && lastSelectedIndex !== -1) {
      // Shift多选：选择从上次选中到当前点击之间的所有照片
      const startIndex = Math.min(lastSelectedIndex, photoIndex);
      const endIndex = Math.max(lastSelectedIndex, photoIndex);
      const rangePhotos = groupPhotos.slice(startIndex, endIndex + 1);
      const rangeIds = rangePhotos.map(photo => photo.id);
      
      setSelectedPhotos(prev => {
        const newSelection = [...new Set([...prev, ...rangeIds])];
        return newSelection;
      });
    } else {
      // 单选或切换选择状态
      setSelectedPhotos(prev => {
        if (prev.includes(photoId)) {
          return prev.filter(id => id !== photoId);
        } else {
          return [...prev, photoId];
        }
      });
    }
    
    setLastSelectedIndex(photoIndex);
  };


  // 批量删除照片
  const handleBatchDeletePhotos = () => {
    if (selectedPhotos.length === 0) return;
    setShowDeletePhotosConfirm(true);
  };

  const confirmDeletePhotos = async () => {
    if (selectedPhotos.length === 0) return;

    try {
      await groupsAPI.deletePhotos(selectedGroup.id, selectedPhotos);
      
      // 更新本地状态
      setGroupPhotos(prev => prev.filter(photo => !selectedPhotos.includes(photo.id)));
      setSelectedPhotos([]);
      setSelectionMode(false);
      
      // 更新相册列表
      await fetchGroups();
      
      setUploadResults({
        success: true,
        message: `成功删除 ${selectedPhotos.length} 张照片`
      });
    } catch (error) {
      console.error('Error batch deleting photos:', error);
      setUploadResults({
        success: false,
        message: handleApiError(error)
      });
    } finally {
      setShowDeletePhotosConfirm(false);
    }
  };

  // 切换选择模式
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    if (selectionMode) {
      setSelectedPhotos([]);
      setLastSelectedIndex(-1);
    }
  };

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedPhotos.length === groupPhotos.length) {
      setSelectedPhotos([]);
    } else {
      setSelectedPhotos(groupPhotos.map(photo => photo.id));
    }
  };

  // 如果正在进行身份验证检查，显示加载状态
  if (authChecking) {
    return <LoadingSpinner message="验证身份中..." />;
  }

  return (
    <div className="admin-page">
      <div className="admin-content">
        {/* 顶部返回首页和新增相册区域 */}
        <div className="admin-top-header">
          <div className="admin-header-content">
            <Link 
              to="/" 
              className="admin-header-item" 
              title="返回首页"
              onClick={() => {
                console.log('🔒 返回首页，清除认证令牌');
                localStorage.removeItem('admin_token');
              }}
            >
            <Home size={16} />
            <span>首页</span>
          </Link>
            <button 
              className="admin-header-item" 
              title="创建新相册"
              onClick={() => setShowCreateGroup(true)}
            >
              <Plus size={16} />
              <span>新增</span>
            </button>
          </div>
        </div>
        
        {/* 顶部相册选择区域 - 只在有相册时显示 */}
        {groups.length > 0 && (
        <div className="album-selection-area">
          <AlbumHorizontalList 
            groups={groups}
            selectedGroup={selectedGroup}
            onSelectGroup={(group) => {
              setSelectedGroup(group);
              fetchGroupPhotos(group.id);
            }}
            onCreateGroup={() => setShowCreateGroup(true)}
            onEditGroup={handleShowEditGroup}
            onDeleteGroup={handleDeleteGroup}
              onAlbumDragEnd={handleAlbumDragEnd}
          />
        </div>
        )}

        {/* 主要内容区域 */}
        <div className="main-content-area">
          {selectedGroup ? (
            <div className="album-management">
              {/* 照片预览区域 */}
              <div className="photos-preview-section">
                <div className="preview-header">
                  <div className="preview-title-section">
                    <div className="preview-actions">
                    {selectionMode ? (
                      <div className="selection-actions">
                        <button
                          onClick={toggleSelectAll}
                          className="selection-btn"
                          title={selectedPhotos.length === groupPhotos.length ? '取消全选' : '全选'}
                        >
                          {selectedPhotos.length === groupPhotos.length ? '取消全选' : '全选'}
                        </button>
                        <button
                          onClick={handleBatchDeletePhotos}
                          className="delete-selected-btn glow-hover"
                          disabled={selectedPhotos.length === 0}
                          title={`删除选中的 ${selectedPhotos.length} 张照片`}
                        >
                          <Trash2 size={16} />
                          删除选中 ({selectedPhotos.length})
                        </button>
                        <button
                          onClick={toggleSelectionMode}
                          className="cancel-selection-btn"
                          title="退出选择模式"
                        >
                          <X size={16} />
                          退出选择
                        </button>
                      </div>
                    ) : (
                      <div className="normal-actions">
                        <button
                          onClick={toggleSelectionMode}
                          className="selection-mode-btn glow-hover"
                          title="进入选择模式（支持Shift多选）"
                        >
                          <MoreHorizontal size={16} />
                          选择照片
                        </button>
                    <button
                      onClick={() => !uploading && fileInputRef.current?.click()}
                      className="add-photos-button glow-hover"
                      disabled={uploading}
                    >
                      {uploading ? (
                        <>
                          <div className="upload-spinner"></div>
                          上传中... {uploadProgress}%
                        </>
                      ) : (
                        <>
                          <Plus size={16} />
                          添加照片
                        </>
                      )}
                    </button>
                      </div>
                    )}
                    </div>
                  </div>
                  <div className="preview-title-section">
                    <div className="title-with-actions">
                      {/* 相册操作按钮 - 紧挨着照片管理文字 */}
                      <div className="album-actions-inline">
                      <Link
                        to={`/group/${selectedGroup.id}`}
                        className="add-photos-button glow-hover view-btn"
                        title="查看相册"
                      >
                        <Eye size={14} />
                        <span>查看</span>
                      </Link>
                      <button
                        onClick={() => handleShowEditGroup(selectedGroup)}
                        className="add-photos-button glow-hover edit-btn"
                        title="编辑相册"
                      >
                        <Edit3 size={14} />
                        <span>编辑</span>
                      </button>
                      <button
                        onClick={() => handleDeleteGroup(selectedGroup)}
                        className="add-photos-button glow-hover delete-btn"
                        title="删除相册"
                      >
                        <Trash2 size={14} />
                        <span>删除相册</span>
                      </button>
                      </div>
                    </div>
                  </div>
                </div>
                
                {groupPhotos.length > 0 ? (
                  selectionMode ? (
                    // 选择模式：使用普通组件，无拖拽功能
                    <div className="photos-grid">
                      {groupPhotos.map((photo, index) => (
                        <PhotoItem
                          key={photo.id}
                          photo={photo}
                          index={index}
                          isSelected={selectedPhotos.includes(photo.id)}
                          onSelect={handlePhotoSelect}
                          selectionMode={selectionMode}
                        />
                      ))}
                    </div>
                  ) : (
                    // 非选择模式：使用拖拽功能
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={groupPhotos.map(photo => photo.id)}
                      strategy={rectSortingStrategy}
                    >
                      <div className="photos-grid">
                        {groupPhotos.map((photo, index) => (
                          <SortablePhotoItem
                            key={photo.id}
                            photo={photo}
                            index={index}
                              isSelected={selectedPhotos.includes(photo.id)}
                              onSelect={handlePhotoSelect}
                              selectionMode={selectionMode}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                  )
                ) : (
                  <div className="no-photos">
                    <Upload size={48} className="no-photos-icon" />
                    <p>暂无照片，点击上方按钮添加照片</p>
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
            <div className="no-album-selected">
              <FolderPlus size={64} className="no-album-icon" />
              <h3>请选择或创建一个相册</h3>
              <p>在上方选择现有相册，或创建一个新相册开始管理照片</p>
              <button
                onClick={() => setShowCreateGroup(true)}
                className="create-album-cta glow-hover"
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

      {/* 编辑相册弹窗 */}
      {showEditGroup && editingGroup && (
        <EditGroupModal
          group={editingGroup}
          onClose={() => {
            setShowEditGroup(false);
            setEditingGroup(null);
          }}
          onSubmit={handleEditGroup}
        />
      )}

      {/* 删除确认弹窗 */}
      {showDeleteConfirm && deleteTarget && (
        <DeleteConfirmModal
          groupName={deleteTarget.name}
          onConfirm={confirmDeleteGroup}
          onCancel={() => {
            setShowDeleteConfirm(false);
            setDeleteTarget(null);
          }}
        />
      )}

      {/* 删除照片确认弹窗 */}
      {showDeletePhotosConfirm && (
        <DeletePhotosConfirmModal
          photoCount={selectedPhotos.length}
          onConfirm={confirmDeletePhotos}
          onCancel={() => setShowDeletePhotosConfirm(false)}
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.name.trim()) {
      await onSubmit(formData);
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
            />
          </div>
          
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="button-secondary">
              取消
            </button>
            <button 
              type="submit" 
              className="button-primary glow-hover" 
              disabled={!formData.name.trim()}
            >
              创建相册
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 编辑相册弹窗组件
const EditGroupModal = ({ group, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: group.name || '',
    description: group.description || ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.name.trim()) {
      await onSubmit(formData);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <h3>编辑相册</h3>
          <button onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="editGroupName">相册名称 *</label>
            <input
              id="editGroupName"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="输入相册名称"
              required
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="editGroupDesc">相册描述</label>
            <textarea
              id="editGroupDesc"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="输入相册描述（可选）"
              rows={3}
            />
          </div>
          
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="button-secondary">
              取消
            </button>
            <button 
              type="submit" 
              className="button-primary glow-hover" 
              disabled={!formData.name.trim()}
            >
              更新相册
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 删除确认弹窗组件
const DeleteConfirmModal = ({ groupName, onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay">
      <div className="delete-confirm-modal">
        <div className="delete-confirm-header">
          <div className="delete-confirm-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18l-2 13H5L3 6zM8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              <line x1="10" y1="11" x2="10" y2="17"/>
              <line x1="14" y1="11" x2="14" y2="17"/>
            </svg>
          </div>
          <h3>删除相册</h3>
        </div>
        
        <div className="delete-confirm-body">
          <p>确定要删除相册 <strong>"{groupName}"</strong> 吗？</p>
          <p className="delete-warning">⚠️ 这将删除相册中的所有照片，此操作不可撤销。</p>
        </div>
        
        <div className="delete-confirm-actions">
          <button 
            onClick={onCancel}
            className="cancel-btn"
          >
            取消
          </button>
          <button 
            onClick={onConfirm}
            className="confirm-btn"
          >
            删除相册
          </button>
        </div>
      </div>
    </div>
  );
};

// 删除照片确认弹窗组件
const DeletePhotosConfirmModal = ({ photoCount, onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay">
      <div className="delete-confirm-modal">
        <div className="delete-confirm-header">
          <div className="delete-confirm-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18l-2 13H5L3 6zM8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              <line x1="10" y1="11" x2="10" y2="17"/>
              <line x1="14" y1="11" x2="14" y2="17"/>
            </svg>
          </div>
          <h3>删除照片</h3>
        </div>
        
        <div className="delete-confirm-body">
          <p>确定要删除选中的 <strong>{photoCount} 张照片</strong> 吗？</p>
          <p className="delete-warning">⚠️ 此操作不可撤销，照片将被永久删除。</p>
        </div>
        
        <div className="delete-confirm-actions">
          <button 
            onClick={onCancel}
            className="cancel-btn"
          >
            取消
          </button>
          <button 
            onClick={onConfirm}
            className="confirm-btn"
          >
            删除照片
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
