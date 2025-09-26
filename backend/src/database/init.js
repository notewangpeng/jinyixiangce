const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs-extra');

// 确保数据库目录存在
const dbDir = path.join(__dirname, '../../../data/database');
fs.ensureDirSync(dbDir);

const dbPath = path.join(dbDir, 'photo_gallery.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
  }
});

// 创建表结构
const createTables = () => {
  return new Promise((resolve, reject) => {
    // 图片组表
    const createGroupsTable = `
      CREATE TABLE IF NOT EXISTS photo_groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        cover_image_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cover_image_id) REFERENCES photos (id)
      )
    `;

    // 图片表
    const createPhotosTable = `
      CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        filename TEXT NOT NULL,
        original_path TEXT NOT NULL,
        large_path TEXT NOT NULL,
        thumb_path TEXT NOT NULL,
        title TEXT,
        description TEXT,
        taken_at DATETIME,
        file_size INTEGER,
        width INTEGER,
        height INTEGER,
        mime_type TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_id) REFERENCES photo_groups (id) ON DELETE CASCADE
      )
    `;

    // 添加排序字段（如果不存在）
    const addSortOrderColumn = `
      ALTER TABLE photos ADD COLUMN sort_order INTEGER DEFAULT 0
    `;

    // 为photo_groups表添加排序字段（如果不存在）
    const addGroupsSortOrderColumn = `
      ALTER TABLE photo_groups ADD COLUMN sort_order INTEGER DEFAULT 0
    `;

    // 添加逻辑删除字段（如果不存在）
    const addDeletedAtColumn = `
      ALTER TABLE photo_groups ADD COLUMN deleted_at DATETIME
    `;

    // 为photos表添加逻辑删除字段（如果不存在）
    const addPhotosDeletedAtColumn = `
      ALTER TABLE photos ADD COLUMN deleted_at DATETIME
    `;

    // 创建索引
    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_photos_group_id ON photos (group_id)',
      'CREATE INDEX IF NOT EXISTS idx_photos_taken_at ON photos (taken_at)',
      'CREATE INDEX IF NOT EXISTS idx_photos_sort_order ON photos (group_id, sort_order)',
      'CREATE INDEX IF NOT EXISTS idx_groups_created_at ON photo_groups (created_at)'
    ];

    db.serialize(() => {
      db.run(createGroupsTable, (err) => {
        if (err) {
          console.error('Error creating photo_groups table:', err.message);
          reject(err);
          return;
        }
        console.log('✓ photo_groups table created');
      });

      db.run(createPhotosTable, (err) => {
        if (err) {
          console.error('Error creating photos table:', err.message);
          reject(err);
          return;
        }
        console.log('✓ photos table created');
      });

      // 尝试添加排序字段（对于已存在的表）
      db.run(addSortOrderColumn, (err) => {
        // 忽略已存在字段的错误
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error adding sort_order column:', err.message);
        } else {
          console.log('✓ sort_order column added or already exists');
        }
      });

      // 尝试为photo_groups表添加排序字段（对于已存在的表）
      db.run(addGroupsSortOrderColumn, (err) => {
        // 忽略已存在字段的错误
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error adding groups sort_order column:', err.message);
        } else {
          console.log('✓ groups sort_order column added or already exists');
        }
      });

      // 尝试添加逻辑删除字段（对于已存在的表）
      db.run(addDeletedAtColumn, (err) => {
        // 忽略已存在字段的错误
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error adding deleted_at column:', err.message);
        } else {
          console.log('✓ deleted_at column added or already exists');
        }
      });

      // 尝试为photos表添加逻辑删除字段（对于已存在的表）
      db.run(addPhotosDeletedAtColumn, (err) => {
        // 忽略已存在字段的错误
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error adding photos deleted_at column:', err.message);
        } else {
          console.log('✓ photos deleted_at column added or already exists');
        }
      });

      // 创建索引
      createIndexes.forEach((indexSql, index) => {
        db.run(indexSql, (err) => {
          if (err) {
            console.error(`Error creating index ${index + 1}:`, err.message);
          } else {
            console.log(`✓ Index ${index + 1} created`);
          }
          
          if (index === createIndexes.length - 1) {
            resolve();
          }
        });
      });
    });
  });
};

// 初始化示例数据（仅在数据库为空时）
const insertSampleData = () => {
  return new Promise((resolve, reject) => {
    // 首先检查是否已有数据
    const checkData = `SELECT COUNT(*) as count FROM photo_groups`;
    
    db.get(checkData, (err, row) => {
      if (err) {
        console.error('Error checking existing data:', err.message);
        reject(err);
        return;
      }
      
      // 如果数据库为空，才插入示例数据
      if (row.count === 0) {
        const insertGroup = `
          INSERT INTO photo_groups (id, name, description) 
          VALUES (1, '示例相册', '这是一个示例相册组')
        `;

        db.run(insertGroup, function(err) {
          if (err) {
            console.error('Error inserting sample group:', err.message);
            reject(err);
          } else {
            console.log('✓ Sample data inserted (database was empty)');
            resolve();
          }
        });
      } else {
        console.log('✓ Database already contains data, skipping sample data');
        resolve();
      }
    });
  });
};

// 获取数据库连接
const getDatabase = () => db;

// 关闭数据库连接
const closeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
        reject(err);
      } else {
        console.log('Database connection closed.');
        resolve();
      }
    });
  });
};

// 如果直接运行此文件，则初始化数据库
if (require.main === module) {
  console.log('Initializing database...');
  createTables()
    .then(() => {
      console.log('✓ Database initialization completed!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = {
  getDatabase,
  createTables,
  insertSampleData,
  closeDatabase
};