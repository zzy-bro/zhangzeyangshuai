# Android基座运行配置说明

## 问题原因

在Android基座上运行时，`localhost` 或 `127.0.0.1` 指向的是Android设备本身，而不是开发机器，导致无法连接到后端服务。

## 解决方案

### 方法一：修改配置文件（推荐）

1. **获取开发机器IP地址**

   **Windows:**
   ```cmd
   ipconfig
   ```
   查找 "IPv4 地址"，通常是 `192.168.x.x` 或 `10.0.x.x`

   **Mac/Linux:**
   ```bash
   ifconfig
   ```
   查找 `inet` 地址，通常是 `192.168.x.x`

2. **修改配置文件**

   打开 `utils/config.js`，找到这一行：
   ```javascript
   const DEV_MACHINE_IP = '192.168.1.100' // 请修改为你的开发机器IP地址
   ```
   
   将 `192.168.1.100` 改为你的实际IP地址，例如：
   ```javascript
   const DEV_MACHINE_IP = '192.168.1.50' // 你的实际IP
   ```

3. **确保开发机器和Android设备在同一局域网**

   - 开发机器和Android设备必须连接到同一个WiFi网络
   - 确保防火墙允许3000端口的连接

4. **重启应用**

   修改配置后，需要重新编译运行应用

### 方法二：动态配置（运行时设置）

如果不想修改代码，可以在应用启动时动态设置：

```javascript
// 在App.vue的onLaunch中设置
onLaunch() {
  // 设置开发机器IP地址（替换为你的实际IP）
  uni.setStorageSync('API_BASE_URL', 'http://192.168.1.50:3000/api')
}
```

### 方法三：使用内网穿透（适合远程测试）

如果需要从外网访问，可以使用内网穿透工具：

1. **使用natapp**（参考 `houduan/启动内网穿透.md`）
2. **使用ngrok**
3. **使用frp**

配置公网地址后，修改 `utils/config.js` 中的地址即可。

## 验证配置

1. **检查后端服务是否运行**
   ```bash
   # 在开发机器上运行
   cd houduan
   npm start
   ```
   确保后端服务在 `http://localhost:3000` 正常运行

2. **测试连接**
   - 在Android设备浏览器中访问：`http://你的IP:3000/api/health`（如果有健康检查接口）
   - 或者在应用启动时查看控制台日志，确认API地址是否正确

3. **查看日志**
   应用启动时，控制台会显示：
   ```
   📱 运行平台: app
   🌐 API地址: http://192.168.1.50:3000/api
   🔌 Socket地址: http://192.168.1.50:3000
   ```

## 常见问题

### 1. 连接失败：Failed to connect to 192.168.x.x:3000

**可能原因：**
- IP地址配置错误
- 开发机器和Android设备不在同一网络
- 防火墙阻止了连接
- 后端服务未启动

**解决方法：**
1. 确认IP地址正确（在开发机器上运行 `ipconfig` 或 `ifconfig`）
2. 确保设备和开发机器连接同一WiFi
3. 检查Windows防火墙设置，允许3000端口
4. 确认后端服务正在运行

### 2. 如何查找开发机器IP地址

**Windows:**
```cmd
ipconfig
```
查找 "无线局域网适配器 WLAN" 或 "以太网适配器" 下的 "IPv4 地址"

**Mac:**
```bash
ifconfig en0
```
查找 `inet` 后面的地址

**Linux:**
```bash
ifconfig
```
或
```bash
ip addr show
```

### 3. IP地址经常变化怎么办

如果IP地址经常变化（DHCP动态分配），可以：

1. **设置静态IP**（推荐）
   - 在路由器中为开发机器设置静态IP
   - 或在系统网络设置中配置静态IP

2. **使用动态配置**
   - 每次IP变化后，在应用启动时动态设置
   - 或创建一个配置页面让用户输入IP地址

3. **使用内网穿透**
   - 使用natapp等工具，获得固定域名
   - 配置一次后无需修改

## 配置示例

### 示例1：局域网开发

```javascript
// utils/config.js
const DEV_MACHINE_IP = '192.168.1.50' // 开发机器IP
const DEV_PORT = 3000
```

### 示例2：使用内网穿透

```javascript
// utils/config.js
const DEV_MACHINE_IP = 'xxxxx.natapp1.cc' // natapp域名
const DEV_PORT = '' // 不需要端口（natapp已包含）
```

### 示例3：生产环境

```javascript
// utils/config.js
const DEV_MACHINE_IP = 'api.yourdomain.com' // 生产服务器域名
const DEV_PORT = '' // 使用默认端口（80或443）
```

## 注意事项

1. **安全性**：开发环境使用HTTP即可，生产环境必须使用HTTPS
2. **端口**：确保后端服务监听的端口与配置一致（默认3000）
3. **网络**：开发机器和Android设备必须在同一局域网
4. **防火墙**：确保防火墙允许3000端口的连接







