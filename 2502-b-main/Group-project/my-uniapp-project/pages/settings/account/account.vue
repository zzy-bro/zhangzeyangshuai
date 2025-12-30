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
      // 默认手机号为空：非手机号登录时不显示演示号码
      phone: ''
    };
  },
  computed: {
    phoneDesc() {
      return this.phone ? this.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '未绑定';
    }
  },
  onShow() {
    const app = getApp();
    app.globalData = app.globalData || {};

    // 当前登录用户信息（来自后端/数据库）
    const userInfo = app.globalData.userInfo || uni.getStorageSync('userInfo') || {};

    // 优先从本地存储读取 userProfile，用于头像、昵称等可编辑资料
    let profile = {};
    try {
      const cached = uni.getStorageSync('userProfile');
      if (cached && Object.keys(cached).length > 0) {
        profile = cached;
        app.globalData.userProfile = profile;
      }
    } catch (e) {
      console.warn('读取本地存储失败:', e);
    }

    // 如果本地没有，再从全局数据里兜底
    if (!profile || Object.keys(profile).length === 0) {
      profile = app.globalData.userProfile || {};
    }
    
    // 更新页面数据
    this.avatarUrl = profile.avatarUrl || this.avatarUrl;
    this.nickname = profile.nickname || this.nickname;
    this.gender = profile.gender || this.gender;
    // 手机号优先使用后端返回的 phone 字段，其次使用本地 profile 中的记录，否则为空
    this.phone = userInfo.phone || profile.phone || '';
    this.authStatus = profile.authStatus || this.authStatus;
    
    // 兜底头像
    if (!this.avatarUrl || this.avatarUrl === '/static/logo.png') {
      this.avatarUrl = 'https://dummyimage.com/200x200/4a90e2/ffffff&text=Avatar';
    }
    
    console.log('📋 账号设置页面已加载:', {
      authStatus: this.authStatus,
      nickname: this.nickname
    });
  },
  methods: {
    async saveProfile() {
      const app = getApp();
      app.globalData = app.globalData || {};
      
      // 保留已有的认证信息（如果存在）
      const existingProfile = app.globalData.userProfile || {};

      // 合并更新当前用户的资料（本地状态）
      const mergedProfile = {
        ...existingProfile, // 保留已有数据（如 realname, idCard）
        avatarUrl: this.avatarUrl,
        nickname: this.nickname,
        gender: this.gender,
        phone: this.phone,
        authStatus: this.authStatus || existingProfile.authStatus || '未认证'
      };

      app.globalData.userProfile = mergedProfile;

      // 1. 先调用后端接口持久化到数据库
      try {
        const { request } = require('@/utils/api.js');
        const res = await request({
          url: '/auth/me',
          method: 'PUT',
          data: {
            avatarUrl: this.avatarUrl,
            nickname: this.nickname,
            gender: this.gender,
            phone: this.phone
          },
          showLoading: true
        });

        if (!res || !res.success) {
          throw new Error(res?.message || '保存到服务器失败');
        }

        // 同步服务器返回的最新用户数据
        const updated = res.data || {};
        app.globalData.userInfo = {
          ...(app.globalData.userInfo || {}),
          avatarUrl: updated.avatarUrl,
          nickname: updated.nickname,
          gender: updated.gender,
          phone: updated.phone
        };

        uni.setStorageSync('userInfo', app.globalData.userInfo);

        uni.showToast({
          title: '已保存到云端',
          icon: 'success'
        });
      } catch (error) {
        console.error('❌ 保存到服务器失败:', error);
        uni.showToast({
          title: error.message || '保存到服务器失败',
          icon: 'none'
        });
      }

      // 2. 本地按用户ID缓存一份，方便离线显示
      try {
        const userInfo = app.globalData.userInfo || uni.getStorageSync('userInfo') || {};
        const userId = userInfo.id || userInfo._id || userInfo.userId || userInfo.username || 'anonymous';

        const allProfiles = uni.getStorageSync('userProfilesById') || {};
        allProfiles[userId] = mergedProfile;

        uni.setStorageSync('userProfilesById', allProfiles);
        uni.setStorageSync('currentUserId', userId);

        // 兼容旧逻辑：同时保存当前用户的 userProfile
        uni.setStorageSync('userProfile', mergedProfile);

        console.log('✅ 用户资料已按用户ID保存(本地 + 数据库):', userId);
      } catch (e) {
        console.error('❌ 保存本地缓存失败:', e);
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
 