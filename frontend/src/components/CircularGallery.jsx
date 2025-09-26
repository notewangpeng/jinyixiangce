import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getImageUrl } from '../services/api';
import './CircularGallery.css';

const CircularGallery = ({ groups }) => {
  const navigate = useNavigate();

  const handleGroupClick = (groupId) => {
    navigate(`/group/${groupId}`);
  };

  // 网格布局位置配置（模拟您的附件图片效果）
  const getGridPositions = (count) => {
    const positions = [
      { gridColumn: '2 / 4', gridRow: '1 / 3' }, // 左上区域
      { gridColumn: '1 / 2', gridRow: '2 / 4' }, // 左中
      { gridColumn: '1 / 3', gridRow: '4 / 6' }, // 左下大块
      { gridColumn: '3 / 5', gridRow: '3 / 5' }, // 中下大块
      { gridColumn: '5 / 6', gridRow: '3 / 4' }, // 右中小块
      { gridColumn: '4 / 6', gridRow: '1 / 2' }, // 右上小块
      { gridColumn: '5 / 7', gridRow: '1 / 3' }, // 右上大块
      { gridColumn: '6 / 8', gridRow: '2 / 4' }, // 最右中块
    ];
    return positions.slice(0, count);
  };

  const gridPositions = getGridPositions(groups.length);

  return (
    <div className="gallery-grid-container">
      <div className="gallery-grid">
        {groups.map((group, index) => {
          const position = gridPositions[index] || { gridColumn: 'auto', gridRow: 'auto' };
          
          return (
            <div
              key={group.id}
              className="gallery-item"
              style={position}
              onClick={() => handleGroupClick(group.id)}
            >
              <div className="item-background">
                {group.cover_thumb && (
                  <img
                    src={getImageUrl(group.cover_thumb)}
                    alt={group.name}
                    className="item-image"
                  />
                )}
                <div className="item-overlay">
                  <h3 className="item-title">{group.name}</h3>
                  <p className="item-count">{group.photo_count || 0}张照片</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CircularGallery;