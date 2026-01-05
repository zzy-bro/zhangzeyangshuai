<script>
	// #ifdef H5
	import { getToken, getRefreshToken, getUserInfo } from '@/utils/auth.js'
	// #endif
	import { initTheme } from '@/utils/theme.js';
	import { trackPageView } from '@/utils/tracker.js';
	
	export default {
		globalData: {
			consultData: null,
			userProfile: null,
			userInfo: null
		},
		onLaunch: function() {
			console.warn('当前组件仅支持 uni_modules 目录结构 ，请升级 HBuilderX 到 3.1.0 版本以上！')
			console.log('App Launch')
			
			// #ifdef APP-PLUS
			// 清除可能存在的无效API地址（如natapp等）
			try {
				const storedUrl = uni.getStorageSync('API_BASE_URL')
				if (storedUrl) {
					// 如果包含natapp或无效地址，清除它
					if (storedUrl.includes('natapp') || storedUrl.includes('127.0.0.1:80') || !storedUrl.includes('http')) {
						console.warn('⚠️ 清除无效的API地址:', storedUrl)
						uni.removeStorageSync('API_BASE_URL')
					}
				}
			} catch (e) {
				console.warn('检查API地址失败:', e)
			}
			// #endif
			
			// 应用启动埋点
			trackPageView('app_launch')
			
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
			
			// 应用启动时从本地存储加载用户数据
			this.loadUserData();
			
			// 初始化主题
			try {
				initTheme();
			} catch (e) {
				console.error('初始化主题失败:', e);
			}
		},
		onShow: function() {
			console.log('App Show')
			// 应用显示埋点
			trackPageView('app_show')
			// 每次显示时也重新加载，确保数据同步
			this.loadUserData();
		},
		onHide: function() {
			console.log('App Hide')
			// 应用隐藏埋点
			trackPageView('app_hide')
			// 应用隐藏时保存数据
			this.saveUserData();
		},
		methods: {
			loadUserData() {
				try {
					// 从本地存储加载当前登录用户信息
					const userInfo = uni.getStorageSync('userInfo')
					if (userInfo) {
						this.globalData.userInfo = userInfo
					}

					// 计算当前用户ID（用于区分不同用户的资料）
					const currentUserIdFromStorage = uni.getStorageSync('currentUserId')
					const calcUserId =
						(userInfo && (userInfo.id || userInfo._id || userInfo.userId || userInfo.username)) ||
						currentUserIdFromStorage ||
						null

					// 读取所有用户资料映射
					const allProfiles = uni.getStorageSync('userProfilesById') || {}

					let userProfile = null
					if (calcUserId && allProfiles[calcUserId]) {
						userProfile = allProfiles[calcUserId]
						this.globalData.userProfile = userProfile
						uni.setStorageSync('currentUserId', calcUserId)
						console.log('✅ 按用户ID加载资料:', calcUserId, userProfile)
					} else {
						// 兼容旧数据：如果还没有按用户区分的资料，就使用单一的 userProfile
						const legacyProfile = uni.getStorageSync('userProfile')
						if (legacyProfile) {
							userProfile = legacyProfile
							this.globalData.userProfile = userProfile
							console.log('✅ 使用旧版用户资料:', userProfile)
						}
					}

					// 如果仍然没有资料，初始化默认模板
					if (!userProfile) {
						this.globalData.userProfile = {
							avatarUrl: 'https://dummyimage.com/200x200/4a90e2/ffffff&text=Avatar',
							nickname: (userInfo && userInfo.username) || '用户昵称',
							gender: '保密',
							phone: '',
							authStatus: '未认证',
							realname: '',
							idCard: ''
						}
						console.log('ℹ️ 未找到历史资料，已初始化默认userProfile')
					}
				} catch (e) {
					console.error('❌ 加载用户数据失败:', e);
					// 初始化默认值
					this.globalData.userProfile = {
						avatarUrl: 'https://dummyimage.com/200x200/4a90e2/ffffff&text=Avatar',
						nickname: '用户昵称',
						gender: '保密',
						phone: '',
						authStatus: '未认证',
						realname: '',
						idCard: ''
					};
				}
			},
			saveUserData() {
				try {
					if (this.globalData.userProfile) {
						uni.setStorageSync('userProfile', this.globalData.userProfile);
					}
					if (this.globalData.userInfo) {
						uni.setStorageSync('userInfo', this.globalData.userInfo);
					}
				} catch (e) {
					console.error('❌ 保存用户数据失败:', e);
				}
			}
		}
	}
</script>

<style lang="scss">
	/*每个页面公共css */
	@import '@/uni_modules/uni-scss/index.scss';
	/* #ifndef APP-NVUE */
	@import '@/static/customicons.css';
	// 主题CSS变量
	:root {
		--bg-color: #f3f5fb;
		--card-bg: #ffffff;
		--text-color: #333333;
		--text-color-secondary: #666666;
		--text-color-tertiary: #999999;
		--border-color: #e5e5e5;
		--primary-color: #4a90e2;
		--shadow-color: rgba(0, 0, 0, 0.06);
	}
	
	// 暗色主题
	[data-theme="dark"] {
		--bg-color: #1a1a1a;
		--card-bg: #2d2d2d;
		--text-color: #ffffff;
		--text-color-secondary: #cccccc;
		--text-color-tertiary: #999999;
		--border-color: #404040;
		--primary-color: #5ba0f2;
		--shadow-color: rgba(0, 0, 0, 0.3);
	}
	
	// 设置整个项目的背景色
	page {
		background-color: var(--bg-color);
		transition: background-color 0.3s ease;
	}

	/* #endif */
	.example-info {
		font-size: 14px;
		color: #333;
		padding: 10px;
	}
</style>
