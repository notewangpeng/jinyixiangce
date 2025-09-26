import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { groupsAPI, getImageUrl } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AuthModal from '../components/AuthModal';
import './HomePage.css';

const HomePage = () => {
  const navigate = useNavigate();
  const location = useLocation(); // 用于获取路由状态
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedGroupIndex, setSelectedGroupIndex] = useState(0); // 初始值，将在数据加载后设置为中间值
  const [backgroundImage, setBackgroundImage] = useState('');
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false); // 是否正在恢复相册选择
  const [isFetching, setIsFetching] = useState(false); // 是否正在获取数据
  const scrollRef = useRef(null);
  const containerRef = useRef(null);
  const backgroundRef = useRef(null);
  const slideIntervalRef = useRef(null);
  const longPressIntervalRef = useRef(null);

  // 更新背景图片并开始轮播
  const updateBackgroundImage = useCallback(async (index) => {
    
    // 清除之前的轮播定时器
    if (slideIntervalRef.current) {
      clearInterval(slideIntervalRef.current);
      slideIntervalRef.current = null;
    }

    if (!groups[index] || !groups[index].photos || groups[index].photos.length === 0) {
      setBackgroundImage('');
      setCurrentPhotoIndex(0);
      return;
    }

    const photos = groups[index].photos;

    // 设置初始背景图片
    const initialPhoto = photos[0];
    const imageUrl = getImageUrl(initialPhoto.large_path || initialPhoto.original_path);
    setBackgroundImage(imageUrl);
    setCurrentPhotoIndex(0);

    // 如果相册有多张照片，开始轮播
    if (photos.length > 1) {
      slideIntervalRef.current = setInterval(() => {
        setCurrentPhotoIndex(prev => {
          const nextIndex = (prev + 1) % photos.length;
          const nextPhoto = photos[nextIndex];
          const nextImageUrl = getImageUrl(nextPhoto.large_path || nextPhoto.original_path);
          setBackgroundImage(nextImageUrl);
          return nextIndex;
        });
      }, 3000); // 每3秒切换一张照片
    }
  }, [groups]);

  // 当相册数据或选中索引改变时，更新背景图片
  useEffect(() => {
    if (groups.length > 0 && selectedGroupIndex < groups.length && !isRestoring) {
      updateBackgroundImage(selectedGroupIndex);
    }
  }, [selectedGroupIndex, groups, updateBackgroundImage, isRestoring]);

  // 组件卸载时清理定时器
  useEffect(() => {
    return () => {
      if (slideIntervalRef.current) {
        clearInterval(slideIntervalRef.current);
      }
      if (longPressIntervalRef.current) {
        clearInterval(longPressIntervalRef.current);
      }
    };
  }, []);


  // 页面加载时获取相册列表
  useEffect(() => {
    fetchGroups();
  }, []);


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

  // 添加非被动事件监听器来处理滚轮事件
  useEffect(() => {
    const container = scrollRef.current;
    
    if (!container) {
      return;
    }

    const handleWheel = (e) => {
      // 阻止默认滚动行为
      e.preventDefault();
      
      // 添加节流，避免过于频繁的切换
      if (isTransitioning || groups.length === 0) return;
      
      // 根据滚轮方向切换相册
      if (e.deltaY > 5) {
        // 向下滚动，选择下一个相册
        setIsTransitioning(true);
        const newIndex = selectedGroupIndex >= groups.length - 1 ? 0 : selectedGroupIndex + 1;
        setSelectedGroupIndex(newIndex);
        updateBackgroundImage(newIndex);
        // 保存选中的相册ID到sessionStorage
        if (groups[newIndex]?.id) {
          sessionStorage.setItem('selectedGroupId', groups[newIndex].id);
        }
        setTimeout(() => {
          setIsTransitioning(false);
        }, 150);
      } else if (e.deltaY < -5) {
        // 向上滚动，选择上一个相册
        setIsTransitioning(true);
        const newIndex = selectedGroupIndex <= 0 ? groups.length - 1 : selectedGroupIndex - 1;
        setSelectedGroupIndex(newIndex);
        updateBackgroundImage(newIndex);
        // 保存选中的相册ID到sessionStorage
        if (groups[newIndex]?.id) {
          sessionStorage.setItem('selectedGroupId', groups[newIndex].id);
        }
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
  }, [groups, selectedGroupIndex, isTransitioning, updateBackgroundImage]);


  const fetchGroups = useCallback(async () => {
    if (isFetching) {
      return;
    }
    
    try {
      setIsFetching(true);
      setLoading(true);
      setError(null);
      const response = await groupsAPI.getAll();
      const groupsData = response.data.data || [];
      
      // 为每个相册获取详细信息（包括照片列表）
      const groupsWithPhotos = await Promise.all(
        groupsData.map(async (group) => {
          try {
            const detailResponse = await groupsAPI.getById(group.id);
            const groupDetail = detailResponse.data.data;
            // 确保photo_count是正确的
            const photoCount = groupDetail.photos ? groupDetail.photos.length : 0;
            return {
              ...groupDetail,
              photo_count: photoCount // 使用实际照片数量
            };
          } catch (err) {
            console.error(`Error fetching group ${group.id}:`, err);
            return group;
          }
        })
      );
      
      
      // 按照 sort_order 排序，如果 sort_order 相同则按照创建时间倒序排列
      const sortedGroups = groupsWithPhotos.sort((a, b) => {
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
      
      // 检查是否有保存的相册ID需要恢复
      const savedGroupId = sessionStorage.getItem('selectedGroupId');
      console.log('🔍 检查保存的相册ID:', savedGroupId, '相册数量:', sortedGroups.length);
      console.log('🔍 当前isRestoring状态:', isRestoring);
      if (savedGroupId && sortedGroups.length > 0) {
        console.log('🔍 所有相册ID:', sortedGroups.map(g => g.id));
        const groupIndex = sortedGroups.findIndex(group => group.id.toString() === savedGroupId);
        console.log('🔍 找到的相册索引:', groupIndex);
        if (groupIndex !== -1) {
          console.log('🔄 从详情页返回，恢复选中的相册:', groupIndex, sortedGroups[groupIndex]);
          console.log('🔄 设置恢复标志为true');
          setIsRestoring(true); // 设置恢复标志
          console.log('🔄 设置selectedGroupIndex为:', groupIndex);
          setSelectedGroupIndex(groupIndex);
          // 延迟更新背景图片，确保数据完全加载
          setTimeout(() => {
            console.log('🔄 延迟更新背景图片，索引:', groupIndex);
            updateBackgroundImage(groupIndex);
            console.log('🔄 恢复完成，清除恢复标志');
            setIsRestoring(false); // 恢复完成，清除标志
          }, 100);
          // 不要清除sessionStorage，保持选中状态
        } else {
          // 如果找不到保存的相册，默认选中第一个
          const firstIndex = 0;
          console.log('📍 找不到保存的相册，默认选中第一个相册，索引:', firstIndex);
          setSelectedGroupIndex(firstIndex);
          updateBackgroundImage(firstIndex);
        }
      } else if (sortedGroups.length > 0) {
        // 没有保存的相册ID，默认选中第一个相册
        const firstIndex = 0;
        console.log('📍 默认选中第一个相册，索引:', firstIndex, '总相册数量:', sortedGroups.length);
        setSelectedGroupIndex(firstIndex);
        updateBackgroundImage(firstIndex);
      }
    } catch (err) {
      console.error('Error fetching groups:', err);
      setError('加载相册失败，请稍后再试');
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  }, []);

  // 切换到上一个相册（循环）
  const handlePrevious = () => {
    if (groups.length === 0 || isTransitioning) return;
    
    setIsTransitioning(true);
    const newIndex = selectedGroupIndex <= 0 ? groups.length - 1 : selectedGroupIndex - 1;
    setSelectedGroupIndex(newIndex);
    setCurrentPhotoIndex(0); // 重置照片索引
    updateBackgroundImage(newIndex);
    
    // 重置过渡状态，使用更短的延迟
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
    setCurrentPhotoIndex(0); // 重置照片索引
    updateBackgroundImage(newIndex);
    
    // 重置过渡状态，使用更短的延迟
    setTimeout(() => {
      setIsTransitioning(false);
    }, 150);
  };

  // 选中相册
  const handleSelectGroup = (index) => {
    console.log('👆 手动选择相册，索引:', index, '相册ID:', groups[index]?.id);
    setSelectedGroupIndex(index);
    setCurrentPhotoIndex(0); // 重置照片索引
    updateBackgroundImage(index);
    // 保存选中的相册ID到sessionStorage
    if (groups[index]?.id) {
      sessionStorage.setItem('selectedGroupId', groups[index].id);
    }
  };

  // 长按开始快速切换
  const handleLongPressStart = (direction) => {
    if (isTransitioning) return;
    
    // 立即执行一次切换
    if (direction === 'prev') {
      handlePrevious();
    } else {
      handleNext();
    }
    
    // 设置定时器，每100ms切换一次
    longPressIntervalRef.current = setInterval(() => {
      if (direction === 'prev') {
        handlePrevious();
      } else {
        handleNext();
      }
    }, 100);
  };

  // 长按开始持续向上滚动（模拟鼠标滚轮）
  const handleLongPressScrollUp = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault(); // 阻止默认行为
    }
    console.log('🎯 长按开始滚动，scrollRef:', scrollRef.current);
    if (!scrollRef.current) {
      console.log('❌ scrollRef.current 为空');
      return;
    }
    
    // 清除之前的定时器
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
    }
    
    // 设置定时器，每300ms切换一次相册
    longPressIntervalRef.current = setInterval(() => {
      // 使用函数式更新，获取最新的selectedGroupIndex
      setSelectedGroupIndex(prevIndex => {
        const newIndex = prevIndex <= 0 ? groups.length - 1 : prevIndex - 1;
        console.log('🔄 持续切换到上一个相册:', prevIndex, '->', newIndex);
        setCurrentPhotoIndex(0); // 重置照片索引
        updateBackgroundImage(newIndex);
        return newIndex;
      });
    }, 300);
  };

  // 长按开始持续向下滚动（切换到下一个相册）
  const handleLongPressScrollDown = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault(); // 阻止默认行为
    }
    console.log('🎯 长按开始滚动（下一个），scrollRef:', scrollRef.current);
    if (!scrollRef.current) {
      console.log('❌ scrollRef.current 为空');
      return;
    }
    
    // 清除之前的定时器
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
    }
    
    // 设置定时器，每300ms切换一次相册
    longPressIntervalRef.current = setInterval(() => {
      // 使用函数式更新，获取最新的selectedGroupIndex
      setSelectedGroupIndex(prevIndex => {
        const newIndex = prevIndex >= groups.length - 1 ? 0 : prevIndex + 1;
        console.log('🔄 持续切换到下一个相册:', prevIndex, '->', newIndex);
        setCurrentPhotoIndex(0); // 重置照片索引
        updateBackgroundImage(newIndex);
        return newIndex;
      });
    }, 300);
  };

  // 长按结束，停止快速切换
  const handleLongPressEnd = () => {
    console.log('🛑 长按结束，停止滚动');
    if (longPressIntervalRef.current) {
      clearInterval(longPressIntervalRef.current);
      longPressIntervalRef.current = null;
    }
  };

  // 进入相册详情
  const enterAlbum = () => {
    if (groups.length > 0 && groups[selectedGroupIndex]) {
      const currentGroup = groups[selectedGroupIndex];
      
      // 保存当前选中的相册ID到 sessionStorage
      sessionStorage.setItem('selectedGroupId', currentGroup.id);
      
      navigate(`/group/${currentGroup.id}`, {
        state: {
          from: '/', // 标记来源页面
          selectedGroupId: currentGroup.id // 传递选中的相册ID
        }
      });
    }
  };

  // 进入管理页面
  const enterAdminPage = () => {
    setShowAuthModal(true);
  };

  // 认证成功后的回调
  const handleAuthSuccess = () => {
    setShowAuthModal(false);
    navigate('/admin');
  };

  // 如果加载中，显示加载状态
  if (loading) {
    return (
      <div className="loading-state">
        <LoadingSpinner />
        <p>正在加载相册...</p>
      </div>
    );
  }

  // 如果出错，显示错误状态
  if (error) {
    return (
      <div className="error-state">
        <div className="error-icon">⚠️</div>
        <h2>加载失败</h2>
        <p>{error}</p>
        <button onClick={fetchGroups} className="retry-btn">
          重试
        </button>
      </div>
    );
  }

  // 如果没有相册，显示空状态
  if (groups.length === 0) {
    return (
      <div className="home-page">
        {/* 认证弹窗 */}
        {showAuthModal && (
          <AuthModal
            onSuccess={handleAuthSuccess}
            onClose={() => setShowAuthModal(false)}
          />
        )}

        {/* 顶部统计窗口 */}
        <div className="top-stats-window" onClick={enterAdminPage}>
          <div className="stats-content">
            <div className="stats-item">
              <div className="stats-number">0</div>
              <div className="stats-label">相册</div>
            </div>
            <div className="stats-item">
              <div className="stats-number">0</div>
              <div className="stats-label">照片</div>
            </div>
          </div>
        </div>

        {/* 空状态内容 */}
        <div className="empty-state">
          <div className="empty-icon">📸</div>
          <h2>还没有相册</h2>
          <p>点击上方统计窗口进入管理页面创建第一个相册吧！</p>
        </div>
      </div>
    );
  }

  // 获取当前选中的相册和照片
  const currentGroup = groups[selectedGroupIndex] || groups[0];
  const currentPhotos = currentGroup.photos || [];
  const hasPhotos = currentPhotos.length > 0;


  return (
    <div className="home-page">
      {/* 认证弹窗 */}
      {showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {/* 背景图片 */}
      <div 
        className="background-image" 
        ref={backgroundRef}
        style={{
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
        }}
      />

      {/* 顶部统计窗口 */}
      <div 
        className="top-stats-window"
        onClick={enterAdminPage}
        title="点击进入管理页面"
      >
        <div className="stats-content">
          <div className="stats-item">
            <span className="stats-number">{groups.length}</span>
            <span className="stats-label">相册</span>
          </div>
          <div className="stats-item">
            <span className="stats-number">{groups.reduce((total, group) => total + (group.photo_count || 0), 0)}</span>
            <span className="stats-label">照片</span>
          </div>
          <div className="stats-item">
            <span className="stats-number">{currentGroup.photo_count || 0}</span>
            <span className="stats-label">当前</span>
          </div>
        </div>
      </div>

      {/* 中央内容区域 - 显示选中相册的照片 */}
      <div className="home-center">
        {hasPhotos ? (
          <div className="photo-display">
            <img 
              src={getImageUrl(currentPhotos[currentPhotoIndex]?.large_path || currentPhotos[currentPhotoIndex]?.original_path)} 
              alt={currentPhotos[currentPhotoIndex]?.title || currentGroup.name}
              className="main-photo"
              onError={(e) => {
                console.log('图片加载失败:', e.target.src);
                e.target.src = '/placeholder-image.jpg'; // 占位图
              }}
              onDoubleClick={() => {
                // 双击图片进入相册查看页面，并跳转到目标图片
                if (currentGroup && currentGroup.id) {
                  // 保存当前选中的相册ID到 sessionStorage
                  sessionStorage.setItem('selectedGroupId', currentGroup.id);
                  
                  navigate(`/group/${currentGroup.id}?photoIndex=${currentPhotoIndex}`, {
                    state: {
                      from: '/', // 标记来源页面
                      selectedGroupId: currentGroup.id // 传递选中的相册ID
                    }
                  });
                }
              }}
            />
          </div>
        ) : (
          <div className="no-photos-message">
            <div className="empty-icon">📷</div>
            <h2>相册中还没有照片</h2>
            <p>去管理页面为这个相册添加照片吧！</p>
          </div>
        )}
      </div>

      {/* 底部相册导航区域 */}
      <div className="album-navigation-bottom">
        {/* 左切换按钮 */}
        {groups.length > 1 && (
          <button 
            onClick={handlePrevious}
            onMouseDown={() => handleLongPressScrollUp()}
            onMouseUp={handleLongPressEnd}
            onMouseLeave={handleLongPressEnd}
            onTouchStart={() => handleLongPressScrollUp()}
            onTouchEnd={handleLongPressEnd}
            className="nav-btn nav-btn-small"
            title="上一个相册（长按持续向上滚动）"
          >
            <ChevronLeft size={16} />
          </button>
        )}
        
        {/* 相册列表 */}
        <div 
          className="album-list-container-small"
          ref={containerRef}
        >
            <div 
              className="album-list-small" 
              ref={scrollRef}
            >
              {/* 简单的相册列表：显示所有相册 */}
              {groups.map((group, index) => {
                const isSelected = index === selectedGroupIndex;
                
                return (
                  <div
                    key={group.id}
                    className={`album-item-small ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectGroup(index)}
                    onDoubleClick={enterAlbum}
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
        
        {/* 右切换按钮 */}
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
    </div>
  );
};

export default HomePage;