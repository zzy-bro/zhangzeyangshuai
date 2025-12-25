@echo off
echo ====================================
echo   启动单点登录后端API服务器
echo ====================================
echo.

REM 检查是否已安装依赖
if not exist "node_modules" (
    echo [1/2] 正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo 依赖安装失败！
        pause
        exit /b 1
    )
    echo 依赖安装完成！
    echo.
)

REM 检查.env文件
if not exist ".env" (
    echo 警告: .env 文件不存在，正在创建...
    (
        echo PORT=3000
        echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
        echo JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production-min-32-chars
        echo JWT_EXPIRE=1800
        echo JWT_REFRESH_EXPIRE=604800
    ) > .env
    echo .env 文件已创建！
    echo.
)

echo [2/2] 正在启动服务器...
echo.
echo ====================================
echo   服务器启动中...
echo   访问地址: http://localhost:3000
echo   按 Ctrl+C 停止服务器
echo ====================================
echo.

call npm run dev

pause

