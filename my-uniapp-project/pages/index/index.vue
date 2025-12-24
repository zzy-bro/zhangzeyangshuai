<template>
  <view class="container">
    <!-- 顶部状态栏和头部 -->
    <view class="top-header">
      <view class="status-bar">
        <text class="time">12:00</text>
        <view class="status-icons">
          <text>📶</text>
          <text>📶</text>
          <text>🔋</text>
        </view>
      </view>
      <view class="header">
        <view class="location">
          <uni-icons type="location" size="18" color="#333"></uni-icons>
          <text class="location-text">北京</text>
        </view>
        <view class="search-box">
          <uni-icons type="search" size="18" color="#999"></uni-icons>
          <input 
            class="search-input" 
            type="text" 
            placeholder="搜索医院、科室、疾病、医生"
            placeholder-class="placeholder"
          />
        </view>
        <view class="chat-icon">
          <uni-icons type="chatbubbles" size="20" color="#333"></uni-icons>
        </view>
      </view>
    </view>

    <!-- 橙色促销横幅 -->
    <view class="promo-banner">
      <view class="banner-content">
        <view class="banner-text">
          <view class="banner-title">随时随地问医生</view>
          <view class="banner-subtitle">三甲专家 5分钟快速回复</view>
          <view class="banner-desc">互联网医院 24小时在线</view>
        </view>
        <button class="consult-btn" @click="handleConsult">立即咨询</button>
      </view>
      <view class="banner-image">
        <!-- 医生图片占位 -->
        <view class="doctor-placeholder">👩‍⚕️</view>
      </view>
    </view>

    <!-- 服务卡片 -->
    <view class="service-cards">
      <view class="service-card" @click="handleAppointment">
        <view class="card-header">
          <view class="card-title">预约挂号</view>
          <uni-icons type="arrowright" size="16" color="#999"></uni-icons>
        </view>
        <view class="card-subtitle">全国4000+医院</view>
        <view class="card-tag orange">互联网医院</view>
        <view class="card-bg-icon">➕</view>
      </view>
      <view class="service-card" @click="handleOnlineConsult">
        <view class="card-header">
          <view class="card-title">在线问诊</view>
          <uni-icons type="arrowright" size="16" color="#999"></uni-icons>
        </view>
        <view class="card-subtitle">知名专家,5分钟回复</view>
        <view class="card-tag blue">
          <text class="lightning">⚡</text>
          <text>急速</text>
        </view>
        <view class="card-bg-icon">🩺</view>
      </view>
    </view>

    <!-- 热门医院 -->
    <view class="hospital-section">
      <view class="section-header">
        <text class="section-title">热门医院</text>
        <scroll-view class="category-tabs" scroll-x>
          <view class="tab-item" :class="{ active: activeTab === 'all' }" @click="switchTab('all')">热门医院</view>
          <view class="tab-item" :class="{ active: activeTab === 'dental' }" @click="switchTab('dental')">口腔医院</view>
          <view class="tab-item" :class="{ active: activeTab === 'orthopedic' }" @click="switchTab('orthopedic')">骨科医院</view>
          <view class="tab-item" :class="{ active: activeTab === 'gynecology' }" @click="switchTab('gynecology')">妇科医院</view>
          <view class="tab-item" :class="{ active: activeTab === 'children' }" @click="switchTab('children')">儿童医院</view>
        </scroll-view>
      </view>
      <scroll-view class="hospital-scroll" scroll-x>
        <view 
          v-for="hospital in hospitals" 
          :key="hospital.id" 
          class="hospital-card"
          @click="selectHospital(hospital.id)"
        >
          <view class="hospital-image">
            <image :src="hospital.image" mode="aspectFill" class="hospital-img"></image>
            <view class="hospital-badge">三甲</view>
            <view class="hospital-distance">{{ hospital.distance }}</view>
          </view>
          <view class="hospital-info">
            <text class="hospital-name">{{ hospital.name }}</text>
            <text class="hospital-appointments">{{ hospital.appointments }}预约</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 专科专病 -->
    <view class="specialty-section">
      <view class="section-header-row">
        <text class="section-title">专科专病</text>
        <text class="view-more" @click="viewMoreSpecialties">查看更多></text>
      </view>
      <view class="specialty-grid">
        <view 
          v-for="specialty in specialties" 
          :key="specialty.id" 
          class="specialty-item"
          @click="selectSpecialty(specialty.id)"
        >
          <view class="specialty-icon">{{ specialty.icon }}</view>
          <text class="specialty-name">{{ specialty.name }}</text>
        </view>
      </view>
    </view>

  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Hospital {
  id: number
  name: string
  distance: string
  appointments: string
  image: string
}

interface Specialty {
  id: number
  name: string
  icon: string
}

const activeTab = ref('all')

// 医院数据
const hospitals = ref<Hospital[]>([
  { 
    id: 1, 
    name: '北京协和医院', 
    distance: '1.2km',
    appointments: '120万',
    image: '/static/logo.png'
  },
  { 
    id: 2, 
    name: '北京大学第一医院', 
    distance: '2.4km',
    appointments: '80万',
    image: '/static/logo.png'
  },
  { 
    id: 3, 
    name: '解放军301医院', 
    distance: '3.6km',
    appointments: '79万',
    image: '/static/logo.png'
  },
])

// 专科数据
const specialties = ref<Specialty[]>([
  { id: 1, name: '外科', icon: '✂️' },
  { id: 2, name: '内科', icon: '🩺' },
  { id: 3, name: '心脑血管', icon: '❤️' },
  { id: 4, name: '整形科', icon: '📷' },
  { id: 5, name: '皮肤科', icon: '✋' },
  { id: 6, name: '妇科', icon: '👩' },
  { id: 7, name: '儿科', icon: '👶' },
  { id: 8, name: '眼科', icon: '👁️' },
  { id: 9, name: '内分泌科', icon: '➕' },
  { id: 10, name: '药', icon: '💊' },
])

// 切换分类
const switchTab = (tab: string) => {
  activeTab.value = tab
}

// 立即咨询 -> 跳转在线问诊页面
const handleConsult = () => {
  uni.navigateTo({
    url: '/pages/online-consult/index'
  })
}

// 预约挂号
const handleAppointment = () => {
  uni.showToast({
    title: '预约挂号',
    icon: 'none'
  })
}

// 在线问诊 -> 同样跳转在线问诊页面
const handleOnlineConsult = () => {
  uni.navigateTo({
    url: '/pages/online-consult/index'
  })
}

// 选择医院
const selectHospital = (hospitalId: number) => {
  uni.showToast({
    title: '选择医院',
    icon: 'none'
  })
  console.log('选择医院ID:', hospitalId)
}

// 选择专科
const selectSpecialty = (specialtyId: number) => {
  uni.showToast({
    title: '选择专科',
    icon: 'none'
  })
  console.log('选择专科ID:', specialtyId)
}

// 查看更多专科
const viewMoreSpecialties = () => {
  uni.showToast({
    title: '查看更多',
    icon: 'none'
  })
}
</script>

<style lang="scss">
.container {
  background-color: #ffffff;
  min-height: 100vh;
  padding-bottom: 40rpx;
}

// 顶部状态栏和头部
.top-header {
  background: #fff;
  padding-top: var(--status-bar-height, 44px);
  
  .status-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10rpx 30rpx;
    font-size: 24rpx;
    height: 60rpx;
    
    .time {
      font-weight: bold;
      color: #333;
    }
    
    .status-icons {
      display: flex;
      gap: 10rpx;
      color: #333;
    }
  }
  
  .header {
    display: flex;
    align-items: center;
    padding: 20rpx 30rpx;
    gap: 20rpx;
    
    .location {
      display: flex;
      align-items: center;
      gap: 8rpx;
      white-space: nowrap;
      
      .location-text {
        font-size: 28rpx;
        color: #333;
      }
    }
    
    .search-box {
      flex: 1;
      display: flex;
      align-items: center;
      background: #f5f5f5;
      border-radius: 50rpx;
      padding: 16rpx 24rpx;
      gap: 12rpx;
      
      .search-input {
        flex: 1;
        font-size: 26rpx;
        color: #333;
      }
      
      .placeholder {
        color: #999;
      }
    }
    
    .chat-icon {
      padding: 8rpx;
    }
  }
}

// 橙色促销横幅
.promo-banner {
  background: linear-gradient(135deg, #FF8C42, #FFA366);
  margin: 20rpx 30rpx;
  border-radius: 24rpx;
  padding: 40rpx;
  position: relative;
  overflow: hidden;
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  .banner-content {
    flex: 1;
    z-index: 2;
    
    .banner-title {
      font-size: 48rpx;
      font-weight: bold;
      color: #fff;
      margin-bottom: 16rpx;
    }
    
    .banner-subtitle {
      font-size: 28rpx;
      color: #fff;
      margin-bottom: 8rpx;
      opacity: 0.95;
    }
    
    .banner-desc {
      font-size: 24rpx;
      color: #fff;
      margin-bottom: 30rpx;
      opacity: 0.9;
    }
    
    .consult-btn {
      background: rgba(255, 255, 255, 0.3);
      color: #fff;
      border: 2rpx solid #fff;
      border-radius: 50rpx;
      padding: 12rpx 40rpx;
      font-size: 28rpx;
      font-weight: bold;
      width: auto;
      line-height: 1.5;
    }
  }
  
  .banner-image {
    width: 200rpx;
    height: 200rpx;
    position: relative;
    z-index: 1;
    
    .doctor-placeholder {
      font-size: 120rpx;
      opacity: 0.3;
    }
  }
}

// 服务卡片
.service-cards {
  display: flex;
  gap: 20rpx;
  padding: 0 30rpx;
  margin-bottom: 40rpx;
  
  .service-card {
    flex: 1;
    background: #fff;
    border-radius: 20rpx;
    padding: 30rpx;
    position: relative;
    overflow: hidden;
    box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.08);
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12rpx;
      
      .card-title {
        font-size: 32rpx;
        font-weight: bold;
        color: #333;
      }
    }
    
    .card-subtitle {
      font-size: 24rpx;
      color: #666;
      margin-bottom: 16rpx;
    }
    
    .card-tag {
      display: inline-flex;
      align-items: center;
      padding: 6rpx 16rpx;
      border-radius: 20rpx;
      font-size: 20rpx;
      color: #fff;
      
      &.orange {
        background: #FF8C42;
      }
      
      &.blue {
        background: #4A90E2;
        gap: 4rpx;
        
        .lightning {
          font-size: 20rpx;
        }
      }
    }
    
    .card-bg-icon {
      position: absolute;
      right: 20rpx;
      bottom: 20rpx;
      font-size: 80rpx;
      opacity: 0.1;
    }
  }
}

// 热门医院
.hospital-section {
  margin-bottom: 40rpx;
  
  .section-header {
    padding: 0 30rpx 20rpx;
    
    .section-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 20rpx;
      display: block;
    }
    
    .category-tabs {
      white-space: nowrap;
      
      .tab-item {
        display: inline-block;
        padding: 12rpx 24rpx;
        margin-right: 16rpx;
        background: #f5f5f5;
        border-radius: 30rpx;
        font-size: 26rpx;
        color: #666;
        
        &.active {
          background: #4A90E2;
          color: #fff;
          font-weight: bold;
        }
      }
    }
  }
  
  .hospital-scroll {
    white-space: nowrap;
    padding: 0 30rpx;
    
    .hospital-card {
      display: inline-block;
      width: 280rpx;
      margin-right: 20rpx;
      background: #fff;
      border-radius: 16rpx;
      overflow: hidden;
      box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
      
      .hospital-image {
        position: relative;
        width: 100%;
        height: 200rpx;
        background: #f0f0f0;
        
        .hospital-img {
          width: 100%;
          height: 100%;
        }
        
        .hospital-badge {
          position: absolute;
          top: 12rpx;
          left: 12rpx;
          background: rgba(255, 140, 66, 0.9);
          color: #fff;
          font-size: 20rpx;
          padding: 4rpx 12rpx;
          border-radius: 8rpx;
        }
        
        .hospital-distance {
          position: absolute;
          top: 12rpx;
          right: 12rpx;
          background: rgba(0, 0, 0, 0.5);
          color: #fff;
          font-size: 20rpx;
          padding: 4rpx 12rpx;
          border-radius: 8rpx;
        }
      }
      
      .hospital-info {
        padding: 20rpx;
        
        .hospital-name {
          display: block;
          font-size: 28rpx;
          font-weight: bold;
          color: #333;
          margin-bottom: 8rpx;
        }
        
        .hospital-appointments {
          display: block;
          font-size: 24rpx;
          color: #999;
        }
      }
    }
  }
}

// 专科专病
.specialty-section {
  padding: 0 30rpx 40rpx;
  
  .section-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
    
    .section-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #333;
    }
    
    .view-more {
      font-size: 26rpx;
      color: #999;
    }
  }
  
  .specialty-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 24rpx;
    
    .specialty-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12rpx;
      
      .specialty-icon {
        font-size: 48rpx;
        width: 80rpx;
        height: 80rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #f8f9fa;
        border-radius: 16rpx;
      }
      
      .specialty-name {
        font-size: 24rpx;
        color: #333;
        text-align: center;
      }
    }
  }
}

</style>
