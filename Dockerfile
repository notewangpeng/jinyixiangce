# 使用Node.js 18作为基础镜像
FROM node:18

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

# 复制package.json文件
COPY package.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/

# 安装根目录依赖
RUN npm install

# 安装后端依赖
RUN cd backend && npm install

# 安装前端依赖
RUN cd frontend && npm install

# 复制所有源代码
COPY . .

# 创建数据目录
RUN mkdir -p /app/data/images

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 暴露端口
EXPOSE 3000

# 创建启动脚本
RUN echo '#!/bin/sh' > /app/start.sh && \
    echo 'echo "🔧 初始化数据库..."' >> /app/start.sh && \
    echo 'cd /app/backend && node src/database/init.js' >> /app/start.sh && \
    echo 'echo "🏗️ 构建前端..."' >> /app/start.sh && \
    echo 'cd /app/frontend && npm run build' >> /app/start.sh && \
    echo 'echo "🚀 启动服务器..."' >> /app/start.sh && \
    echo 'cd /app/backend && node src/server.js' >> /app/start.sh

# 给启动脚本执行权限
RUN chmod +x /app/start.sh

# 启动命令
CMD ["/app/start.sh"]
