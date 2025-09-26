const { getDatabase } = require('./init');

class PhotoService {
  constructor() {
    this.db = getDatabase();
  }

  // 获取所有图片组（带封面图和统计信息）
  getAllGroups() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          g.*,
          COUNT(CASE WHEN p.deleted_at IS NULL THEN p.id END) as photo_count,
          (
            SELECT thumb_path 
            FROM photos 
            WHERE group_id = g.id AND deleted_at IS NULL 
            ORDER BY sort_order ASC, taken_at ASC, created_at ASC 
            LIMIT 1
          ) as cover_thumb
        FROM photo_groups g
        LEFT JOIN photos p ON g.id = p.group_id
        WHERE g.deleted_at IS NULL
        GROUP BY g.id
        ORDER BY g.sort_order ASC, g.created_at DESC
      `;

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // 获取指定组的详细信息和所有图片
  getGroupById(groupId) {
    return new Promise((resolve, reject) => {
      const groupSql = `
        SELECT * FROM photo_groups WHERE id = ? AND deleted_at IS NULL
      `;
      
      const photosSql = `
        SELECT * FROM photos 
        WHERE group_id = ? AND deleted_at IS NULL
        ORDER BY sort_order ASC, taken_at ASC, created_at ASC
      `;

      this.db.get(groupSql, [groupId], (err, group) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (!group) {
          resolve(null);
          return;
        }

        this.db.all(photosSql, [groupId], (err, photos) => {
          if (err) {
            reject(err);
          } else {
            resolve({
              ...group,
              photos: photos || []
            });
          }
        });
      });
    });
  }

  // 创建新的图片组
  createGroup(groupData) {
    return new Promise((resolve, reject) => {
      const { name, description } = groupData;
      const sql = `
        INSERT INTO photo_groups (name, description)
        VALUES (?, ?)
      `;

      this.db.run(sql, [name, description], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, name, description });
        }
      });
    });
  }

  // 添加图片到组
  addPhotoToGroup(photoData) {
    return new Promise((resolve, reject) => {
      const {
        group_id,
        filename,
        original_path,
        large_path,
        thumb_path,
        title,
        description,
        taken_at,
        file_size,
        width,
        height,
        mime_type
      } = photoData;

      // 先获取当前相册中照片的最大 sort_order
      const getMaxSortOrderSql = `
        SELECT COALESCE(MAX(sort_order), -1) as max_sort_order 
        FROM photos 
        WHERE group_id = ? AND deleted_at IS NULL
      `;

      this.db.get(getMaxSortOrderSql, [group_id], (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        const nextSortOrder = (row.max_sort_order || -1) + 1;

        const sql = `
          INSERT INTO photos (
            group_id, filename, original_path, large_path, thumb_path,
            title, description, taken_at, file_size, width, height, mime_type, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
          group_id, filename, original_path, large_path, thumb_path,
          title, description, taken_at, file_size, width, height, mime_type, nextSortOrder
        ];

        this.db.run(sql, params, function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ id: this.lastID, ...photoData, sort_order: nextSortOrder });
          }
        });
      });
    });
  }

  // 更新组的封面图片
  updateGroupCover(groupId, photoId) {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE photo_groups 
        SET cover_image_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;

      this.db.run(sql, [photoId, groupId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ updated: this.changes > 0 });
        }
      });
    });
  }

  // 更新相册信息
  updateGroup(groupId, groupData) {
    return new Promise((resolve, reject) => {
      const { name, description } = groupData;
      const sql = `
        UPDATE photo_groups 
        SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;

      this.db.run(sql, [name, description, groupId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ updated: this.changes > 0 });
        }
      });
    });
  }

  // 删除图片组（逻辑删除）
  deleteGroup(groupId) {
    return new Promise((resolve, reject) => {
      // 先删除相册中的所有照片（逻辑删除）
      const deletePhotosSql = `UPDATE photos SET deleted_at = CURRENT_TIMESTAMP WHERE group_id = ? AND deleted_at IS NULL`;
      this.db.run(deletePhotosSql, [groupId], (err) => {
        if (err) {
          reject(err);
          return;
        }
        
        // 再删除相册本身（逻辑删除）
        const deleteGroupSql = `UPDATE photo_groups SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL`;
        this.db.run(deleteGroupSql, [groupId], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ deleted: this.changes > 0 });
          }
        });
      });
    });
  }

  // 删除单张图片（逻辑删除）
  deletePhoto(photoId) {
    return new Promise((resolve, reject) => {
      const sql = `UPDATE photos SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL`;

      this.db.run(sql, [photoId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ deleted: this.changes > 0 });
        }
      });
    });
  }

  // 更新照片排序
  updatePhotoOrder(groupId, photoOrders) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare('UPDATE photos SET sort_order = ? WHERE id = ? AND group_id = ? AND deleted_at IS NULL');
      
      this.db.serialize(() => {
        this.db.run('BEGIN TRANSACTION');
        
        try {
          photoOrders.forEach(({ photoId, sortOrder }) => {
            stmt.run([sortOrder, photoId, groupId]);
          });
          
          stmt.finalize();
          
          this.db.run('COMMIT', (err) => {
            if (err) {
              reject(err);
            } else {
              resolve({ updated: true });
            }
          });
        } catch (error) {
          this.db.run('ROLLBACK');
          reject(error);
        }
      });
    });
  }

  // 获取相册的照片（按排序）
  getGroupPhotos(groupId) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT p.* FROM photos p
        INNER JOIN photo_groups g ON p.group_id = g.id
        WHERE p.group_id = ? AND g.deleted_at IS NULL AND p.deleted_at IS NULL
        ORDER BY p.sort_order ASC, p.taken_at ASC, p.created_at ASC
      `;

      this.db.all(sql, [groupId], (err, photos) => {
        if (err) {
          reject(err);
        } else {
          resolve(photos || []);
        }
      });
    });
  }

  // 更新相册排序
  updateGroupOrder(groupOrders) {
    return new Promise((resolve, reject) => {
      const updatePromises = groupOrders.map(order => {
        return new Promise((resolveUpdate, rejectUpdate) => {
          const sql = 'UPDATE photo_groups SET sort_order = ? WHERE id = ?';
          this.db.run(sql, [order.sortOrder, order.groupId], function(err) {
            if (err) {
              rejectUpdate(err);
            } else {
              resolveUpdate();
            }
          });
        });
      });

      Promise.all(updatePromises)
        .then(() => resolve())
        .catch(err => reject(err));
    });
  }
}

module.exports = PhotoService;