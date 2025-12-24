<template>
  <view class="medical-talk-page">
    <view class="page-header">
      <text class="page-title">医说</text>
    </view>
    
    <view class="content">
      <view class="empty-state">
        <text class="empty-text">医说页面</text>
        <text class="empty-desc">这里将展示医疗资讯和文章</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
// 医说页面
</script>

<style lang="scss">
.medical-talk-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  
  .page-header {
    padding: 30rpx;
    background-color: #fff;
    
    .page-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #333;
    }
  }
  
  .content {
    padding: 40rpx 30rpx;
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 100rpx 0;
      
      .empty-text {
        font-size: 32rpx;
        color: #666;
        margin-bottom: 20rpx;
      }
      
      .empty-desc {
        font-size: 26rpx;
        color: #999;
      }
    }
  }
}
</style>

