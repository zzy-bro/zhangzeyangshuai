<template>
  <view class="page">
    <view class="card">
      <view 
        class="item" 
        v-for="addr in addresses" 
        :key="addr.id"
        @click="editAddress(addr.id)"
      >
        <view class="item-content">
          <view class="info">
            <text class="name">{{ addr.name }}</text>
            <text class="phone">{{ formatPhone(addr.phone) }}</text>
            <text v-if="addr.isDefault" class="default-tag">默认</text>
          </view>
          <view class="detail">{{ formatAddress(addr) }}</view>
        </view>
        <view class="item-actions">
          <view class="action-btn edit-btn" @click.stop="editAddress(addr.id)">编辑</view>
          <view class="action-btn delete-btn" @click.stop="deleteAddress(addr.id)">删除</view>
        </view>
      </view>
      <view class="empty" v-if="!addresses.length">暂无地址，点击下方按钮新增地址</view>
    </view>
    <view class="add-btn" @click="addAddress">+ 新增地址</view>
  </view>
</template>

<script>
import { getAllAddresses, deleteAddress as removeAddress } from '@/utils/addressStorage.js';

export default {
  data() {
    return {
      addresses: []
    };
  },
  onShow() {
    this.loadAddresses();
  },
  methods: {
    loadAddresses() {
      this.addresses = getAllAddresses();
    },
    formatPhone(phone) {
      if (!phone) return '';
      if (phone.length === 11) {
        return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
      }
      return phone;
    },
    formatAddress(addr) {
      if (addr.region && addr.detail) {
        return `${addr.region} ${addr.detail}`;
      }
      return addr.detail || addr.region || '';
    },
    addAddress() {
      uni.navigateTo({
        url: '/pages/settings/address/address-edit'
      });
    },
    editAddress(id) {
      uni.navigateTo({
        url: `/pages/settings/address/address-edit?id=${id}`
      });
    },
    deleteAddress(id) {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除这个地址吗？',
        success: (res) => {
          if (res.confirm) {
            const success = removeAddress(id);
            if (success) {
              uni.showToast({
                title: '删除成功',
                icon: 'success'
              });
              this.loadAddresses();
            } else {
              uni.showToast({
                title: '删除失败',
                icon: 'none'
              });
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

.card {
  background: #fff;
  border-radius: 14rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.06);
  padding: 10rpx 16rpx;
}

.item {
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f1f5;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card .item:last-child {
  border-bottom: none;
}

.item-content {
  flex: 1;
}

.info {
  display: flex;
  align-items: center;
  gap: 14rpx;
  font-size: 28rpx;
  color: #333;
}

.name {
  font-weight: 500;
}

.phone {
  font-size: 26rpx;
  color: #666;
}

.default-tag {
  font-size: 20rpx;
  color: #4a90e2;
  background: #e8f4ff;
  padding: 2rpx 8rpx;
  border-radius: 4rpx;
  margin-left: 8rpx;
}

.detail {
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #555;
  line-height: 1.5;
}

.item-actions {
  display: flex;
  gap: 16rpx;
  margin-left: 20rpx;
}

.action-btn {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.edit-btn {
  color: #4a90e2;
  background: #e8f4ff;
}

.delete-btn {
  color: #ff4d4f;
  background: #ffe8e8;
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
 