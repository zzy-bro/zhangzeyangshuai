<template>
  <view class="page">
    <view class="card">
      <text class="title">我的咨询</text>
      <view class="placeholder">查看和继续之前的咨询记录</view>
    </view>
  </view>
</template>

<script>
export default {};
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: #f6f7fb;
  padding: 30rpx;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 26rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.05);
  color: #333;
}

.title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
}

.placeholder {
  color: #9aa0af;
  font-size: 26rpx;
}
</style>

