# Socket.IO 实时通信集成指南

## 概述

本项目使用 Socket.IO 实现前后端实时通信，支持医生端（Vue3-TS）和患者端（uni-app）之间的实时聊天功能。

## 技术栈

### 后端
- **socket.io** ^4.8.1 - WebSocket 服务端
- **express** ^4.18.2 - Web 框架
- **mongoose** ^7.0.0 - MongoDB ODM（消息持久化，待实现）

### 前端
- **socket.io-client** ^4.8.1 - WebSocket 客户端
- **Vue3** - 医生端框架
- **uni-app** - 患者端框架

## 安装依赖

### 后端
```bash
cd houduan
npm install socket.io@latest socket.io-client@latest axios@latest --save
```

### 前端（Vue3-TS）
```bash
cd Group-project/vue3-ts
npm install socket.io-client@latest --save
```

### 前端（uni-app）
```bash
cd Group-project/my-uniapp-project
npm install socket.io-client@latest --save
```

## 项目结构

```
houduan/
  ├── socket.js          # Socket.IO 服务端
  ├── routes/
  │   └── chat.js        # 聊天相关 HTTP 路由
  └── app.js             # 主应用文件（已集成 Socket.IO）

Group-project/
  ├── vue3-ts/
  │   ├── src/
  │   │   ├── utils/
  │   │   │   └── socket.ts    # Socket.IO 客户端封装（医生端）
  │   │   └── views/
  │   │       └── ChatView.vue # 医生聊天页面
  │   └── package.json
  └── my-uniapp-project/
      ├── utils/
      │   └── socket.js        # Socket.IO 客户端封装（患者端）
      ├── pages/
      │   └── online-consult/
      │       └── chat.vue     # 患者聊天页面
      └── package.json
```

## 功能特性

### 已实现功能

1. **用户上线/下线**
   - 用户连接时自动上线
   - 用户断开时自动下线
   - 广播用户状态变化

2. **实时消息发送**
   - 文本消息实时发送
   - 消息送达确认
   - 离线消息处理（待实现数据库存储）

3. **消息接收**
   - 实时接收消息
   - 消息过滤（只接收来自目标用户的消息）

4. **连接状态管理**
   - 自动重连
   - 连接状态显示
   - 错误处理

### 待实现功能

1. **消息持久化**
   - 保存消息到 MongoDB
   - 历史消息查询
   - 离线消息推送

2. **已读回执**
   - 消息已读状态
   - 已读回执发送

3. **输入状态**
   - 正在输入提示
   - 输入状态管理

4. **文件消息**
   - 图片消息
   - 文件消息

## 使用方法

### 后端启动

```bash
cd houduan
npm run dev
```

服务器将在 `http://localhost:3000` 启动，Socket.IO 服务会自动启动。

### 前端使用

#### Vue3-TS（医生端）

```typescript
import {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage,
  setCurrentUserId,
  isSocketConnected
} from '@/utils/socket'

// 连接 Socket.IO
await connectSocket(doctorId, {
  name: '张医生',
  avatar: '👨‍⚕️'
})

// 设置当前用户ID
setCurrentUserId(doctorId)

// 监听消息
onMessage((message) => {
  console.log('收到消息:', message)
})

// 发送消息
await sendMessage(patientId, '消息内容', 'text')

// 断开连接
disconnectSocket()
```

#### uni-app（患者端）

```javascript
import {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage
} from '@/utils/socket.js'

// 连接 Socket.IO
await connectSocket(patientId, {
  name: '患者姓名'
})

// 监听消息
onMessage((message) => {
  console.log('收到消息:', message)
})

// 发送消息
await sendMessage(doctorId, '消息内容', 'text')

// 断开连接
disconnectSocket()
```

## Socket.IO 事件

### 客户端发送事件

- `user:online` - 用户上线
- `user:offline` - 用户下线
- `message:send` - 发送消息
- `message:read` - 标记消息已读
- `typing:start` - 开始输入
- `typing:stop` - 停止输入

### 服务端发送事件

- `user:online:success` - 用户上线成功
- `user:online:broadcast` - 用户上线广播
- `user:offline:broadcast` - 用户下线广播
- `message:receive` - 接收消息
- `message:sent` - 消息发送成功
- `message:error` - 消息发送失败
- `message:read:ack` - 消息已读回执
- `typing:status` - 输入状态

## 配置

### 环境变量

后端 `.env` 文件：
```env
PORT=3000
MONGODB_URI=your-mongodb-uri
```

前端 Vue3-TS 项目可以创建 `.env` 文件：
```env
VITE_SOCKET_URL=http://localhost:3000
```

### Socket.IO 服务器地址

- **默认地址**: `http://localhost:3000`
- **Vue3-TS**: 可通过 `VITE_SOCKET_URL` 环境变量配置
- **uni-app**: 在 `utils/socket.js` 中修改 `SOCKET_URL` 常量

## 消息格式

```typescript
interface Message {
  id: string                    // 消息ID
  fromUserId: string           // 发送者用户ID
  toUserId: string              // 接收者用户ID
  content: string               // 消息内容
  type: 'text' | 'image' | 'file'  // 消息类型
  extra?: any                   // 额外数据
  timestamp: number             // 时间戳
  status?: 'sent' | 'delivered' | 'read'  // 消息状态
}
```

## 注意事项

1. **uni-app 环境限制**
   - 目前仅支持 H5 环境
   - App 和小程序环境需要使用原生 WebSocket 或第三方插件

2. **CORS 配置**
   - 生产环境应该限制 CORS 为特定域名
   - 当前配置允许所有来源（仅用于开发）

3. **消息持久化**
   - 当前消息未保存到数据库
   - 需要实现 MongoDB 消息存储

4. **用户认证**
   - 当前未实现用户认证
   - 建议添加 JWT 认证

5. **离线消息**
   - 当前离线消息未保存
   - 需要实现离线消息队列

## 测试

### 测试连接

1. 启动后端服务器
2. 打开医生端（Vue3-TS）和患者端（uni-app H5）
3. 查看控制台日志，应该能看到连接成功

### 测试消息发送

1. 在患者端发送消息
2. 医生端应该能实时收到消息
3. 在医生端发送消息
4. 患者端应该能实时收到消息

## 故障排查

### 连接失败

1. 检查后端服务是否启动
2. 检查端口是否正确（默认 3000）
3. 检查防火墙设置
4. 查看后端控制台日志

### 消息收不到

1. 检查用户ID是否正确
2. 检查消息过滤逻辑
3. 查看浏览器控制台日志
4. 检查 Socket.IO 连接状态

### uni-app H5 无法连接

1. 确保在 H5 环境下运行
2. 检查 `socket.io-client` 是否正确安装
3. 检查网络连接

## 下一步开发

1. 实现消息持久化（MongoDB）
2. 实现历史消息查询
3. 实现离线消息推送
4. 实现已读回执
5. 实现文件消息
6. 添加用户认证
7. 优化错误处理
8. 添加消息加密（可选）

## 相关文档

- [Socket.IO 官方文档](https://socket.io/docs/v4/)
- [Socket.IO 客户端文档](https://socket.io/docs/v4/client-api/)




