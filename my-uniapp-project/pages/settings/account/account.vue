<template>
  <view class="page">
    <view class="card">
      <view class="item avatar-item" @click="changeAvatar">
        <text>头像</text>
        <view class="right">
          <image :src="avatarUrl" class="avatar" mode="aspectFill"></image>
          <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
        </view>
      </view>

      <view class="item" @click="editNickname">
        <text>昵称</text>
        <view class="right">
          <text class="desc">{{ nickname }}</text>
          <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
        </view>
      </view>

      <view class="item" @click="editGender">
        <text>性别</text>
        <view class="right">
          <text class="desc">{{ gender }}</text>
          <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
        </view>
      </view>

      <view class="item" @click="goRealname">
        <text>实名认证</text>
        <view class="right">
          <text class="desc">{{ authStatus }}</text>
          <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
        </view>
      </view>

      <view class="item" @click="editPhone">
        <text>手机号</text>
        <view class="right">
          <text class="desc">{{ phoneDesc }}</text>
          <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
        </view>
      </view>

      <view class="item">
        <text>修改密码</text>
        <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
      </view>

      <view class="item warn">
        <text>注销账号</text>
        <uni-icons type="arrowright" size="18" color="#c0c4cc"></uni-icons>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      avatarUrl: 'https://dummyimage.com/200x200/4a90e2/ffffff&text=Avatar',
      nickname: '用户昵称',
      gender: '保密',
      authStatus: '未认证',
      phone: '158****1234'
    };
  },
  computed: {
    phoneDesc() {
      return this.phone ? this.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '未绑定';
    }
  },
  onShow() {
    // 优先从本地缓存读取，其次全局
    let profile = {};
    try {
      const cached = uni.getStorageSync('userProfile');
      if (cached) profile = cached;
    } catch (e) {}
    if (!profile || Object.keys(profile).length === 0) {
      const app = getApp();
      profile = (app.globalData && app.globalData.userProfile) || {};
    }
    this.avatarUrl = profile.avatarUrl || this.avatarUrl;
    this.nickname = profile.nickname || this.nickname;
    this.gender = profile.gender || this.gender;
    this.phone = profile.phone || this.phone;
    this.authStatus = profile.authStatus || this.authStatus;
    // 兜底头像
    if (!this.avatarUrl) {
      this.avatarUrl = 'https://dummyimage.com/200x200/4a90e2/ffffff&text=Avatar';
    }
  },
  methods: {
    saveProfile() {
      const app = getApp();
      app.globalData = app.globalData || {};
      app.globalData.userProfile = {
        avatarUrl: this.avatarUrl,
        nickname: this.nickname,
        gender: this.gender,
        phone: this.phone,
        authStatus: this.authStatus
      };
      try {
        uni.setStorageSync('userProfile', app.globalData.userProfile);
      } catch (e) {
        console.warn('保存本地缓存失败', e);
      }
    },
    async changeAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: async (res) => {
          if (res.tempFilePaths && res.tempFilePaths.length > 0) {
            const picked = res.tempFilePaths[0];
            this.avatarUrl = await this.convertToBase64(picked);
            this.saveProfile();
            uni.showToast({ title: '头像已更新', icon: 'none' });
          }
        }
      });
    },
    editNickname() {
      uni.showModal({
        title: '修改昵称',
        editable: true,
        placeholderText: this.nickname,
        success: (res) => {
          if (res.confirm && res.content) {
            this.nickname = res.content;
            this.saveProfile();
            uni.showToast({ title: '昵称已更新', icon: 'none' });
          }
        }
      });
    },
    editGender() {
      uni.showActionSheet({
        itemList: ['男', '女', '保密'],
        success: (res) => {
          const map = ['男', '女', '保密'];
          this.gender = map[res.tapIndex];
          this.saveProfile();
        }
      });
    },
    editPhone() {
      uni.showModal({
        title: '修改手机号',
        editable: true,
        placeholderText: this.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2'),
        success: (res) => {
          if (res.confirm && res.content) {
            const val = res.content.trim();
            const valid = /^1\d{10}$/.test(val);
            if (!valid) {
              uni.showToast({ title: '请输入11位手机号', icon: 'none' });
              return;
            }
            this.phone = val;
            this.saveProfile();
            uni.showToast({ title: '手机号已更新', icon: 'none' });
          }
        }
      });
    },
    goRealname() {
      uni.navigateTo({ url: '/pages/settings/realname/realname' });
    },
    convertToBase64(path) {
      return new Promise((resolve) => {
        if (!path) return resolve('');
        // 已经是 dataURL
        if (path.startsWith('data:')) return resolve(path);
        // H5：把 blob/http 转为 base64 持久化
        if (typeof window !== 'undefined') {
          fetch(path)
            .then((r) => r.blob())
            .then((blob) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result || path);
              reader.onerror = () => resolve(path);
              reader.readAsDataURL(blob);
            })
            .catch(() => resolve(path));
        } else {
          // 小程序/APP 直接返回临时路径
          resolve(path);
        }
      });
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
  padding: 0 10rpx;
}

.item {
  height: 86rpx;
  padding: 0 8rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1rpx solid #f0f1f5;
  font-size: 28rpx;
  color: #333;
}

.card .item:last-child {
  border-bottom: none;
}

.avatar-item {
  .avatar {
    width: 72rpx;
    height: 72rpx;
    border-radius: 36rpx;
    background: #f2f2f2;
  }
}

.right {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.desc {
  font-size: 24rpx;
  color: #8f95a3;
}

.warn {
  color: #e74c3c;
}
</style>
 