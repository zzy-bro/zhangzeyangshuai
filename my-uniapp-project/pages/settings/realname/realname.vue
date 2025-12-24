<template>
  <view class="page">
    <view class="card">
      <view class="title">实名认证</view>
      <view class="paragraph">
        请输入姓名与身份证号码进行实名认证（示例流程，实际请接入平台实人认证）。
      </view>
      <view class="form">
        <view class="form-item">
          <text class="label">姓名</text>
          <input v-model="realname" class="input" placeholder="请输入姓名" />
        </view>
        <view class="form-item">
          <text class="label">身份证号</text>
          <input v-model="idCard" class="input" placeholder="请输入18位身份证号" maxlength="18" />
        </view>
      </view>
      <view class="btn" @click="startAuth">提交认证</view>
      <view class="tip" v-if="authed">已认证：{{ realnameMasked }} {{ idMasked }}</view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      realname: '',
      idCard: '',
      authed: false
    };
  },
  onShow() {
    const app = getApp();
    const profile = (app.globalData && app.globalData.userProfile) || {};
    if (profile.realname) {
      this.realname = profile.realname;
      this.authed = profile.authStatus === '已认证';
    }
    if (profile.idCard) this.idCard = profile.idCard;
  },
  computed: {
    idMasked() {
      if (!this.idCard) return '';
      return this.idCard.replace(/^(\d{4})\d+(\w{4})$/, '$1****$2');
    },
    realnameMasked() {
      if (!this.realname) return '';
      if (this.realname.length === 2) return this.realname[0] + '*';
      if (this.realname.length > 2) return this.realname[0] + '*'.repeat(this.realname.length - 2) + this.realname.slice(-1);
      return this.realname;
    }
  },
  methods: {
    startAuth() {
      if (!this.realname.trim()) {
        uni.showToast({ title: '请输入姓名', icon: 'none' });
        return;
      }
      const id = this.idCard.trim();
      const valid = /^[1-9]\d{16}[\dXx]$/.test(id);
      if (!valid) {
        uni.showToast({ title: '身份证号格式不正确', icon: 'none' });
        return;
      }
      const app = getApp();
      app.globalData = app.globalData || {};
      const profile = app.globalData.userProfile || {};
      profile.realname = this.realname.trim();
      profile.idCard = id.toUpperCase();
      profile.authStatus = '已认证';
      app.globalData.userProfile = profile;
      try {
        uni.setStorageSync('userProfile', profile);
      } catch (e) {}
      this.authed = true;
      uni.showToast({ title: '认证成功', icon: 'none' });
      setTimeout(() => {
        uni.navigateBack();
      }, 600);
    }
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
  padding: 20rpx 22rpx;
  color: #333;
}

.title {
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 14rpx;
}

.paragraph {
  font-size: 26rpx;
  line-height: 1.6;
  color: #555;
  margin-bottom: 20rpx;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.form-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 14rpx 12rpx;
  background: #f7f8fc;
  border-radius: 12rpx;
}

.label {
  width: 140rpx;
  font-size: 26rpx;
  color: #555;
}

.input {
  flex: 1;
  font-size: 26rpx;
}

.btn {
  height: 86rpx;
  line-height: 86rpx;
  text-align: center;
  background: linear-gradient(180deg, #4a90e2 0%, #1f75e7 100%);
  color: #fff;
  border-radius: 14rpx;
  font-size: 28rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.08);
}

.tip {
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #8f95a3;
}
</style>
 