<template>
  <view class="mine-page">
    <view class="header">
      <view class="user-row">
        <view class="avatar">头像</view>
        <view class="user-info">
          <view class="phone">158****1234</view>
          <view class="role-tag">管理员</view>
        </view>
        <view class="actions">
          <view class="action-icon" @click="goSettings">
            <uni-icons type="gear" size="26" color="#111"></uni-icons>
          </view>
          <view class="action-icon">
            <uni-icons type="headphones" size="26" color="#111"></uni-icons>
          </view>
        </view>
      </view>

      <view class="vip-card">
        <view class="vip-left">
          <view class="vip-title">健康VIP会员</view>
          <view class="vip-sub">王静静大一号家庭管理 提供 免费专家问诊</view>
        </view>
        <view class="vip-btn" @click="goVip">立即领取</view>
      </view>
    </view>

    <view class="section">
      <view class="section-header">
        <view class="section-title">我的预约</view>
        <view class="section-link" @click="goAppointments('all')">查看全部</view>
      </view>
      <view class="status-grid">
        <view class="status-item" @click="goAppointments('pendingVisit')">
          <view class="badge">1</view>
          <uni-icons type="plusempty" size="30" color="#1e73e8"></uni-icons>
          <view class="status-text">待就诊</view>
        </view>
        <view class="status-item" @click="goAppointments('pendingRate')">
          <uni-icons type="checkbox" size="30" color="#1e73e8"></uni-icons>
          <view class="status-text">待评价</view>
        </view>
        <view class="status-item" @click="goAppointments('rated')">
          <uni-icons type="compose" size="30" color="#1e73e8"></uni-icons>
          <view class="status-text">已评价</view>
        </view>
        <view class="status-item" @click="goAppointments('history')">
          <uni-icons type="calendar" size="30" color="#1e73e8"></uni-icons>
          <view class="status-text">历史</view>
        </view>
      </view>
    </view>

    <view class="list-card">
      <view class="list-item" @click="goPatients">
        <view class="left">
          <uni-icons type="person" size="22" color="#1e73e8"></uni-icons>
          <text>我的就诊人</text>
        </view>
        <uni-icons type="arrowright" size="18" color="#A0A2A8"></uni-icons>
      </view>
      <view class="list-item" @click="goConsultations">
        <view class="left">
          <uni-icons type="chatboxes" size="22" color="#1e73e8"></uni-icons>
          <text>我的咨询</text>
        </view>
        <uni-icons type="arrowright" size="18" color="#A0A2A8"></uni-icons>
      </view>
      <view class="list-item" @click="goFavorites">
        <view class="left">
          <uni-icons type="heart" size="22" color="#1e73e8"></uni-icons>
          <text>我的收藏</text>
        </view>
        <uni-icons type="arrowright" size="18" color="#A0A2A8"></uni-icons>
      </view>
      <view class="list-item" @click="goHelp">
        <view class="left">
          <uni-icons type="help" size="22" color="#1e73e8"></uni-icons>
          <text>帮助中心</text>
        </view>
        <uni-icons type="arrowright" size="18" color="#A0A2A8"></uni-icons>
      </view>
    </view>

    <view class="floating-btn" @click="openService">
      <text class="sun">☀️</text>
    </view>
  </view>
</template>

<script>
export default {
  methods: {
    goVip() {
      uni.showToast({ title: '即将开通VIP', icon: 'none' });
    },
    goAppointments(type) {
      uni.navigateTo({ url: `/pages/mine/appointments?type=${type}` });
    },
    goPatients() {
      uni.navigateTo({ url: '/pages/mine/patients' });
    },
    goConsultations() {
      uni.navigateTo({ url: '/pages/mine/consultations' });
    },
    goFavorites() {
      uni.navigateTo({ url: '/pages/mine/favorites' });
    },
    goHelp() {
      uni.navigateTo({ url: '/pages/mine/help' });
    },
    goSettings() {
      uni.navigateTo({ url: '/pages/settings/settings' });
    },
    openService() {
      uni.showToast({ title: '联系客服', icon: 'none' });
    }
  }
};
</script>

<style lang="scss">
.mine-page {
  min-height: 100vh;
  background: #f6f7fb;
  padding-bottom: 60rpx;
}

.header {
  background: linear-gradient(180deg, #4a90e2 0%, #287adf 100%);
  padding: 32rpx 28rpx 32rpx;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  box-shadow: none;
}

.user-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.avatar {
  width: 84rpx;
  height: 84rpx;
  border-radius: 50%;
  background: #fff;
  color: #4a90e2;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
}

.user-info {
  flex: 1;
  margin-left: 20rpx;
  color: #fff;
}

.phone {
  font-size: 32rpx;
  font-weight: 700;
}

.role-tag {
  margin-top: 6rpx;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.2);
  font-size: 22rpx;
}

.actions {
  display: flex;
  gap: 18rpx;
}

.action-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.vip-card {
  margin-top: 20rpx;
  background: linear-gradient(90deg, #f8d06b 0%, #dcb14a 100%);
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 8rpx 18rpx rgba(0, 0, 0, 0.08);
}

.vip-left {
  color: #5a3b05;
}

.vip-title {
  font-weight: 700;
  font-size: 26rpx;
}

.vip-sub {
  margin-top: 6rpx;
  font-size: 20rpx;
}

.vip-btn {
  padding: 12rpx 24rpx;
  background: #0070c0;
  color: #fff;
  border-radius: 16rpx;
  font-size: 22rpx;
  box-shadow: 0 6rpx 12rpx rgba(0, 0, 0, 0.1);
}

.section {
  background: #fff;
  margin: 12rpx 16rpx 12rpx;
  border-radius: 8rpx;
  padding: 18rpx 14rpx 10rpx;
  box-shadow: 0 6rpx 14rpx rgba(0, 0, 0, 0.04);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
  padding: 0 4rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #333;
}

.section-link {
  font-size: 22rpx;
  color: #8f95a3;
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6rpx;
}

.status-item {
  background: transparent;
  border-radius: 0;
  padding: 16rpx 0 12rpx;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.status-item uni-icons {
  margin-bottom: 8rpx;
}

.badge {
  position: absolute;
  top: 4rpx;
  left: 38rpx;
  min-width: 26rpx;
  height: 26rpx;
  padding: 0 8rpx;
  border-radius: 999rpx;
  background: #e74c3c;
  color: #fff;
  font-size: 18rpx;
  text-align: center;
  line-height: 26rpx;
}

.status-text {
  font-size: 22rpx;
  color: #5b6070;
  margin-top: 6rpx;
}

.list-card {
  background: #fff;
  margin: 0 16rpx 10rpx;
  border-radius: 10rpx;
  box-shadow: 0 6rpx 14rpx rgba(0, 0, 0, 0.04);
}

.list-item {
  padding: 18rpx 16rpx;
  border-bottom: 1rpx solid #f1f2f6;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.list-item:last-child {
  border-bottom: none;
}

.left {
  display: flex;
  align-items: center;
  gap: 14rpx;
  color: #333;
  font-size: 26rpx;
}

.floating-btn {
  position: fixed;
  right: 30rpx;
  bottom: 160rpx;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #fff7e6;
  box-shadow: 0 10rpx 20rpx rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sun {
  font-size: 44rpx;
}
</style>
