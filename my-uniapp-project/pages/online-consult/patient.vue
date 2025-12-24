<template>
  <view class="patient-page">
    <!-- 顶部步骤：到第二步 -->
    <view class="step-header">
      <view class="step-item">
        <text class="step-index">1</text>
        <text class="step-text">病情描述</text>
      </view>
      <view class="step-divider"></view>
      <view class="step-item active">
        <text class="step-index">2</text>
        <text class="step-text">你要为谁咨询</text>
      </view>
    </view>

    <!-- 咨询患者 -->
    <view class="section">
      <view class="section-label">咨询患者：</view>
      <view class="patient-cards">
        <view
          v-for="item in patients"
          :key="item.id"
          class="patient-card"
          :class="{ active: item.id === activePatientId }"
          @click="selectPatient(item.id)"
        >
          <view class="patient-name">{{ item.name }}</view>
          <view class="patient-info">{{ item.gender }}｜{{ item.age }}岁</view>
          <view v-if="item.id === activePatientId" class="checked-icon">✔</view>
        </view>

        <!-- 新增患者卡片 -->
        <view class="patient-card add-card" @click="addPatient">
          <text class="add-plus">+</text>
        </view>
      </view>
    </view>

    <!-- 是否就诊 -->
    <view class="section">
      <view class="section-label">是否就该疾病到医院就诊过：</view>
      <view class="bool-buttons">
        <view
          class="bool-btn"
          :class="{ active: hasVisited === true }"
          @click="setVisited(true)"
        >
          是
        </view>
        <view
          class="bool-btn"
          :class="{ active: hasVisited === false }"
          @click="setVisited(false)"
        >
          否
        </view>
      </view>
    </view>

    <!-- 底部提示 + 按钮 -->
    <view class="bottom-fixed">
      <view class="agreement-text">
        点击立即咨询即同意
        <text class="link" @click="openAgreement">《病例隐私协议》</text>
        ，家庭签署
      </view>
      <button class="submit-btn" type="primary" @click="submitConsult">
        立即咨询
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
// #ifdef H5 || MP-WEIXIN || APP-PLUS
declare const getApp: any
// #endif

interface Patient {
  id: number
  name: string
  gender: string
  age: number
}

const patients = ref<Patient[]>([
  { id: 1, name: '王先生', gender: '男', age: 30 },
  { id: 2, name: '李女士', gender: '女', age: 27 }
])

const activePatientId = ref(1)
const hasVisited = ref<boolean | null>(null)

const selectPatient = (id: number) => {
  activePatientId.value = id
}

const addPatient = () => {
  uni.showToast({
    title: '这里可以跳转到新增就诊人页面',
    icon: 'none'
  })
}

const setVisited = (val: boolean) => {
  hasVisited.value = val
}

const openAgreement = () => {
  uni.showToast({
    title: '打开病例隐私协议',
    icon: 'none'
  })
}

const submitConsult = () => {
  if (hasVisited.value === null) {
    uni.showToast({
      title: '请选择是否就诊过',
      icon: 'none'
    })
    return
  }
  // 获取选中的患者信息
  const selectedPatient = patients.value.find(p => p.id === activePatientId.value)
  if (!selectedPatient) {
    uni.showToast({
      title: '请选择咨询患者',
      icon: 'none'
    })
    return
  }
  // 将患者信息存储到全局
  const app = getApp()
  app.globalData = app.globalData || {}
  app.globalData.consultData = app.globalData.consultData || {}
  app.globalData.consultData.patient = selectedPatient
  app.globalData.consultData.hasVisited = hasVisited.value
  // 跳转到咨询会话页面
  uni.navigateTo({
    url: '/pages/online-consult/chat'
  })
}
</script>

<style lang="scss">
.patient-page {
  min-height: 100vh;
  background-color: #f6f7fb;
  padding: 20rpx 30rpx 140rpx;
  box-sizing: border-box;
}

.step-header {
  display: flex;
  align-items: center;
  margin-bottom: 30rpx;

  .step-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    color: #c0c4cc;

    &.active {
      .step-index {
        background-color: #007aff;
        color: #fff;
      }
      .step-text {
        color: #333;
        font-weight: bold;
      }
    }

    .step-index {
      width: 40rpx;
      height: 40rpx;
      line-height: 40rpx;
      text-align: center;
      border-radius: 50%;
      background-color: #e5e5ea;
      margin-bottom: 8rpx;
      font-size: 24rpx;
    }

    .step-text {
      font-size: 26rpx;
    }
  }

  .step-divider {
    flex: 1;
    height: 2rpx;
    margin: 0 20rpx;
    background-color: #e5e5ea;
  }
}

.section {
  margin-bottom: 40rpx;
}

.section-label {
  font-size: 26rpx;
  color: #999;
  margin-bottom: 16rpx;
}

.patient-cards {
  display: flex;
  gap: 20rpx;
}

.patient-card {
  flex: 1;
  min-width: 180rpx;
  padding: 24rpx 20rpx;
  border-radius: 20rpx;
  background-color: #ffffff;
  position: relative;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);

  &.active {
    border: 2rpx solid #007aff;
  }

  .patient-name {
    font-size: 30rpx;
    color: #333;
    margin-bottom: 8rpx;
  }

  .patient-info {
    font-size: 24rpx;
    color: #999;
  }

  .checked-icon {
    position: absolute;
    right: 16rpx;
    bottom: 16rpx;
    width: 36rpx;
    height: 36rpx;
    border-radius: 18rpx;
    background-color: #007aff;
    color: #fff;
    text-align: center;
    line-height: 36rpx;
    font-size: 24rpx;
  }

  &.add-card {
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2rpx dashed #d0d3e2;
    box-shadow: none;

    .add-plus {
      font-size: 48rpx;
      color: #c0c4cc;
    }
  }
}

.bool-buttons {
  display: flex;
  gap: 40rpx;
}

.bool-btn {
  flex: 0 0 150rpx;
  text-align: center;
  padding: 18rpx 0;
  border-radius: 16rpx;
  background-color: #ffffff;
  font-size: 28rpx;
  color: #333;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);

  &.active {
    background-color: #007aff;
    color: #fff;
  }
}

.bottom-fixed {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 40rpx 40rpx;
  background-color: #f6f7fb;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
}

.agreement-text {
  font-size: 20rpx;
  color: #c0c4cc;
  text-align: center;
  margin-bottom: 16rpx;

  .link {
    color: #007aff;
  }
}

.submit-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 44rpx;
  background-color: #007aff;
  font-size: 30rpx;
}
</style>



