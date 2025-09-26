# 使用官方 Node.js 18 镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 复制 package.json 和 package-lock.json（如果有）
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制应用源代码
COPY . .

# 创建数据目录结构（用于初始化）
RUN mkdir -p /data/database /data/images/original /data/images/large /data/images/thumb

# 暴露端口
EXPOSE 3001

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3001
ENV ADMIN_PASSWORD=admin123

# 创建非root用户
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# 设置数据目录权限
RUN chown -R nodejs:nodejs /data

# 切换到非root用户
USER nodejs

# 启动应用
CMD ["npm", "start"]