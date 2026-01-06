<template>
  <view class="buy-medicine-container">
    <view class="header">
      <text class="title">买药服务</text>
    </view>
    <view class="content">
      <view class="empty-state">
        <text class="empty-text">买药功能正在开发中</text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'BuyMedicine',
  data() {
    return {
      // 页面数据
    }
  },
  onLoad() {
    // 页面加载时执行
  },
  methods: {
    // 页面方法
  }
}
</script>

<style scoped>
.buy-medicine-container {
  width: 100%;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.header {
  padding: 20rpx;
  background-color: #ffffff;
  border-bottom: 1rpx solid #e5e5e5;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333333;
}

.content {
  padding: 20rpx;
}

.empty-state {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 60vh;
}

.empty-text {
  font-size: 32rpx;
  color: #999999;
}
</style>