<template>
  <view class="page">
    <view class="card">
      <text class="title">预约记录</text>
      <text class="desc">当前类型：{{ typeText }}</text>
      <view class="placeholder">这里展示对应状态的预约列表</view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      type: 'all'
    };
  },
  computed: {
    typeText() {
      const map = {
        all: '全部',
        pendingVisit: '待就诊',
        pendingRate: '待评价',
        rated: '已评价',
        history: '历史'
      };
      return map[this.type] || '全部';
    }
  },
  onLoad(query) {
    this.type = query.type || 'all';
  }
};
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
}

.title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 10rpx;
}

.desc {
  display: block;
  color: #666;
  margin-bottom: 24rpx;
}

.placeholder {
  color: #9aa0af;
  font-size: 26rpx;
}
</style>

