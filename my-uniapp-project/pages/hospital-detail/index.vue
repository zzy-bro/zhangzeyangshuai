<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="top-header">
      <uni-icons type="left" size="24" color="#333" @click="navigateBack"></uni-icons>
      <text class="nav-title">医院详情页</text>
      <uni-icons type="star" size="24" color="#333" @click="toggleFavorite"></uni-icons>
    </view>

    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <uni-icons type="spinner" size="36" color="#4a90e2" animation="spin"></uni-icons>
      <text class="loading-text">加载中...</text>
    </view>
    
    <!-- 错误状态 -->
    <view v-else-if="error" class="error-container">
      <uni-icons type="closeempty" size="64" color="#ff4d4f"></uni-icons>
      <text class="error-text">{{ error }}</text>
      <button class="retry-btn" @click="fetchHospitalDetail">重新加载</button>
    </view>
    
    <!-- 医院详情内容 -->
    <view v-else-if="hospital" class="hospital-detail">
      <!-- 医院基本信息 -->
      <view class="hospital-basic">
        <view class="hospital-header-section">
          <view class="hospital-image">
            <image :src="hospitalImage" mode="aspectFill" class="hospital-img"></image>
          </view>
          
          <view class="hospital-info-main">
            <text class="hospital-name">{{ hospital.name }}</text>
            
            <view class="hospital-tags">
              <view class="tag level-tag">{{ hospital.level }}</view>
              <view class="tag type-tag">综合医院</view>
              <view class="tag insurance-tag">非定点医保</view>
            </view>
            
            <view class="hospital-rank">
              <view class="rank-item">
                <text class="rank-label">综合排名</text>
                <text class="rank-value">第一</text>
              </view>
              
              <view class="department-tags">
                <text class="department-tag" v-for="(dept, index) in hospital.departments.slice(0, 3)" :key="index">
                  {{ dept }}
                </text>
              </view>
            </view>
          </view>
        </view>
        
        <!-- 导航标签栏 -->
        <view class="nav-tabs">
          <view 
            v-for="tab in navTabs" 
            :key="tab.key" 
            class="tab-item" 
            :class="{ active: activeTab === tab.key }" 
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </view>
        </view>
      </view>
      
      <!-- 内容区域 -->
      <view class="content-area">
        <!-- 就医服务 -->
        <view v-if="activeTab === 'service'" class="service-section">
          <view class="service-cards">
              <view class="service-card" @click="navigateToAppointment">
                <view class="service-icon appointment"></view>
                <text class="service-title">门诊挂号</text>
                <text class="service-desc">门诊号源在线预约</text>
              </view>
              
              <view class="service-card" @click="navigateToAppointment">
                <view class="service-icon internet"></view>
                <text class="service-title">互联网预约</text>
                <text class="service-desc">足不出户在线问诊</text>
              </view>
              
              <view class="service-card" @click="navigateToAppointment">
                <view class="service-icon guide"></view>
                <text class="service-title">智能导诊</text>
                <text class="service-desc">症状自测精准导医</text>
              </view>
            </view>
        </view>
        
        <!-- 重点科室 -->
        <view v-if="activeTab === 'departments'" class="departments-section">
          <view class="section-header-row">
            <text class="section-title">重点科室</text>
            <text class="view-more" @click="viewAllDepartments">查看更多 ></text>
          </view>
          
          <view class="departments-grid">
            <view 
              v-for="(dept, index) in hospital.departments" 
              :key="index" 
              class="department-item"
              @click="selectDepartment(dept)"
            >
              {{ dept }}
            </view>
          </view>
        </view>
        
        <!-- 患者评价 -->
        <view v-if="activeTab === 'comments'" class="comments-section">
          <text class="section-placeholder">患者评价内容</text>
        </view>
        
        <!-- 交通指南 -->
        <view v-if="activeTab === 'transport'" class="transport-section">
          <!-- 高德地图组件 -->
          <view class="map-container">
            <view id="hospitalMap" class="hospital-map"></view>
          </view>
          <!-- 交通信息 -->
          <view class="transport-info">
            <view class="info-item">
              <uni-icons type="phone" size="18" color="#4a90e2"></uni-icons>
              <text class="info-label">医院电话：</text>
              <text class="info-value">{{ hospital.phone || '暂无电话' }}</text>
            </view>
            <view class="info-item">
              <uni-icons type="location" size="18" color="#4a90e2"></uni-icons>
              <text class="info-label">医院地址：</text>
              <text class="info-value">{{ hospital.address }}</text>
            </view>
            <view class="info-item">
              <uni-icons type="navigate" size="18" color="#4a90e2"></uni-icons>
              <text class="info-label">交通路线：</text>
              <text class="info-value">公交：可乘坐1、5、10路公交车到医院站下车；地铁：可乘坐2号线到医院站A出口出站</text>
            </view>
          </view>
        </view>
        
        <!-- 医院简介 -->
        <view v-if="activeTab === 'intro'" class="intro-section">
          <text class="section-placeholder">医院简介内容</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { getHospitalDetail } from '../../services/amap'

interface Hospital {
  id: number
  name: string
  level: string
  address: string
  distance: string
  isInternet: boolean
  departments: string[]
  image: string
  longitude: string
  latitude: string
  phone: string
  businessArea: string
  rating: string
  cost: string
  photos?: Array<{
    url: string
    title: string
  }>
}

interface NavTab {
  key: string
  label: string
}

// 页面参数
const pages = getCurrentPages()
const currentPage = pages[pages.length - 1]
const query = currentPage.options as any

// 状态管理
const loading = ref<boolean>(true)
const error = ref<string>('')
const isFavorite = ref<boolean>(false)
const hospital = ref<Hospital | null>(null)
const hospitalDetail = ref<any>(null)

// 地图标记
const markers = computed(() => {
  if (hospital.value && hospital.value.longitude && hospital.value.latitude) {
    return [{
      id: 1,
      longitude: parseFloat(hospital.value.longitude),
      latitude: parseFloat(hospital.value.latitude),
      title: hospital.value.name,
      iconPath: '/static/hospital/hospital.png',
      width: 40,
      height: 40,
      callout: {
        content: hospital.value.name,
        color: '#333',
        fontSize: 14,
        borderRadius: 4,
        padding: 8,
        bgColor: '#fff',
        display: 'BYCLICK'
      }
    }]
  }
  return []
})

// 导航标签
const activeTab = ref<string>('service')
const navTabs: NavTab[] = [
  { key: 'service', label: '就医服务' },
  { key: 'departments', label: '重点科室' },
  { key: 'comments', label: '患者评价' },
  { key: 'transport', label: '交通指南' },
  { key: 'intro', label: '医院简介' }
]

// 计算医院图片
const hospitalImage = computed(() => {
  if (hospital.value && hospital.value.image) {
    return hospital.value.image
  }
  return '/static/hospital/hospital.png'
})

// 获取医院详情
const fetchHospitalDetail = async () => {
  loading.value = true
  error.value = ''
  
  try {
    // 从URL参数构建医院基本信息
    if (query.name) {
      const hospitalName = decodeURIComponent(query.name || '')
      const hospitalAddress = decodeURIComponent(query.address || '')
      
      // 使用高德地图API搜索医院的详细信息
      const searchParams = {
        key: 'aab8394f9ad4c8088514c3a844880440',
        keywords: hospitalName,
        city: '北京',
        offset: 1,
        extensions: 'all'
      }
      
      const response = await uni.request({
        url: 'https://restapi.amap.com/v3/place/text',
        method: 'GET',
        data: searchParams
      })
      
      let longitude = '116.397428'
      let latitude = '39.90923'
      
      if (response.statusCode === 200 && response.data.status === '1' && response.data.pois && response.data.pois.length > 0) {
        const poi = response.data.pois[0]
        if (poi.location) {
          const [lng, lat] = poi.location.split(',')
          longitude = lng
          latitude = lat
        }
      }
      
      hospital.value = {
        id: Date.now(),
        name: hospitalName,
        level: decodeURIComponent(query.level || '未知'),
        address: hospitalAddress,
        distance: '0m',
        isInternet: false,
        departments: [
          '内科', '口腔科', '普外科', '特需内分泌科', 
          '眼科', '特需心血管内科', '耳鼻喉科', '整形外科',
          '妇科', '特需妇科'
        ],
        image: decodeURIComponent(query.image || '/static/hospital/hospital.png'),
        longitude: longitude,
        latitude: latitude,
        phone: decodeURIComponent(query.phone || '010-58266699;010-58269911'),
        businessArea: '',
        rating: '',
        cost: ''
      }
    }
  } catch (err) {
    error.value = '获取医院详情失败，请重试'
    console.error('获取医院详情失败:', err)
  } finally {
    loading.value = false
  }
}

// 返回上一页
const navigateBack = () => {
  uni.navigateBack()
}

// 切换收藏状态
const toggleFavorite = () => {
  isFavorite.value = !isFavorite.value
  uni.showToast({
    title: isFavorite.value ? '已收藏' : '已取消收藏',
    icon: 'success'
  })
}

// 切换标签
const switchTab = (tabKey: string) => {
  activeTab.value = tabKey
}

// 查看更多科室
const viewAllDepartments = () => {
  uni.showToast({
    title: '查看更多科室功能开发中',
    icon: 'none'
  })
}

// 选择科室
const selectDepartment = (department: string) => {
  uni.showToast({
    title: `选择了${department}`,
    icon: 'none'
  })
}

// 初始化高德地图
const initMap = () => {
  console.log('开始初始化地图...')
  
  // 检查是否在浏览器环境中
  if (typeof window === 'undefined') {
    console.log('不在浏览器环境中，跳过地图初始化')
    return
  }
  
  // 检查高德地图API是否加载成功
  if (typeof window.AMap === 'undefined') {
    console.log('高德地图API未加载成功')
    // 尝试手动加载高德地图API
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.src = 'https://webapi.amap.com/maps?v=1.4.15&key=aab8394f9ad4c8088514c3a844880440'
    script.onload = () => {
      console.log('手动加载高德地图API成功')
      initMapAfterLoad()
    }
    script.onerror = () => {
      console.log('手动加载高德地图API失败')
    }
    document.head.appendChild(script)
  } else {
    console.log('高德地图API已加载成功')
    initMapAfterLoad()
  }
}

// 地图API加载成功后初始化地图
const initMapAfterLoad = () => {
  // 使用setTimeout确保DOM已经完全渲染
  setTimeout(() => {
    console.log('查找地图容器元素...')
    const containerElement = document.getElementById('hospitalMap')
    console.log('地图容器元素:', containerElement)
    
    if (containerElement) {
      // 确保地图容器有明确的尺寸
      const rect = containerElement.getBoundingClientRect()
      console.log('地图容器尺寸:', rect.width, 'x', rect.height)
      
      if (hospital.value) {
        console.log('医院信息:', hospital.value)
        
        // 定义地图中心点和缩放级别
        const center = [
          parseFloat(hospital.value.longitude) || 116.397428,
          parseFloat(hospital.value.latitude) || 39.90923
        ]
        const zoom = 16
        
        console.log('地图中心点:', center)
        console.log('地图缩放级别:', zoom)
        
        try {
          // 创建一个标准的div元素作为地图容器
          const mapDiv = document.createElement('div')
          mapDiv.style.width = '100%'
          mapDiv.style.height = '100%'
          mapDiv.style.position = 'absolute'
          mapDiv.style.top = '0'
          mapDiv.style.left = '0'
          
          // 将新创建的div元素添加到原容器中
          containerElement.innerHTML = ''
          containerElement.appendChild(mapDiv)
          
          console.log('创建了标准div作为地图容器:', mapDiv)
          
          // 创建地图实例
          const map = new window.AMap.Map(mapDiv, {
            center: center,
            zoom: zoom,
            resizeEnable: true,
            viewMode: '2D',
            lang: 'zh_cn'
          })
          
          console.log('地图实例创建成功:', map)
          
          // 监听地图加载完成事件
          map.on('complete', () => {
            console.log('地图加载完成')
          })
          
          // 监听地图加载失败事件
          map.on('error', (err) => {
            console.log('地图加载失败:', err)
          })
          
          // 添加标记
          const marker = new window.AMap.Marker({
            position: center,
            title: hospital.value.name,
            map: map
          })
          
          console.log('地图标记创建成功:', marker)
          
          // 添加信息窗口
          const infoWindow = new window.AMap.InfoWindow({
            content: `<h3>${hospital.value.name}</h3><p>${hospital.value.address}</p>`,
            offset: new window.AMap.Pixel(0, -30)
          })
          
          console.log('信息窗口创建成功:', infoWindow)
          
          // 点击标记显示信息窗口
          marker.on('click', () => {
            infoWindow.open(map, marker.getPosition())
          })
          
          // 自动适配地图显示范围
          map.setFitView([marker])
          
        } catch (error) {
          console.log('地图初始化异常:', error)
        }
      } else {
        console.log('医院信息为空')
      }
    } else {
      console.log('未找到地图容器元素')
    }
  }, 500) // 增加延迟时间，确保DOM已经完全渲染
}

// 跳转到预约挂号页面
const navigateToAppointment = () => {
  if (hospital.value) {
    uni.navigateTo({
      url: `/pages/appointment/index?name=${encodeURIComponent(hospital.value.name)}&level=${encodeURIComponent(hospital.value.level)}&address=${encodeURIComponent(hospital.value.address)}`
    })
  }
}

// 监听activeTab变化，当切换到交通指南时初始化地图
watch(activeTab, (newTab) => {
  if (newTab === 'transport') {
    // 延迟一下，确保DOM已经渲染完成
    setTimeout(() => {
      initMap()
    }, 100)
  }
})

// 页面加载时获取医院详情
onMounted(() => {
  fetchHospitalDetail()
})
</script>

<style lang="scss">
.container {
  background-color: #f5f5f5;
  min-height: 100vh;
}

// 顶部导航栏
.top-header {
  background: #fff;
  padding-top: var(--status-bar-height, 44px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .nav-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
  }
}

// 加载状态
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
  gap: 20rpx;
  
  .loading-text {
    font-size: 28rpx;
    color: #999;
  }
}

// 错误状态
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
  gap: 20rpx;
  
  .error-text {
    font-size: 28rpx;
    color: #ff4d4f;
  }
  
  .retry-btn {
    margin-top: 20rpx;
    background-color: #4a90e2;
    color: #fff;
    border: none;
    border-radius: 50rpx;
    padding: 16rpx 40rpx;
    font-size: 28rpx;
  }
}

// 医院详情
.hospital-detail {
  background: #fff;
}

// 医院基本信息
.hospital-basic {
  background: #fff;
  margin-bottom: 20rpx;
  
  // 医院头部区域
  .hospital-header-section {
    display: flex;
    padding: 20rpx;
    gap: 20rpx;
    align-items: flex-start;
    
    .hospital-image {
      width: 160rpx;
      height: 160rpx;
      border-radius: 12rpx;
      overflow: hidden;
      flex-shrink: 0;
      
      .hospital-img {
        width: 100%;
        height: 100%;
      }
    }
    
    .hospital-info-main {
      flex: 1;
      min-width: 0;
      
      .hospital-name {
        font-size: 32rpx;
        font-weight: bold;
        color: #333;
        display: block;
        margin-bottom: 12rpx;
      }
      
      .hospital-tags {
        display: flex;
        gap: 10rpx;
        margin-bottom: 12rpx;
        flex-wrap: wrap;
        
        .tag {
          padding: 6rpx 16rpx;
          border-radius: 16rpx;
          font-size: 22rpx;
          color: #fff;
          
          &.level-tag {
            background: #ff7d00;
          }
          
          &.type-tag {
            background: #4a90e2;
          }
          
          &.insurance-tag {
            background: #999;
          }
        }
      }
      
      .hospital-rank {
        display: flex;
        flex-direction: column;
        gap: 8rpx;
        
        .rank-item {
          display: flex;
          align-items: center;
          gap: 8rpx;
          
          .rank-label {
            font-size: 22rpx;
            color: #999;
          }
          
          .rank-value {
            font-size: 22rpx;
            color: #ff4d4f;
            font-weight: bold;
          }
        }
        
        .department-tags {
          display: flex;
          gap: 10rpx;
          flex-wrap: wrap;
          
          .department-tag {
            font-size: 22rpx;
            color: #666;
            background: #f5f5f5;
            padding: 4rpx 12rpx;
            border-radius: 12rpx;
          }
        }
      }
    }
  }
  
  // 导航标签栏
  .nav-tabs {
    display: flex;
    background: #fff;
    border-bottom: 1rpx solid #eee;
    padding: 0 20rpx;
    
    .tab-item {
      flex-shrink: 0;
      padding: 24rpx 15rpx;
      font-size: 28rpx;
      color: #333;
      position: relative;
      margin-right: 40rpx;
      
      &.active {
        color: #4a90e2;
        font-weight: bold;
        
        &::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 4rpx;
          background: #4a90e2;
          border-radius: 2rpx;
        }
      }
    }
  }
}

// 内容区域
.content-area {
  background: #fff;
  padding: 20rpx;
}

// 就医服务区域
.service-section {
  .service-cards {
    display: flex;
    gap: 20rpx;
    justify-content: space-between;
    
    .service-card {
      flex: 1;
      background: linear-gradient(135deg, #e8f4fc 0%, #f0f9ff 100%);
      padding: 30rpx 20rpx;
      border-radius: 16rpx;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12rpx;
      
      .service-icon {
        width: 80rpx;
        height: 80rpx;
        border-radius: 50%;
        margin-bottom: 8rpx;
        
        &.appointment {
          background: #4a90e2;
        }
        
        &.internet {
          background: #52c41a;
        }
        
        &.guide {
          background: #faad14;
        }
      }
      
      .service-title {
        font-size: 28rpx;
        font-weight: bold;
        color: #333;
      }
      
      .service-desc {
        font-size: 22rpx;
        color: #666;
        text-align: center;
      }
    }
  }
}

// 重点科室区域
.departments-section {
  margin-top: 30rpx;
  
  .section-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
    
    .section-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
    }
    
    .view-more {
      font-size: 24rpx;
      color: #4a90e2;
    }
  }
  
  .departments-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16rpx;
    
    .department-item {
      background: #f5f5f5;
      color: #666;
      font-size: 26rpx;
      padding: 20rpx;
      border-radius: 12rpx;
      text-align: center;
      
      &:active {
        background: #e8e8e8;
      }
    }
  }
}

// 交通指南区域
.transport-section {
  .map-container {
    width: 100%;
    height: 400rpx;
    margin-bottom: 20rpx;
    border-radius: 12rpx;
    overflow: hidden;
    background-color: #f0f0f0;
    border: 1rpx solid #ddd;
  }
  
  .hospital-map {
    width: 100%;
    height: 100%;
    position: relative;
    z-index: 1;
  }
  
  .transport-info {
    padding: 20rpx;
    background: #f5f5f5;
    border-radius: 12rpx;
    
    .info-item {
      display: flex;
      align-items: flex-start;
      gap: 10rpx;
      margin-bottom: 16rpx;
      font-size: 24rpx;
      
      &:last-child {
        margin-bottom: 0;
      }
    }
    
    .info-label {
      color: #666;
      flex-shrink: 0;
    }
    
    .info-value {
      color: #333;
      flex: 1;
      line-height: 1.5;
    }
  }
}

// 占位符样式
.section-placeholder {
  display: block;
  text-align: center;
  color: #999;
  font-size: 28rpx;
  padding: 80rpx 0;
}
</style>