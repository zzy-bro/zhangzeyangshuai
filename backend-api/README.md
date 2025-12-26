# 单点登录后端API

这是一个基于 Node.js + Express 的单点登录后端API服务器，提供JWT token认证功能。

## 🚀 快速开始

### 1. 安装依赖

```bash
cd backend-api
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件，修改JWT密钥（生产环境必须修改）：

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_EXPIRE=1800
JWT_REFRESH_EXPIRE=604800
```

### 3. 启动服务器

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

服务器将在 `http://localhost:3000` 启动

## 📡 API接口

### 1. 用户登录

**POST** `/api/auth/login`

**请求体：**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**响应：**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "1",
    "username": "admin",
    "email": "admin@example.com",
    "avatar": "",
    "role": "admin"
  }
}
```

### 2. 验证Token

**GET** `/api/auth/validate`

**请求头：**
```
Authorization: Bearer {token}
```

**响应：**
```json
{
  "success": true,
  "valid": true,
  "user": {
    "id": "1",
    "username": "admin",
    "email": "admin@example.com",
    "avatar": "",
    "role": "admin"
  }
}
```

### 3. 刷新Token

**POST** `/api/auth/refresh`

**请求体：**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**响应：**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 4. 用户注册（可选）

**POST** `/api/auth/register`

**请求体：**
```json
{
  "username": "newuser",
  "password": "password123",
  "email": "newuser@example.com"
}
```

### 5. 用户登出（可选）

**POST** `/api/auth/logout`

**请求头：**
```
Authorization: Bearer {token}
```

## 👤 默认测试账户

系统初始化时会创建以下测试账户：

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 管理员 |
| user | user123 | 普通用户 |

## 🔧 配置说明

### 环境变量

- `PORT`: 服务器端口（默认: 3000）
- `JWT_SECRET`: JWT签名密钥（必须修改）
- `JWT_REFRESH_SECRET`: 刷新token签名密钥（必须修改）
- `JWT_EXPIRE`: Access token过期时间（秒，默认: 1800 = 30分钟）
- `JWT_REFRESH_EXPIRE`: Refresh token过期时间（秒，默认: 604800 = 7天）

### CORS配置

在 `server.js` 中配置允许的前端地址：

```javascript
app.use(cors({
  origin: [
    'http://localhost:5173',  // Vue3 开发服务器
    'http://localhost:8080',  // uniapp H5
  ],
  credentials: true
}))
```

## 📦 项目结构

```
backend-api/
├── server.js              # 服务器入口
├── routes/
│   └── auth.js           # 认证路由
├── models/
│   └── user.js           # 用户数据模型
├── middleware/
│   ├── auth.js           # JWT认证中间件
│   └── errorHandler.js   # 错误处理中间件
├── .env                  # 环境变量（需要创建）
├── .env.example          # 环境变量示例
└── package.json          # 项目配置
```

## 🔐 安全建议

1. **生产环境必须修改JWT密钥**
   - 使用强随机字符串
   - 不要将密钥提交到代码仓库

2. **使用HTTPS**
   - 生产环境必须使用HTTPS传输

3. **Token过期时间**
   - Access token: 建议15-30分钟
   - Refresh token: 建议7-30天

4. **密码加密**
   - 使用bcrypt加密存储密码
   - 密码强度验证

5. **数据库集成**
   - 当前使用内存数据库（仅用于演示）
   - 生产环境应使用真实数据库（MongoDB、MySQL等）

## 🗄️ 集成数据库

### MongoDB示例

```javascript
// models/user.js
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  email: String,
  avatar: String,
  role: { type: String, default: 'user' }
})

export const User = mongoose.model('User', userSchema)

// 在路由中使用
import { User } from '../models/user.js'

const user = await User.findOne({ username })
```

### MySQL示例

```javascript
// 使用 mysql2 或 sequelize
import mysql from 'mysql2/promise'

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
})

const [users] = await connection.execute(
  'SELECT * FROM users WHERE username = ?',
  [username]
)
```

## 🧪 测试

使用 Postman 或 curl 测试接口：

```bash
# 登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 验证token
curl -X GET http://localhost:3000/api/auth/validate \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 📝 注意事项

1. **当前使用内存数据库**：重启服务器后数据会丢失
2. **生产环境**：必须集成真实数据库
3. **JWT密钥**：必须修改为强随机字符串
4. **CORS配置**：根据实际前端地址配置

## 🐛 故障排查

### 问题：端口被占用

```bash
# 修改 .env 中的 PORT
PORT=3001
```

### 问题：JWT验证失败

- 检查JWT_SECRET是否正确
- 检查token是否过期
- 检查请求头格式：`Authorization: Bearer {token}`

### 问题：CORS错误

- 检查server.js中的CORS配置
- 确认前端地址在允许列表中

## 📚 相关文档

- [Express文档](https://expressjs.com/)
- [JWT文档](https://jwt.io/)
- [bcrypt文档](https://www.npmjs.com/package/bcryptjs)

