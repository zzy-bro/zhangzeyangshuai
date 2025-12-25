<template>
  <view class="theme-toggle" :class="{ 'theme-toggle-dark': isDark }" @click="handleToggle">
    <view class="theme-icon" :class="{ 'theme-icon-dark': isDark }">
      <text class="icon-sun" v-if="!isDark">☀️</text>
      <text class="icon-moon" v-else>🌙</text>
    </view>
  </view>
</template>

<script>
import { toggleTheme, getCurrentTheme } from '@/utils/theme.js';

export default {
  name: 'ThemeToggle',
  data() {
    return {
      isDark: false
    };
  },
  mounted() {
    // 初始化主题状态
    this.updateTheme();
    
    // 监听主题变更事件
    uni.$on('themeChange', this.updateTheme);
  },
  beforeDestroy() {
    // 移除事件监听
    uni.$off('themeChange', this.updateTheme);
  },
  methods: {
    handleToggle() {
      const newTheme = toggleTheme();
      this.isDark = newTheme.name === 'dark';
      
      // 添加切换动画反馈
      if (uni.vibrateShort) {
        try {
          uni.vibrateShort();
        } catch (e) {
          // 忽略震动失败
        }
      }
      
      // 强制更新所有页面样式
      this.$nextTick(() => {
        // 更新当前组件
        this.$forceUpdate();
        
        // 更新所有页面实例（小程序/APP环境）
        try {
          // @ts-ignore
          const pages = getCurrentPages();
          if (pages && Array.isArray(pages)) {
            pages.forEach(page => {
              if (page.$vm && typeof page.$vm.$forceUpdate === 'function') {
                page.$vm.$forceUpdate();
              }
            });
          }
        } catch (e) {
          // 静默处理
        }
      });
    },
    updateTheme() {
      const theme = getCurrentTheme();
      this.isDark = theme.name === 'dark';
      // 强制更新组件
      this.$nextTick(() => {
        this.$forceUpdate();
      });
    }
  }
};
</script>

<style lang="scss" scoped>
.theme-toggle {
  position: fixed;
  right: 30rpx;
  bottom: 200rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50rpx;
  background: linear-gradient(135deg, #ffd700 0%, #ffa500 100%);
  box-shadow: 0 8rpx 24rpx rgba(255, 165, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.95);
  }
  
  &.theme-toggle-dark {
    background: linear-gradient(135deg, #2d2d2d 0%, #1a1a1a 100%);
    box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.5);
  }
}

.theme-icon {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  transition: transform 0.3s ease;
  
  .icon-sun,
  .icon-moon {
    display: block;
    line-height: 1;
  }
  
  &.theme-icon-dark {
    transform: rotate(180deg);
  }
}

/* 适配不同屏幕 */
@media screen and (max-width: 375px) {
  .theme-toggle {
    width: 80rpx;
    height: 80rpx;
    right: 20rpx;
    bottom: 180rpx;
  }
  
  .theme-icon {
    width: 50rpx;
    height: 50rpx;
    font-size: 32rpx;
  }
}
</style>

