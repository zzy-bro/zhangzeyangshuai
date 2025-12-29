<template>
  <view class="page">
    <view class="card">
      <view class="item" v-for="addr in addresses" :key="addr.id">
        <view class="info">
          <text class="name">{{ addr.name }}</text>
          <text class="phone">{{ addr.phone }}</text>
        </view>
        <view class="detail">{{ addr.detail }}</view>
      </view>
      <view class="empty" v-if="!addresses.length">暂无地址，可参考抖音收货地址添加</view>
    </view>
    <view class="add-btn">+ 新增地址</view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      addresses: [
        { id: 1, name: '张三', phone: '138****8888', detail: '北京市 朝阳区 望京SOHO T3-201' }
      ]
    };
  }
};
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: #f3f5fb;
  padding: 20rpx 18rpx 40rpx;
  box-sizing: border-box;
}

.card {
  background: #fff;
  border-radius: 14rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.06);
  padding: 10rpx 16rpx;
}

.item {
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f1f5;
}

.card .item:last-child {
  border-bottom: none;
}

.info {
  display: flex;
  align-items: center;
  gap: 14rpx;
  font-size: 28rpx;
  color: #333;
}

.phone {
  font-size: 26rpx;
  color: #666;
}

.detail {
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #555;
}

.empty {
  text-align: center;
  padding: 30rpx 0;
  color: #999;
}

.add-btn {
  margin-top: 18rpx;
  background: linear-gradient(180deg, #4a90e2 0%, #1f75e7 100%);
  color: #fff;
  text-align: center;
  height: 86rpx;
  line-height: 86rpx;
  border-radius: 14rpx;
  font-size: 28rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.08);
}
</style>
 