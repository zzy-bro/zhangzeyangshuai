<script>
	import { initTheme } from '@/utils/theme.js';
	
	export default {
		globalData: {
			consultData: null,
			userProfile: null,
			userInfo: null
		},
		onLaunch: function() {
			console.warn('当前组件仅支持 uni_modules 目录结构 ，请升级 HBuilderX 到 3.1.0 版本以上！')
			console.log('App Launch')
			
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
			// 每次显示时也重新加载，确保数据同步
			this.loadUserData();
		},
		onHide: function() {
			console.log('App Hide')
			// 应用隐藏时保存数据
			this.saveUserData();
		},
		methods: {
			loadUserData() {
				try {
					// 从本地存储加载用户资料
					const userProfile = uni.getStorageSync('userProfile');
					if (userProfile) {
						this.globalData.userProfile = userProfile;
						console.log('✅ 用户资料已加载:', userProfile);
					} else {
						// 如果没有存储数据，初始化默认值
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
					
					// 从本地存储加载用户信息
					const userInfo = uni.getStorageSync('userInfo');
					if (userInfo) {
						this.globalData.userInfo = userInfo;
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
