<template>
  <view class="page">
    <view class="header">
      <text class="page-title">我的咨询</text>
    </view>
    
    <!-- 咨询记录列表 -->
    <view v-if="consultations.length > 0" class="consultation-list">
      <view 
        v-for="consultation in consultations" 
        :key="consultation.id"
        class="consultation-item"
        @click="viewConsultation(consultation)"
      >
        <view class="consultation-header">
          <view class="patient-info-row">
            <text class="patient-name">{{ consultation.patientInfo?.name || '患者' }}</text>
            <text class="patient-details">{{ consultation.patientInfo?.gender || '' }} | {{ consultation.patientInfo?.age || '' }}岁</text>
          </view>
          <text class="consultation-time">{{ formatTime(consultation.updatedAt || consultation.createdAt) }}</text>
        </view>
        
        <view class="consultation-content">
          <text class="symptom-preview" v-if="consultation.symptomDescription">
            {{ consultation.symptomDescription.length > 50 
              ? consultation.symptomDescription.substring(0, 50) + '...' 
              : consultation.symptomDescription }}
          </text>
          <text class="no-symptom" v-else>暂无症状描述</text>
        </view>
        
        <view class="consultation-footer">
          <view class="message-count">
            <text class="count-text">{{ consultation.messages?.length || 0 }} 条消息</text>
          </view>
          <view class="image-count" v-if="consultation.symptomImages && consultation.symptomImages.length > 0">
            <text class="image-icon">📷</text>
            <text class="count-text">{{ consultation.symptomImages.length }}</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 空状态 -->
    <view v-else class="empty-state">
      <text class="empty-icon">💬</text>
      <text class="empty-text">暂无咨询记录</text>
      <text class="empty-tip">开始一次新的咨询吧</text>
    </view>
    
    <!-- 主题切换按钮 -->
    <ThemeToggle />
  </view>
</template>

<script>
import ThemeToggle from '@/components/ThemeToggle.vue'
import { getAllConsultations, formatTime } from '@/utils/consultationStorage.js'

export default {
  components: {
    ThemeToggle
  },
  data() {
    return {
      consultations: []
    }
  },
  onShow() {
    // 页面显示时重新加载记录
    this.loadConsultations()
  },
  mounted() {
    // 页面加载时加载记录
    this.loadConsultations()
  },
  methods: {
    // 加载咨询记录
    loadConsultations() {
      try {
        this.consultations = getAllConsultations()
        console.log('✅ 加载咨询记录:', this.consultations.length)
      } catch (error) {
        console.error('❌ 加载咨询记录失败:', error)
        this.consultations = []
      }
    },
    
    // 格式化时间
    formatTime(timestamp) {
      return formatTime(timestamp)
    },
    
    // 查看咨询详情
    viewConsultation(consultation) {
      // 将咨询数据存储到全局，然后跳转到聊天页面
      // @ts-ignore
      const app = getApp()
      if (!app.globalData) {
        app.globalData = {}
      }
      
      // 恢复咨询数据
      app.globalData.consultData = {
        description: consultation.symptomDescription,
        patient: consultation.patientInfo,
        files: consultation.symptomImages || [],
        consultationId: consultation.id,
        messages: consultation.messages || []
      }
      
      // 跳转到聊天页面
      uni.navigateTo({
        url: '/pages/online-consult/chat'
      })
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background-color: var(--bg-color);
  padding-bottom: 100rpx;
  transition: background-color 0.3s ease;
}

.header {
  padding: 30rpx 30rpx 20rpx;
  background-color: var(--bg-color);
  transition: background-color 0.3s ease;
}

.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: var(--text-color);
  transition: color 0.3s ease;
}

.consultation-list {
  padding: 0 30rpx;
}

.consultation-item {
  background-color: var(--card-bg);
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
  
  &:active {
    opacity: 0.8;
  }
}

.consultation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.patient-info-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.patient-name {
  font-size: 32rpx;
  font-weight: 600;
  color: var(--text-color);
  transition: color 0.3s ease;
}

.patient-details {
  font-size: 26rpx;
  color: var(--text-color-secondary);
  transition: color 0.3s ease;
}

.consultation-time {
  font-size: 24rpx;
  color: var(--text-color-tertiary);
  transition: color 0.3s ease;
}

.consultation-content {
  margin-bottom: 20rpx;
}

.symptom-preview {
  font-size: 28rpx;
  color: var(--text-color-secondary);
  line-height: 1.6;
  transition: color 0.3s ease;
}

.no-symptom {
  font-size: 28rpx;
  color: var(--text-color-tertiary);
  font-style: italic;
  transition: color 0.3s ease;
}

.consultation-footer {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.message-count,
.image-count {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.count-text {
  font-size: 24rpx;
  color: var(--text-color-tertiary);
  transition: color 0.3s ease;
}

.image-icon {
  font-size: 24rpx;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 30rpx;
  text-align: center;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 30rpx;
  opacity: 0.5;
}

.empty-text {
  font-size: 32rpx;
  color: var(--text-color-secondary);
  margin-bottom: 16rpx;
  transition: color 0.3s ease;
}

.empty-tip {
  font-size: 26rpx;
  color: var(--text-color-tertiary);
  transition: color 0.3s ease;
}
</style>