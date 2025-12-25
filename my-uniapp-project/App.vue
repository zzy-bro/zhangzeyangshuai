<script>
	// #ifdef H5
	import { getToken, getRefreshToken, getUserInfo } from '@/utils/auth.js'
	// #endif
	
	export default {
		globalData: {
			consultData: null
		},
		onLaunch: function() {
			console.warn('当前组件仅支持 uni_modules 目录结构 ，请升级 HBuilderX 到 3.1.0 版本以上！')
			console.log('App Launch')
			
			// #ifdef H5
			// 初始化跨端口通信监听器（用于单点登录）
			if (typeof window !== 'undefined') {
				console.log('UniApp 初始化SSO通信监听器')
				
				// 监听来自Vue3的消息请求
				if (!window.ssoMessageListener) {
					window.ssoMessageListener = (event) => {
						// 只接受来自 Vue3 的消息
						if (event.origin === 'http://localhost:5174' && event.data && event.data.type === 'token_request') {
							console.log('UniApp收到来自Vue3的token_request')
							const token = getToken()
							console.log('UniApp当前token:', token ? `长度${token.length}` : '无token')
							if (token) {
								const response = {
									type: 'token_response',
									key: 'sso_token',
									value: token,
									refreshToken: getRefreshToken(),
									userInfo: getUserInfo(),
									source: 'uniapp'
								}
								event.source.postMessage(response, event.origin)
								console.log('UniApp回复token给Vue3:', {
									type: response.type,
									tokenLength: response.value?.length,
									hasRefreshToken: !!response.refreshToken,
									hasUserInfo: !!response.userInfo
								})
							} else {
								console.log('UniApp收到 token_request，但没有token可回复')
							}
						}
					}
					window.addEventListener('message', window.ssoMessageListener)
					console.log('UniApp已设置message监听器，监听来自 http://localhost:5174 的消息')
				}
				
				// 同时使用 BroadcastChannel（同源内通信，作为备用）
				if (typeof BroadcastChannel !== 'undefined') {
					const channel = new BroadcastChannel('sso_token_channel')
					console.log('UniApp BroadcastChannel 监听器已初始化')
					
					channel.onmessage = (event) => {
						console.log('UniApp收到BroadcastChannel消息:', event.data)
						const { type, source } = event.data
						
						// 忽略自己发送的消息（避免循环）
						if (source === 'uniapp') {
							console.log('UniApp忽略自己发送的消息')
							return
						}
						
						if (type === 'token_request') {
							const token = getToken()
							if (token) {
								const message = {
									type: 'token_response',
									key: 'sso_token',
									value: token,
									refreshToken: getRefreshToken(),
									userInfo: getUserInfo()
								}
								channel.postMessage(message)
								console.log('UniApp通过BroadcastChannel回复token')
							}
						} else if (type === 'token_cleared') {
							// 收到 token_cleared 消息，检查是否是自己的 token
							// 如果是其他客户端（如 Vue3）清除的，不需要处理
							// 因为不同端口的 localStorage 是隔离的
							console.log('UniApp收到 token_cleared 消息（可能是其他客户端清除的）')
						}
					}
					
					channel.onerror = (error) => {
						console.error('UniApp BroadcastChannel 错误:', error)
					}
					
					this.globalData.ssoChannel = channel
					console.log('UniApp BroadcastChannel 已保存到 globalData')
				}
			}
			// #endif
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style lang="scss">
	/*每个页面公共css */
	@import '@/uni_modules/uni-scss/index.scss';
	/* #ifndef APP-NVUE */
	@import '@/static/customicons.css';
	// 设置整个项目的背景色
	page {
		background-color: #f5f5f5;
	}

	/* #endif */
	.example-info {
		font-size: 14px;
		color: #333;
		padding: 10px;
	}
</style>
