<template>
	<view class="container">
    <!-- 顶部状态栏和头部 -->
    <view class="top-header">
      <view class="header">
        <view class="location" @click="switchCity">
          <uni-icons type="location" size="18" color="#333"></uni-icons>
          <text class="location-text">{{ currentCity }}</text>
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
      <view class="service-card" @click="handleServiceClick('department')">
        <view class="card-header">
          <text class="card-title">专科专病</text>
          <text class="card-tag blue">
            <uni-icons type="lightning" size="14" color="#fff"></uni-icons>
            5000+科室
          </text>
        </view>
        <text class="card-subtitle">权威专科医生在线诊疗</text>
        <text class="card-bg-icon">🏥</text>
      </view>
      <view class="service-card" @click="handleServiceClick('doctor')">
        <view class="card-header">
          <text class="card-title">找医生</text>
          <text class="card-tag orange">10万+医生</text>
        </view>
        <text class="card-subtitle">权威专家 专业诊疗</text>
        <text class="card-bg-icon">👨‍⚕️</text>
      </view>
      <view class="service-card" @click="handleServiceClick('appointment')">
        <view class="card-header">
          <text class="card-title">预约挂号</text>
          <text class="card-tag blue">
            <uni-icons type="lightning" size="14" color="#fff"></uni-icons>
            500+医院
          </text>
        </view>
        <text class="card-subtitle">快速预约 轻松就医</text>
        <text class="card-bg-icon">📅</text>
      </view>
    </view>

    <!-- 热门医院 -->
    <view class="hospital-section">
      <view class="section-header">
        <text class="section-title">热门医院</text>
        <view class="category-tabs">
          <view 
            class="tab-item" 
            :class="{ active: activeTab === 'all' }" 
            @click="activeTab = 'all'"
          >
            全部
          </view>
          <view 
            class="tab-item" 
            :class="{ active: activeTab === 'comprehensive' }" 
            @click="activeTab = 'comprehensive'"
          >
            综合医院
          </view>
          <view 
            class="tab-item" 
            :class="{ active: activeTab === 'children' }" 
            @click="activeTab = 'children'"
          >
            儿童医院
          </view>
          <view 
            class="tab-item" 
            :class="{ active: activeTab === 'women' }" 
            @click="activeTab = 'women'"
          >
            妇产医院
          </view>
          <view 
            class="tab-item" 
            :class="{ active: activeTab === 'orthopedics' }" 
            @click="activeTab = 'orthopedics'"
          >
            骨科医院
          </view>
        </view>
      </view>
      <scroll-view class="hospital-scroll" scroll-x show-scrollbar="false">
        <view 
          class="hospital-card" 
          v-for="hospital in hospitals" 
          :key="hospital.id"
          @click="navigateToHospitalDetail(hospital)"
        >
          <view class="hospital-image">
            <image :src="hospital.image" mode="aspectFill" class="hospital-img"></image>
            <view class="hospital-badge">三甲</view>
            <view class="hospital-distance">{{ hospital.distance }}</view>
          </view>
          <view class="hospital-info">
            <text class="hospital-name">{{ hospital.name }}</text>
            <text class="hospital-appointments">{{ hospital.appointments }}人预约</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 专科专病 -->
    <view class="specialty-section">
      <view class="section-header-row">
        <text class="section-title">专科专病</text>
        <text class="view-more">查看更多</text>
      </view>
      <view class="specialty-grid">
        <view 
          class="specialty-item" 
          v-for="specialty in specialties" 
          :key="specialty.id"
          @click="navigateToSpecialtyDetail(specialty)"
        >
          <text class="specialty-icon">{{ specialty.icon }}</text>
          <text class="specialty-name">{{ specialty.name }}</text>
        </view>
      </view>
    </view>

    <!-- 严选专家 -->
    <view class="doctor-section">
      <view class="doctor-tabs">
        <scroll-view class="tabs-scroll" scroll-x show-scrollbar="false">
          <view 
            class="doctor-tab-item" 
            :class="{ active: activeDoctorTab === 'selected' }" 
            @click="activeDoctorTab = 'selected'"
          >
            精选专家
          </view>
          <view 
            class="doctor-tab-item" 
            :class="{ active: activeDoctorTab === 'recommended' }" 
            @click="activeDoctorTab = 'recommended'"
          >
            推荐专家
          </view>
          <view 
            class="doctor-tab-item" 
            :class="{ active: activeDoctorTab === 'popular' }" 
            @click="activeDoctorTab = 'popular'"
          >
            热门专家
          </view>
          <view 
            class="doctor-tab-item" 
            :class="{ active: activeDoctorTab === 'all' }" 
            @click="activeDoctorTab = 'all'"
          >
            全部专家
          </view>
        </scroll-view>
      </view>
      <scroll-view class="doctor-list" scroll-y>
        <view 
          class="doctor-card" 
          v-for="doctor in doctors" 
          :key="doctor.id"
        >
          <view class="doctor-avatar">
            <image :src="doctor.avatar" mode="aspectFill" class="avatar-img"></image>
          </view>
          <button class="appointment-btn" @click="handleAppointment(doctor)">立即预约</button>
          <view class="doctor-info">
            <view class="doctor-name-row">
              <text class="doctor-name">{{ doctor.name }}</text>
              <text class="doctor-title">{{ doctor.title }}</text>
            </view>
            <text class="doctor-hospital">{{ doctor.hospital }}</text>
            <text class="doctor-department">{{ doctor.department }}</text>
            <view class="doctor-specialties">
              <text class="specialties-label">擅长：</text>
              <text class="specialties-text">{{ doctor.specialties }}</text>
            </view>
            <view class="doctor-actions">
              <view class="action-item">
                <uni-icons type="star" size="16" color="#FF8C42"></uni-icons>
                <text class="action-text">预约挂号</text>
              </view>
              <view class="action-item">
                <uni-icons type="chatbox" size="16" color="#4A90E2"></uni-icons>
                <text class="action-text">在线咨询</text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 医说 -->
    <view class="medical-talk-section">
      <view class="section-header-row">
        <text class="section-title">医说</text>
        <text class="view-more">查看更多</text>
      </view>
      <view class="article-list">
        <view 
          class="article-card" 
          v-for="article in articles" 
          :key="article.id"
        >
          <view class="article-content">
            <text class="article-title">{{ article.title }}</text>
            <text class="article-subtitle">{{ article.subtitle }}</text>
            <view class="article-meta">
              <text class="read-count">{{ article.readCount }}阅读</text>
              <text class="article-date">{{ article.date }}</text>
            </view>
          </view>
          <view class="article-image">
            <image :src="article.image" mode="aspectFill" class="article-img"></image>
          </view>
        </view>
      </view>
    </view>

<!-- 主题切换按钮 -->
    <ThemeToggle />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
// @ts-ignore
import ThemeToggle from '@/components/ThemeToggle.vue'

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

interface Doctor {
  id: number
  name: string
  title: string
  hospital: string
  department: string
  specialties: string
  avatar: string
}

interface Article {
  id: number
  title: string
  subtitle: string
  readCount: string
  date: string
  image: string
}

const activeTab = ref('all')
const activeDoctorTab = ref('selected')
// 当前城市
const currentCity = ref('北京')

// 模拟医院数据
const hospitals = ref<Hospital[]>([
  {
    id: 1,
    name: '北京协和医院',
    distance: '2.5km',
    appointments: '2580',
    image: 'https://example.com/hospital1.jpg'
  },
  {
    id: 2,
    name: '北京积水潭医院',
    distance: '3.8km',
    appointments: '1950',
    image: 'https://example.com/hospital2.jpg'
  },
  {
    id: 3,
    name: '北京儿童医院',
    distance: '5.2km',
    appointments: '3240',
    image: 'https://example.com/hospital3.jpg'
  }
])

// 模拟专科数据
const specialties = ref<Specialty[]>([
  { id: 1, name: '内科', icon: '🫀' },
  { id: 2, name: '外科', icon: '💉' },
  { id: 3, name: '儿科', icon: '👶' },
  { id: 4, name: '妇产科', icon: '👩‍🍼' },
  { id: 5, name: '眼科', icon: '👁️' },
  { id: 6, name: '口腔科', icon: '🦷' },
  { id: 7, name: '皮肤科', icon: '🩹' },
  { id: 8, name: '骨科', icon: '🦴' },
  { id: 9, name: '神经内科', icon: '🧠' },
  { id: 10, name: '心血管内科', icon: '❤️' }
])

// 模拟医生数据
const doctors = ref<Doctor[]>([
  {
    id: 1,
    name: '张医生',
    title: '主任医师',
    hospital: '北京协和医院',
    department: '内科',
    specialties: '心血管疾病、高血压、冠心病',
    avatar: 'https://example.com/doctor1.jpg'
  },
  {
    id: 2,
    name: '李医生',
    title: '副主任医师',
    hospital: '北京积水潭医院',
    department: '骨科',
    specialties: '骨折、关节炎、脊柱疾病',
    avatar: 'https://example.com/doctor2.jpg'
  },
  {
    id: 3,
    name: '王医生',
    title: '主治医师',
    hospital: '北京儿童医院',
    department: '儿科',
    specialties: '小儿感冒、发热、腹泻',
    avatar: 'https://example.com/doctor3.jpg'
  }
])

// 模拟医说文章数据
const articles = ref<Article[]>([
  {
    id: 1,
    title: '如何预防高血压',
    subtitle: '专家教你科学预防高血压',
    readCount: '1.2万',
    date: '2023-10-15',
    image: 'https://example.com/article1.jpg'
  },
  {
    id: 2,
    title: '儿童感冒用药指南',
    subtitle: '家长必看的儿童用药知识',
    readCount: '8.5千',
    date: '2023-10-10',
    image: 'https://example.com/article2.jpg'
  }
])

// 切换城市
const switchCity = () => {
  try {
    uni.navigateTo({
      url: '/pages/city/index?city=' + encodeURIComponent(currentCity.value),
      fail: (err) => {
        console.error('页面跳转失败:', err)
        uni.showToast({
          title: '页面跳转失败，请重新运行项目',
          icon: 'none',
          duration: 2000
        })
      }
    })
  } catch (error) {
    console.error('跳转异常:', error)
    uni.showToast({
      title: '页面跳转异常',
      icon: 'none'
    })
  }
}

// 搜索处理
const handleSearch = () => {
  uni.showToast({
    title: '搜索功能开发中',
    icon: 'none'
  })
}

// 服务点击处理
const handleServiceClick = (serviceType: string) => {
  uni.showToast({
    title: `${serviceType}功能开发中`,
    icon: 'none'
  })
}

// 咨询处理
const handleConsult = () => {
  uni.showToast({
    title: '咨询功能开发中',
    icon: 'none'
  })
}

// 跳转到医院详情页
const navigateToHospitalDetail = (hospital: Hospital) => {
  try {
    uni.navigateTo({
      url: `/pages/hospital-detail/index?name=${encodeURIComponent(hospital.name)}&distance=${encodeURIComponent(hospital.distance)}`,
      fail: (err) => {
        console.error('页面跳转失败:', err)
        uni.showToast({
          title: '页面跳转失败，请重新运行项目',
          icon: 'none',
          duration: 2000
        })
      }
    })
  } catch (error) {
    console.error('跳转异常:', error)
    uni.showToast({
      title: '页面跳转异常',
      icon: 'none'
    })
  }
}

// 跳转到专科详情页
const navigateToSpecialtyDetail = (specialty: Specialty) => {
  try {
    uni.navigateTo({
      url: `/pages/specialty-hospital/index?specialty=${encodeURIComponent(specialty.name)}`,
      fail: (err) => {
        console.error('页面跳转失败:', err)
        uni.showToast({
          title: '页面跳转失败，请重新运行项目',
          icon: 'none',
          duration: 2000
        })
      }
    })
  } catch (error) {
    console.error('跳转异常:', error)
    uni.showToast({
      title: '页面跳转异常',
      icon: 'none'
    })
  }
}

// 预约处理
const handleAppointment = (doctor: Doctor) => {
  uni.showToast({
    title: '预约功能开发中',
    icon: 'none'
  })
}

// 读取城市信息
const loadCity = () => {
  const savedCity = uni.getStorageSync('currentCity')
  if (savedCity) {
    currentCity.value = savedCity
  }
}

// 页面加载时读取保存的城市和获取医院数据
onMounted(() => {
  loadCity()
})
// 使用事件总线监听城市变化（实时更新）
// @ts-ignore
if (typeof uni !== 'undefined' && uni.$on) {
  // @ts-ignore
  uni.$on('cityChanged', (cityName: string) => {
    currentCity.value = cityName
    uni.setStorageSync('currentCity', cityName)
  })
}

// 更新城市
const updateCity = (cityName: string) => {
  currentCity.value = cityName
  uni.setStorageSync('currentCity', cityName)
}

// 页面显示时自动刷新城市（从城市选择页返回时会触发）
// uni-app 会自动识别 onShow 生命周期钩子
// @ts-ignore
function onShow() {
  loadCity()
}

// 页面加载时读取保存的城市
onMounted(() => {
  loadCity()
})
</script>

<style>
/* 基础容器样式 */
.container {
  background-color: var(--bg-color, #f5f5f5);
  min-height: 100vh;
}

/* 顶部状态栏和头部 */
.top-header {
  background: var(--card-bg, #fff);
  box-shadow: 0 2rpx 10rpx var(--shadow-color, rgba(0, 0, 0, 0.05));
  padding-top: var(--status-bar-height, 44px);
  transition: background-color 0.3s ease;
}

.top-header .header {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  box-sizing: border-box;
  gap: 20rpx;
}

.top-header .header .location {
  display: flex;
  align-items: center;
  gap: 8rpx;
  white-space: nowrap;
}

.top-header .header .location .location-text {
  font-size: 28rpx;
  color: var(--text-color, #333);
  transition: color 0.3s ease;
}

.top-header .header .search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: var(--bg-color, #f5f5f5);
  border-radius: 50rpx;
  padding: 16rpx 24rpx;
  gap: 12rpx;
  transition: background-color 0.3s ease;
}

.top-header .header .search-box .search-input {
  flex: 1;
  font-size: 26rpx;
  color: var(--text-color, #333);
  transition: color 0.3s ease;
}

.top-header .header .search-box .placeholder {
  color: var(--text-color-tertiary, #999);
}

.top-header .header .chat-icon {
  padding: 8rpx;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30rpx;
  height: 44rpx;
  font-size: 20rpx;
  color: var(--text-color, #333);
}

.time {
  font-size: 22rpx;
}

.status-icons {
  display: flex;
  gap: 8rpx;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx;
  gap: 20rpx;
}

.location {
  display: flex;
  align-items: center;
  gap: 8rpx;
  white-space: nowrap;
}

.location-text {
  font-size: 28rpx;
  color: var(--text-color, #333);
  font-weight: bold;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: var(--bg-color, #f5f5f5);
  border-radius: 50rpx;
  padding: 16rpx 24rpx;
  gap: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 26rpx;
  color: var(--text-color, #333);
}

.placeholder {
  color: var(--text-color-tertiary, #999);
}

.chat-icon {
  padding: 8rpx;
}

/* 橙色促销横幅 */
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
}

.banner-content {
  flex: 1;
  z-index: 2;
}

.banner-text {
  margin-bottom: 20rpx;
}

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

.banner-image {
  width: 200rpx;
  height: 200rpx;
  position: relative;
  z-index: 1;
}

.doctor-placeholder {
  font-size: 120rpx;
  opacity: 0.3;
}

/* 服务卡片 */
.service-cards {
  display: flex;
  gap: 20rpx;
  padding: 0 30rpx;
  box-sizing: border-box;
  margin-bottom: 40rpx;
}

.service-card {
  flex: 1;
  background: var(--card-bg, #fff);
  border-radius: 20rpx;
  padding: 30rpx;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx var(--shadow-color, rgba(0, 0, 0, 0.08));
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.card-title {
  font-size: 32rpx;
  font-weight: bold;
  color: var(--text-color, #333);
}

.card-subtitle {
  font-size: 24rpx;
  color: var(--text-color-secondary, #666);
  margin-bottom: 16rpx;
}

.card-tag {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 16rpx;
  border-radius: 20rpx;
  font-size: 20rpx;
  color: #fff;
}

.card-tag.orange {
  background: #FF8C42;
}

.card-tag.blue {
  background: #4A90E2;
  gap: 4rpx;
}

.card-bg-icon {
  position: absolute;
  right: 20rpx;
  bottom: 20rpx;
  font-size: 80rpx;
  opacity: 0.1;
}

/* 热门医院 */
.hospital-section {
  margin-bottom: 40rpx;
}

.section-header {
  padding: 0 30rpx 20rpx;
  box-sizing: border-box;
}

.section-title {
  font-size: 36rpx;
  font-weight: bold;
  color: var(--text-color, #333);
  margin-bottom: 20rpx;
  display: block;
}

.category-tabs {
  white-space: nowrap;
}

.category-tabs::-webkit-scrollbar {
  display: none;
}

.tab-item {
  display: inline-block;
  padding: 12rpx 24rpx;
  margin-right: 16rpx;
  background: var(--bg-color, #f5f5f5);
  border-radius: 30rpx;
  font-size: 26rpx;
  color: var(--text-color-secondary, #666);
}

.tab-item.active {
  background: var(--primary-color, #4A90E2);
  color: #fff;
  font-weight: bold;
}

.hospital-scroll {
  white-space: nowrap;
  padding: 0 30rpx;
  box-sizing: border-box;
}

.hospital-scroll::-webkit-scrollbar {
  display: none;
}

.hospital-card {
  display: inline-block;
  width: 280rpx;
  margin-right: 20rpx;
  background: var(--card-bg, #fff);
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx var(--shadow-color, rgba(0, 0, 0, 0.08));
}

.hospital-image {
  position: relative;
  width: 100%;
  height: 200rpx;
  background: #f0f0f0;
}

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

.hospital-info {
  padding: 20rpx;
}

.hospital-name {
  display: block;
  font-size: 28rpx;
  font-weight: bold;
  color: var(--text-color, #333);
  margin-bottom: 8rpx;
}

.hospital-appointments {
  display: block;
  font-size: 24rpx;
  color: var(--text-color-tertiary, #999);
}

/* 专科专病 */
.specialty-section {
  padding: 0 30rpx 40rpx;
}

.section-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.view-more {
  font-size: 26rpx;
  color: var(--text-color-tertiary, #999);
}

.specialty-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 24rpx;
}

.specialty-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.specialty-icon {
  font-size: 48rpx;
  width: 80rpx;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-color, #f8f9fa);
  border-radius: 16rpx;
}

.specialty-name {
  font-size: 24rpx;
  color: var(--text-color, #333);
  text-align: center;
}

/* 严选专家 */
.doctor-section {
  background-color: var(--bg-color, #f5f5f5);
  padding: 30rpx 0 40rpx;
}

.doctor-tabs {
  padding: 0 30rpx 20rpx;
  box-sizing: border-box;
}

.tabs-scroll {
  white-space: nowrap;
}

.tabs-scroll::-webkit-scrollbar {
  display: none;
}

.doctor-tab-item {
  display: inline-block;
  padding: 12rpx 24rpx;
  margin-right: 16rpx;
  background: var(--card-bg, #fff);
  border-radius: 30rpx;
  font-size: 26rpx;
  color: var(--text-color-secondary, #666);
  white-space: nowrap;
}

.doctor-tab-item.active {
  background: var(--primary-color, #4a90e2);
  color: #fff;
  font-weight: bold;
}

.doctor-list {
  padding: 0 30rpx;
  box-sizing: border-box;
}

.doctor-card {
  background: var(--card-bg, #fff);
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  position: relative;
  display: flex;
}

.doctor-avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 24rpx;
  flex-shrink: 0;
  background: #f0f0f0;
}

.avatar-img {
  width: 100%;
  height: 100%;
}

.appointment-btn {
  position: absolute;
  top: 30rpx;
  right: 30rpx;
  background: #4a90e2;
  color: #fff;
  border: none;
  border-radius: 30rpx;
  padding: 8rpx 24rpx;
  font-size: 24rpx;
  line-height: 1.5;
  width: auto;
  height: auto;
}

.appointment-btn::after {
  border: none;
}

.doctor-info {
  flex: 1;
  min-width: 0;
}

.doctor-name-row {
  display: flex;
  align-items: baseline;
  margin-bottom: 8rpx;
}

.doctor-name {
  font-size: 32rpx;
  font-weight: bold;
  color: var(--text-color, #333);
  margin-right: 12rpx;
}

.doctor-title {
  font-size: 24rpx;
  color: var(--text-color-secondary, #666);
}

.doctor-hospital {
  font-size: 26rpx;
  color: var(--text-color, #333);
  margin-bottom: 4rpx;
}

.doctor-department {
  font-size: 24rpx;
  color: var(--text-color-secondary, #666);
  margin-bottom: 12rpx;
}

.doctor-specialties {
  font-size: 24rpx;
  color: var(--text-color-secondary, #666);
  margin-bottom: 16rpx;
  line-height: 1.5;
}

.specialties-label {
  color: var(--text-color-secondary, #666);
}

.specialties-text {
  color: var(--text-color, #333);
}

.doctor-actions {
  display: flex;
  gap: 24rpx;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.action-text {
  font-size: 24rpx;
  color: var(--primary-color, #4a90e2);
}

/* 医说 */
.medical-talk-section {
  padding: 40rpx 30rpx;
  background-color: var(--card-bg, #fff);
}

.article-list {
  margin-bottom: 20rpx;
}

.article-card {
  background: var(--card-bg, #fff);
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  display: flex;
  box-shadow: 0 2rpx 8rpx var(--shadow-color, rgba(0, 0, 0, 0.05));
}

.article-content {
  flex: 1;
  min-width: 0;
  margin-right: 20rpx;
}

.article-title {
  font-size: 30rpx;
  font-weight: bold;
  color: var(--text-color, #333);
  line-height: 1.5;
  margin-bottom: 12rpx;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.article-subtitle {
  font-size: 24rpx;
  color: var(--text-color-tertiary, #999);
  line-height: 1.5;
  margin-bottom: 16rpx;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  line-clamp: 1;
  overflow: hidden;
}

.article-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.read-count {
  font-size: 22rpx;
  color: var(--text-color-tertiary, #999);
}

.article-date {
  font-size: 22rpx;
  color: var(--text-color-tertiary, #999);
}

.article-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  overflow: hidden;
  flex-shrink: 0;
  background: #f0f0f0;
}

.article-img {
  width: 100%;
  height: 100%;
}
</style>