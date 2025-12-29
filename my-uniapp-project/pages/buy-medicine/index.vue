<template>
  <view class="page">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <text class="nav-title">买药</text>
    </view>
    
    <!-- 主要内容区域 -->
    <scroll-view class="content" scroll-y>
      <!-- 空内容区域 -->
    </scroll-view>
  </view>
</template>

<script>
export default {
  data() {
    return {
    };
  },
  methods: {
  }
};
</script>

<style scoped>
.page {
  height: 100%;
  background-color: #f5f5f5;
}

.nav-bar {
  height: 88rpx;
  background-color: #4a90e2;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.nav-title {
  font-size: 36rpx;
  font-weight: bold;
}

.content {
  height: calc(100% - 88rpx);
}
</style>