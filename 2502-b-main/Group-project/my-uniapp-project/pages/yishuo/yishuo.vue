<template>
	<view class="page">
		<view class="content">
			<text class="title">医说</text>
			<text class="desc">这里是医说页面</text>
		</view>
		
		<!-- 主题切换按钮 -->
		<ThemeToggle />
	</view>
</template>

<script>
import ThemeToggle from '@/components/ThemeToggle.vue';
import { getCurrentTheme } from '@/utils/theme.js';

	export default {
	components: {
		ThemeToggle
	},
		data() {
			return {
			theme: getCurrentTheme()
			}
	},
	onShow() {
		// 监听主题变更
		uni.$on('themeChange', this.updateTheme);
	},
	onHide() {
		uni.$off('themeChange', this.updateTheme);
		},
		methods: {
		updateTheme(theme) {
			try {
				this.theme = theme || getCurrentTheme();
				this.$nextTick(() => {
					if (this.$forceUpdate && typeof this.$forceUpdate === 'function') {
						this.$forceUpdate();
					}
				});
			} catch (e) {
				console.warn('主题更新失败:', e);
				this.theme = getCurrentTheme();
			}
		}
		}
	}
</script>

<style lang="scss">
.page {
	min-height: 100vh;
	background-color: var(--bg-color);
	padding: 40rpx;
	padding-left: 40rpx;
	padding-right: 40rpx;
	transition: background-color 0.3s ease;
	box-sizing: border-box;
}

.content {
	text-align: center;
	padding-top: 200rpx;
}

.title {
	font-size: 48rpx;
	font-weight: bold;
	color: var(--text-color, #333);
	display: block;
	margin-bottom: 20rpx;
	transition: color 0.3s ease;
}

.desc {
	font-size: 28rpx;
	color: var(--text-color-secondary, #666);
	display: block;
	transition: color 0.3s ease;
}
</style>
