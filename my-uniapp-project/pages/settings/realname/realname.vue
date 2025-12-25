<template>
  <view class="page">
    <!-- 认证成功页面 -->
    <view v-if="authed" class="success-page">
      <!-- 用户信息区域 -->
      <view class="user-section">
        <image class="avatar" :src="avatarUrl" mode="aspectFill"></image>
        <text class="username">{{ username }}</text>
      </view>

      <!-- 认证成功卡片 -->
      <view class="success-card">
        <view class="success-title">实名认证成功</view>
        <view class="info-item">
          <text class="info-label">真实姓名</text>
          <text class="info-value">{{ realnameMasked }}</text>
        </view>
        <view class="info-item">
          <text class="info-label">证件类型</text>
          <text class="info-value">居民身份证</text>
        </view>
        <view class="info-item">
          <text class="info-label">证件号码</text>
          <text class="info-value">{{ idCardMasked }}</text>
        </view>
      </view>

      <!-- 操作提示 -->
      <view class="tips-section">
        <view class="tip-item">
          <text class="tip-text">若实名人非账号实际使用人请</text>
          <text class="tip-link" @click="changeRealname">变更实名</text>
        </view>
        <view class="tip-item">
          <text class="tip-text">若在公安机关变更了姓名/证件号请</text>
          <text class="tip-link" @click="updateRealname">更新实名</text>
        </view>
      </view>
    </view>

    <!-- 认证表单页面 -->
    <view v-else class="card">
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
      <view class="btn" @click="startAuth" :class="{ 'btn-disabled': loading }">
        {{ loading ? '认证中...' : '提交认证' }}
      </view>
    </view>
  </view>
</template>

<script>
import { verifyIdCard } from '@/api/idcard.js';

export default {
  data() {
    return {
      realname: '',
      idCard: '',
      authed: false,
      loading: false,
      username: '',
      avatarUrl: '/static/logo.png' // 默认头像，可以从用户信息中获取
    };
  },
  onShow() {
    // 从本地存储和全局数据加载已认证信息
    const app = getApp();
    
    try {
      // 优先从本地存储读取（最可靠）
      let stored = {};
      try {
        stored = uni.getStorageSync('userProfile') || {};
      } catch (e) {
        console.warn('读取本地存储失败，使用全局数据:', e);
      }
      
      // 如果本地存储没有，尝试从全局数据读取
      if (!stored || Object.keys(stored).length === 0) {
        stored = (app.globalData && app.globalData.userProfile) || {};
      }
      
      // 同步到全局数据
      if (stored && Object.keys(stored).length > 0) {
        app.globalData = app.globalData || {};
        app.globalData.userProfile = stored;
      }
      
      // 加载认证信息
      if (stored.realname) {
        this.realname = stored.realname;
        this.idCard = stored.idCard || '';
        this.authed = stored.authStatus === '已认证';
      } else {
        this.authed = false;
      }
      
      // 加载用户基本信息
      const userInfo = app.globalData.userInfo || stored;
      this.username = userInfo.username || userInfo.nickname || stored.nickname || '用户';
      this.avatarUrl = userInfo.avatar || stored.avatarUrl || '/static/logo.png';
      
      console.log('📋 已加载用户资料:', {
        authed: this.authed,
        realname: this.realname ? '已设置' : '未设置',
        idCard: this.idCard ? '已设置' : '未设置'
      });
    } catch (e) {
      console.error('❌ 加载用户信息失败:', e);
      // 失败时使用默认值
      this.authed = false;
    }
  },
  computed: {
    idCardMasked() {
      if (!this.idCard) return '';
      // 格式：1****************5（只显示首尾）
      return this.idCard.charAt(0) + '*'.repeat(this.idCard.length - 2) + this.idCard.charAt(this.idCard.length - 1);
    },
    realnameMasked() {
      if (!this.realname) return '';
      // 格式：**埔（只显示最后一个字）
      if (this.realname.length === 1) return '*';
      if (this.realname.length === 2) return '*' + this.realname.slice(-1);
      return '*'.repeat(this.realname.length - 1) + this.realname.slice(-1);
    }
  },
  methods: {
    async startAuth() {
      // 防止重复提交
      if (this.loading) return;

      // 表单验证
      if (!this.realname.trim()) {
        uni.showToast({ title: '请输入姓名', icon: 'none' });
        return;
      }
      const id = this.idCard.trim().toUpperCase();
      const valid = /^[1-9]\d{16}[\dXx]$/.test(id);
      if (!valid) {
        uni.showToast({ title: '身份证号格式不正确', icon: 'none' });
        return;
      }

      this.loading = true;

      try {
        // 调用后端API进行实名认证
        const res = await verifyIdCard(this.realname.trim(), id);

        if (res.success && res.verified) {
          // 认证成功，保存到本地和全局
          const app = getApp();
          app.globalData = app.globalData || {};
          
          // 确保 userProfile 对象存在
          if (!app.globalData.userProfile) {
            app.globalData.userProfile = {};
          }
          
          // 更新认证信息
          app.globalData.userProfile.realname = this.realname.trim();
          app.globalData.userProfile.idCard = id;
          app.globalData.userProfile.authStatus = '已认证';
          app.globalData.userProfile.authTime = new Date().getTime(); // 记录认证时间

          // 持久化保存到本地存储
          try {
            uni.setStorageSync('userProfile', app.globalData.userProfile);
            console.log('✅ 认证信息已保存到本地存储');
          } catch (e) {
            console.error('❌ 保存用户信息失败:', e);
            // 如果存储失败，尝试清理后重试
            try {
              uni.removeStorageSync('userProfile');
              uni.setStorageSync('userProfile', app.globalData.userProfile);
            } catch (retryError) {
              console.error('❌ 重试保存也失败:', retryError);
            }
          }

          // 更新页面状态
          this.realname = this.realname.trim();
          this.idCard = id;
          this.authed = true;
          
          uni.showToast({ 
            title: '认证成功', 
            icon: 'success',
            duration: 2000
          });
          // 不自动返回，让用户查看成功页面
        } else {
          // 认证失败（后端已处理错误提示）
          this.authed = false;
        }
      } catch (error) {
        // 错误已在request.js中统一处理，这里只做状态重置
        console.error('认证失败:', error);
        this.authed = false;
      } finally {
        this.loading = false;
      }
    },
    changeRealname() {
      // 变更实名 - 清除认证状态，重新认证
      uni.showModal({
        title: '变更实名',
        content: '确定要变更实名信息吗？变更后需要重新认证。',
        success: (res) => {
          if (res.confirm) {
            this.authed = false;
            this.realname = '';
            this.idCard = '';
            const app = getApp();
            const profile = app.globalData.userProfile || {};
            profile.authStatus = '未认证';
            app.globalData.userProfile = profile;
            try {
              uni.setStorageSync('userProfile', profile);
            } catch (e) {
              console.error('保存用户信息失败:', e);
            }
          }
        }
      });
    },
    updateRealname() {
      // 更新实名 - 清除认证状态，重新认证
      uni.showModal({
        title: '更新实名',
        content: '确定要更新实名信息吗？更新后需要重新认证。',
        success: (res) => {
          if (res.confirm) {
            this.authed = false;
            this.realname = '';
            this.idCard = '';
            const app = getApp();
            const profile = app.globalData.userProfile || {};
            profile.authStatus = '未认证';
            app.globalData.userProfile = profile;
            try {
              uni.setStorageSync('userProfile', profile);
            } catch (e) {
              console.error('保存用户信息失败:', e);
            }
          }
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

/* 认证成功页面样式 */
.success-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 36rpx;
}

.user-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 40rpx;
  margin-top: 40rpx;
  width: 100%;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 60rpx;
  background: #f0f0f0;
  margin-bottom: 20rpx;
}

.username {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
}

.success-card {
  width: 100%;
  background: #f8f9fa;
  border-radius: 14rpx;
  padding: 30rpx 24rpx;
  margin-bottom: 40rpx;
  box-sizing: border-box;
}

.success-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #333;
  text-align: center;
  margin-bottom: 30rpx;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #e5e5e5;
  
  &:last-child {
    border-bottom: none;
  }
}

.info-label {
  font-size: 28rpx;
  color: #666;
}

.info-value {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.tips-section {
  width: 100%;
  padding: 0;
  box-sizing: border-box;
}

.tip-item {
  font-size: 26rpx;
  color: #666;
  line-height: 1.8;
  margin-bottom: 20rpx;
  text-align: center;
}

.tip-text {
  color: #666;
}

.tip-link {
  color: #4a90e2;
  text-decoration: underline;
}

/* 认证表单页面样式 */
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
  
  &.btn-disabled {
    opacity: 0.6;
    pointer-events: none;
  }
}
</style>
 