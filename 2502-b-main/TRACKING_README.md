# 用户行为埋点监控系统使用说明

## 功能概述

本系统实现了完整的前端埋点数据收集和后台可视化展示功能，包括：

1. **前端埋点工具**：自动收集用户行为数据
2. **后端API**：接收和存储埋点数据
3. **后台可视化**：数据统计和分析展示

## 文件结构

### 前端（uni-app）
- `utils/tracker.js` - 埋点工具类
- `App.vue` - 应用启动/显示/隐藏埋点
- `pages/example-tracking.vue` - 使用示例

### 后端（Express）
- `models/TrackingEvent.js` - 埋点数据模型
- `routes/tracking.js` - 埋点API路由
- `app.js` - 路由注册

### 后台（Vue3）
- `src/views/AnalyticsView.vue` - 数据可视化页面
- `src/router/index.ts` - 路由配置
- `src/layouts/MainLayout.vue` - 侧边栏菜单

## 使用方法

### 1. 前端埋点使用

#### 基本用法

```javascript
import { 
  trackPageView, 
  trackClick, 
  trackEvent, 
  trackError, 
  trackPerformance 
} from '@/utils/tracker.js'

// 页面浏览埋点（通常在 onLoad 中调用）
trackPageView('doctor_detail', {
  doctorId: '123',
  doctorName: '张医生'
})

// 点击事件埋点
trackClick('appointment_button', {
  doctorId: '123',
  buttonType: 'primary'
})

// 自定义事件埋点
trackEvent('search', 'search', {
  keyword: '感冒',
  category: 'symptom'
})

// 错误事件埋点（会立即发送）
trackError('API请求失败', {
  errorCode: 'API_ERROR',
  url: '/api/doctors'
})

// 性能埋点
trackPerformance('page_load_time', 1200, {
  pageName: 'doctor_list'
})
```

#### 在页面中使用

```javascript
export default {
  onLoad() {
    // 页面加载埋点
    trackPageView('doctor_detail', {
      doctorId: this.doctorId
    })
  },
  methods: {
    handleAppointment() {
      // 点击预约按钮埋点
      trackClick('appointment_button', {
        doctorId: this.doctorId
      })
    }
  }
}
```

### 2. 埋点数据自动发送

- 埋点数据会先存储在本地队列中
- 当队列达到 10 条时，自动批量发送
- 每 5 秒自动发送一次队列中的数据
- 应用隐藏或卸载时，会立即发送所有待发送的数据
- 错误事件会立即发送，不进入队列

### 3. 后端API接口

#### 接收埋点数据
```
POST /api/tracking/events
Body: {
  events: [...],
  deviceInfo: {...}
}
```

#### 获取统计数据
```
GET /api/tracking/stats?startDate=2024-01-01&endDate=2024-01-31&type=page_view&groupBy=day
```

#### 获取热门页面
```
GET /api/tracking/popular-pages?startDate=2024-01-01&endDate=2024-01-31&limit=10
```

#### 获取事件列表
```
GET /api/tracking/events?page=1&pageSize=50&type=click&startDate=2024-01-01&endDate=2024-01-31
```

### 4. 后台可视化

访问后台管理系统，点击侧边栏的"数据统计"菜单，可以查看：

- **统计卡片**：总事件数、独立用户数、热门页面数
- **热门页面TOP 10**：按访问次数排序的页面列表
- **统计数据**：按时间分组的事件统计
- **最近事件**：最近50条事件记录

支持的功能：
- 按日期范围筛选
- 按事件类型筛选
- 按小时/天/周/月分组查看

## 事件类型说明

- `page_view` - 页面浏览
- `click` - 点击事件
- `custom` - 自定义事件
- `error` - 错误事件
- `performance` - 性能事件

## 数据模型

每个埋点事件包含以下字段：
- `type` - 事件类型
- `eventName` - 事件名称
- `pageName` - 页面名称
- `userId` - 用户ID
- `deviceInfo` - 设备信息
- `params` - 额外参数
- `timestamp` - 时间戳

## 注意事项

1. **性能优化**：埋点数据采用批量发送机制，减少网络请求
2. **错误处理**：埋点失败不会影响应用正常使用，只会在控制台输出警告
3. **数据隐私**：生产环境建议对敏感数据进行脱敏处理
4. **认证保护**：生产环境建议为统计API添加认证中间件
5. **数据量**：大量数据时建议添加分页和缓存机制

## 扩展建议

1. **图表可视化**：可以集成 ECharts 等图表库，展示更丰富的数据可视化
2. **实时监控**：可以使用 WebSocket 实现实时数据推送
3. **数据导出**：添加数据导出功能，支持 Excel/CSV 格式
4. **告警机制**：对错误事件设置告警阈值
5. **用户画像**：基于埋点数据构建用户行为画像

## 测试

1. 启动后端服务：`cd houduan && npm start`
2. 启动前端应用：在 uni-app 项目中运行
3. 访问后台管理系统：`http://localhost:5174/analytics`
4. 在前端进行一些操作，查看后台数据是否正常收集和展示

## 常见问题

**Q: 埋点数据没有显示？**
A: 检查后端服务是否正常运行，数据库连接是否正常，以及前端是否正确发送了数据。

**Q: 如何查看埋点是否发送成功？**
A: 打开浏览器控制台，查看网络请求，或者查看后端控制台日志。

**Q: 如何清空测试数据？**
A: 可以直接在 MongoDB 中删除 `trackingevents` 集合的数据。

