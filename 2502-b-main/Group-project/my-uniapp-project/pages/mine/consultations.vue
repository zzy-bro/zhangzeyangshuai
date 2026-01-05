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
            <text class="patient-name">{{ consultation.patientInfo?.name || '未知患者' }}</text>
            <text class="patient-details">{{ consultation.patientInfo?.gender || '' }}{{ consultation.patientInfo?.gender && consultation.patientInfo?.age ? ' | ' : '' }}{{ consultation.patientInfo?.age || '' }}{{ consultation.patientInfo?.age ? '岁' : '' }}</text>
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
            <text class="count-text">{{ consultation.messageCount || consultation.messages?.length || 0 }} 条消息</text>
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
import { getAllConsultations, formatTime, saveConsultation } from '@/utils/consultationStorage.js'
import { getUserInfo } from '@/utils/auth.js'
import request from '@/utils/request.js'

export default {
  components: {
    ThemeToggle
  },
  data() {
    return {
      consultations: [],
      loading: false,
      currentUserInfo: null,
      currentUserProfile: null
    }
  },
  computed: {
    // 获取当前用户显示名称
    currentUserDisplayName() {
      if (this.currentUserInfo) {
        return this.currentUserInfo.username || this.currentUserInfo.phone || this.currentUserInfo.name || '前台账号信息'
      }
      return '前台账号信息'
    },
    // 获取当前用户性别和年龄
    currentUserDetails() {
      const gender = (this.currentUserProfile?.gender || this.currentUserInfo?.gender || '').trim()
      const age = (this.currentUserProfile?.age || this.currentUserInfo?.age || '').toString().trim()
      if (gender || age) {
        return `${gender}${gender && age ? ' | ' : ''}${age}${age ? '岁' : ''}`
      }
      return ''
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
    // 加载用户数据
    loadUserData() {
      try {
        this.currentUserInfo = getUserInfo()
        
        // 获取用户资料（包含性别等信息）
        const app = getApp && getApp()
        if (app && app.globalData && app.globalData.userProfile) {
          this.currentUserProfile = app.globalData.userProfile
        } else {
          // 尝试从本地存储读取
          const userProfile = uni.getStorageSync('userProfile')
          if (userProfile) {
            this.currentUserProfile = typeof userProfile === 'string' ? JSON.parse(userProfile) : userProfile
          }
        }
      } catch (e) {
        console.warn('加载用户数据失败:', e)
      }
    },
    
    // 加载咨询记录（从后端同步最新数据）
    async loadConsultations() {
      this.loading = true
      try {
        // 获取当前用户信息（从多个来源尝试）
        const app = getApp && getApp()
        let userInfo = getUserInfo() || (app && app.globalData && app.globalData.userInfo) || uni.getStorageSync('userInfo') || {}
        if (typeof userInfo === 'string') {
          try {
            userInfo = JSON.parse(userInfo)
          } catch (e) {
            userInfo = {}
          }
        }
        const patientId = userInfo?.id || userInfo?._id || userInfo?.userId || userInfo?.username
        
        // 1. 先从后端获取最新的咨询记录
        
        if (patientId) {
          try {
            console.log('🔄 从后端同步咨询记录，患者ID:', patientId)
            const response = await request({
              url: `/chat/patient-consultations?patientId=${patientId}`,
              method: 'GET'
            })
            
            if (response.success && response.data && response.data.length > 0) {
              console.log('✅ 从后端获取到', response.data.length, '条咨询记录')
              
              // 将后端数据同步到本地存储
              response.data.forEach(consultation => {
                // 转换后端数据格式为本地存储格式
                const localConsultation = {
                  id: consultation._id || consultation.id,
                  patientId: consultation.patientId,
                  doctorId: consultation.doctorId,
                  patientInfo: consultation.patientInfo,
                  symptomDescription: consultation.symptomDescription,
                  symptomImages: consultation.symptomImages || [],
                  messageCount: consultation.messageCount || 0,
                  lastMessage: consultation.lastMessage,
                  lastMessageTime: consultation.lastMessageTime ? new Date(consultation.lastMessageTime).getTime() : Date.now(),
                  createdAt: consultation.createdAt ? new Date(consultation.createdAt).getTime() : Date.now(),
                  updatedAt: consultation.updatedAt ? new Date(consultation.updatedAt).getTime() : Date.now(),
                  messages: [] // 消息列表在查看详情时再加载
                }
                
                // 保存到本地存储（会自动合并，使用当前用户ID）
                saveConsultation(localConsultation, patientId)
              })
              
              console.log('✅ 后端数据已同步到本地存储')
            } else {
              console.log('ℹ️ 后端没有咨询记录')
            }
          } catch (apiError) {
            console.error('❌ 从后端同步咨询记录失败:', apiError)
            // 即使后端同步失败，也继续使用本地数据
          }
        } else {
          console.warn('⚠️ 无法获取患者ID，跳过后端同步')
        }
        
        // 2. 从本地存储读取当前用户的咨询记录（包括刚同步的）
        // 使用当前登录用户的ID，确保只读取当前用户的记录
        const allConsultations = getAllConsultations(patientId)
        
        // 按患者姓名分组：同一个患者姓名使用同一个咨询页面
        const patientNameMap = new Map()
        
        allConsultations.forEach(consultation => {
          const patientInfo = consultation.patientInfo || {}
          const patientName = patientInfo.name || '未知患者'
          
          // 使用患者姓名作为key（同一患者姓名使用同一个咨询页面）
          if (!patientNameMap.has(patientName)) {
            // 如果还没有这个患者的记录，直接添加
            patientNameMap.set(patientName, consultation)
          } else {
            // 如果已存在，比较更新时间，保留最新的
            const existing = patientNameMap.get(patientName)
            const existingTime = existing.updatedAt || existing.createdAt || existing.lastMessageTime || 0
            const newTime = consultation.updatedAt || consultation.createdAt || consultation.lastMessageTime || 0
            
            if (newTime > existingTime) {
              patientNameMap.set(patientName, consultation)
            }
          }
        })
        
        // 转换为数组并按更新时间排序（最新的在前面）
        this.consultations = Array.from(patientNameMap.values())
          .sort((a, b) => {
            const timeA = a.updatedAt || a.createdAt || a.lastMessageTime || 0
            const timeB = b.updatedAt || b.createdAt || b.lastMessageTime || 0
            return timeB - timeA // 最新的在前面
          })
        
        console.log('✅ 加载咨询记录:', this.consultations.length, '（去重后）')
      } catch (error) {
        console.error('❌ 加载咨询记录失败:', error)
        this.consultations = []
      } finally {
        this.loading = false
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
        doctorId: consultation.doctorId,
        patientId: consultation.patientId || consultation.patientInfo?.id,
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