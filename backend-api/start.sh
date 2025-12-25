#!/bin/bash

echo "===================================="
echo "  启动单点登录后端API服务器"
echo "===================================="
echo ""

# 检查是否已安装依赖
if [ ! -d "node_modules" ]; then
    echo "[1/2] 正在安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "依赖安装失败！"
        exit 1
    fi
    echo "依赖安装完成！"
    echo ""
fi

# 检查.env文件
if [ ! -f ".env" ]; then
    echo "警告: .env 文件不存在，正在创建..."
    cat > .env << EOF
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production-min-32-chars
JWT_EXPIRE=1800
JWT_REFRESH_EXPIRE=604800
EOF
    echo ".env 文件已创建！"
    echo ""
fi

echo "[2/2] 正在启动服务器..."
echo ""
echo "===================================="
echo "  服务器启动中..."
echo "  访问地址: http://localhost:3000"
echo "  按 Ctrl+C 停止服务器"
echo "===================================="
echo ""

npm run dev

