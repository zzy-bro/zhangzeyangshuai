<template>
  <view class="chat-page">
    <!-- 顶部状态栏 -->
    <view class="status-bar">
      <text class="time">12:00</text>
      <view class="status-icons">
        <text>📶</text>
        <text>📶</text>
        <text>🔋</text>
      </view>
    </view>

    <!-- 蓝色头部 -->
    <view class="header-blue">
      <view class="header-content">
        <view class="back-btn" @click="goBack">
          <uni-icons type="left" size="20" color="#fff"></uni-icons>
        </view>
        <view class="header-center">
          <text class="header-title">在线咨询中</text>
          <text class="header-subtitle">咨询时间结束前可不限次数向医生提问</text>
        </view>
        <view class="header-time">
          <text class="time-text">剩余咨询时间 24小时</text>
        </view>
      </view>
    </view>

    <!-- 聊天内容区域 -->
    <scroll-view class="chat-content" scroll-y>
      <!-- 患者信息和症状描述卡片（右侧，自己发送） -->
      <view class="message-wrapper patient-wrapper">
        <view class="message-card patient-card">
          <view class="patient-header">
            <view class="patient-avatar">👤</view>
            <text class="patient-info">{{ patientInfo.name }} {{ patientInfo.gender }} | {{ patientInfo.age }}岁</text>
          </view>
          <view class="symptom-section">
            <text class="symptom-label">症状描述:</text>
            <text class="symptom-text">{{ symptomDescription }}</text>
          </view>
          <view class="symptom-images" v-if="symptomImages.length > 0">
            <view
              v-for="(img, index) in symptomImages"
              :key="index"
              class="image-item"
              @click="previewImage(index)"
            >
              <image :src="img.thumb || img.path || img" mode="aspectFill" class="symptom-img"></image>
              <view v-if="img.type === 'video'" class="video-badge">视频</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 医生回复卡片（左侧，对方发送） -->
      <view class="message-wrapper doctor-wrapper">
        <view class="doctor-avatar">👨‍⚕️</view>
        <view class="message-card doctor-card">
          <view class="doctor-text">
            <text class="doctor-greeting">您好,您提交的疾病描述已收到</text>
            <text class="doctor-advice">根据您的描述我建议您采取一下治疗方案:</text>
            <text class="doctor-plan">1.XXXXXXXXXXXXX</text>
            <text class="doctor-plan">2.XXXXXXXXXXXXX</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部输入区域 -->
    <view class="input-area">
      <input
        v-model="inputText"
        class="chat-input"
        placeholder="输入..."
        placeholder-class="input-placeholder"
      />
      <button class="send-btn" @click="sendMessage">发送</button>
    </view>

    <!-- 视频预览弹窗 -->
    <view v-if="showVideoPreview" class="video-preview-modal" @click="closeVideoPreview">
      <view class="video-preview-content" @click.stop>
        <view class="video-preview-header">
          <text class="video-preview-title">视频预览</text>
          <view class="video-close-btn" @click="closeVideoPreview">×</view>
        </view>
        <video
          :src="currentVideoPath"
          class="video-player"
          controls
          :autoplay="false"
          :show-center-play-btn="true"
          :show-play-btn="true"
          :enable-play-gesture="true"
          @error="handleVideoError"
          :poster="currentVideoThumb"
          :enable-progress-gesture="true"
          object-fit="contain"
        >
          <source :src="currentVideoPath" type="video/mp4" />
        </video>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
// #ifdef H5 || MP-WEIXIN || APP-PLUS
declare const getApp: any
// #endif

interface PatientInfo {
  name: string
  gender: string
  age: number
}

const patientInfo = ref<PatientInfo>({
  name: '王先生',
  gender: '男',
  age: 30
})

const symptomDescription = ref('')
const symptomImages = ref<any[]>([])
const inputText = ref('')
const showVideoPreview = ref(false)
const currentVideoPath = ref('')
const currentVideoThumb = ref('')

onMounted(() => {
  // 从全局数据获取病情描述和文件
  const app = getApp && getApp()
  const consultData = app?.globalData?.consultData
  if (!consultData) {
    uni.showToast({ title: '未找到咨询数据', icon: 'none' })
    return
  }
  // 设置病情描述
  if (consultData.description) {
    symptomDescription.value = consultData.description
  }
  // 设置患者信息
  if (consultData.patient) {
    patientInfo.value = {
      name: consultData.patient.name,
      gender: consultData.patient.gender,
      age: consultData.patient.age
    }
  }
  // 设置图片/视频（保留完整文件对象，包含 type 和 path/thumb）
  if (consultData.files && consultData.files.length > 0) {
    symptomImages.value = consultData.files.map((file: any) => ({
      path: file.path,
      thumb: file.thumb || file.path,
      type: file.type || 'image'
    }))
  }
})

const goBack = () => {
  uni.navigateBack()
}

const previewImage = (index: number) => {
  const currentImg = symptomImages.value[index]
  if (currentImg.type === 'video') {
    // 预览视频
    let videoPath = currentImg.path || currentImg.thumb || currentImg
    
    // #ifdef H5
    // H5环境下，blob URL可能在页面跳转后失效
    if (typeof videoPath === 'string' && videoPath.startsWith('blob:')) {
      // 尝试使用blob URL，如果失效会在error事件中处理
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else if (typeof videoPath === 'string' && videoPath) {
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else {
      uni.showToast({
        title: '视频路径无效',
        icon: 'none'
      })
      return
    }
    // #endif
    
    // #ifndef H5
    // 非H5环境，直接使用路径
    if (typeof videoPath === 'string' && videoPath) {
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else {
      uni.showToast({
        title: '视频路径无效',
        icon: 'none'
      })
      return
    }
    // #endif
    return
  }
  // 预览图片
  const imageUrls = symptomImages.value
    .filter((img: any) => img.type !== 'video')
    .map((img: any) => img.path || img.thumb || img)
  const currentIndex = symptomImages.value
    .slice(0, index)
    .filter((img: any) => img.type !== 'video').length
  uni.previewImage({
    current: currentIndex,
    urls: imageUrls
  })
}

const handleVideoError = (e: any) => {
  console.error('视频播放错误:', e)
  // #ifdef H5
  // H5环境下，blob URL可能已失效
  if (currentVideoPath.value.startsWith('blob:')) {
    uni.showModal({
      title: '视频预览失败',
      content: '视频文件在当前页面无法预览，请返回上传页面重新查看',
      showCancel: false,
      confirmText: '知道了'
    })
    closeVideoPreview()
  } else {
    uni.showToast({
      title: '视频无法播放，请检查格式',
      icon: 'none',
      duration: 2000
    })
  }
  // #endif
  
  // #ifndef H5
  uni.showToast({
    title: '视频无法播放，请检查格式',
    icon: 'none',
    duration: 2000
  })
  // #endif
}

const closeVideoPreview = () => {
  showVideoPreview.value = false
  currentVideoPath.value = ''
  currentVideoThumb.value = ''
}

const sendMessage = () => {
  if (!inputText.value.trim()) {
    uni.showToast({
      title: '请输入消息',
      icon: 'none'
    })
    return
  }
  // 这里可以发送消息到服务器
  uni.showToast({
    title: '消息已发送',
    icon: 'success'
  })
  inputText.value = ''
}
</script>

<style lang="scss">
.chat-page {
  min-height: 100vh;
  background-color: #f6f7fb;
  display: flex;
  flex-direction: column;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10rpx 30rpx;
  font-size: 24rpx;
  background-color: #fff;
  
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

.header-blue {
  background: linear-gradient(135deg, #4A90E2, #5BA3F5);
  padding: 20rpx 30rpx 30rpx;
  
  .header-content {
    display: flex;
    align-items: center;
    gap: 20rpx;
    
    .back-btn {
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      
      &:active {
        opacity: 0.7;
      }
    }
    
    .header-center {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8rpx;
      
      .header-title {
        font-size: 32rpx;
        font-weight: bold;
        color: #fff;
      }
      
      .header-subtitle {
        font-size: 22rpx;
        color: rgba(255, 255, 255, 0.9);
      }
    }
    
    .header-time {
      .time-text {
        font-size: 24rpx;
        color: rgba(255, 255, 255, 0.95);
        white-space: nowrap;
      }
    }
  }
}

.chat-content {
  flex: 1;
  padding: 30rpx;
  box-sizing: border-box;
}

.message-wrapper {
  display: flex;
  margin-bottom: 24rpx;
  align-items: flex-start;
  gap: 16rpx;
  
  &.doctor-wrapper {
    justify-content: flex-start;
  }
  
  &.patient-wrapper {
    justify-content: flex-end;
  }
}

.message-card {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  max-width: 70%;
}

.patient-card {
  .patient-header {
    display: flex;
    align-items: center;
    gap: 16rpx;
    margin-bottom: 20rpx;
    
    .patient-avatar {
      width: 60rpx;
      height: 60rpx;
      border-radius: 30rpx;
      background-color: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32rpx;
    }
    
    .patient-info {
      font-size: 28rpx;
      color: #333;
    }
  }
  
  .symptom-section {
    margin-bottom: 20rpx;
    
    .symptom-label {
      display: block;
      font-size: 28rpx;
      color: #333;
      margin-bottom: 12rpx;
      font-weight: bold;
    }
    
    .symptom-text {
      display: block;
      font-size: 26rpx;
      color: #666;
      line-height: 1.6;
    }
  }
  
  .symptom-images {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    
    .image-item {
      width: 160rpx;
      height: 160rpx;
      border-radius: 12rpx;
      overflow: hidden;
      background-color: #f0f0f0;
      position: relative;
      
      .symptom-img {
        width: 100%;
        height: 100%;
      }
      
      .video-badge {
        position: absolute;
        left: 8rpx;
        top: 8rpx;
        background: rgba(0, 0, 0, 0.6);
        color: #fff;
        font-size: 20rpx;
        padding: 4rpx 8rpx;
        border-radius: 8rpx;
      }
    }
  }
}

.doctor-wrapper {
  .doctor-avatar {
    width: 60rpx;
    height: 60rpx;
    border-radius: 30rpx;
    background-color: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    flex-shrink: 0;
  }
}

.doctor-card {
  .doctor-text {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    
    .doctor-greeting {
      font-size: 28rpx;
      color: #333;
      line-height: 1.5;
    }
    
    .doctor-advice {
      font-size: 26rpx;
      color: #666;
      line-height: 1.5;
    }
    
    .doctor-plan {
      font-size: 26rpx;
      color: #666;
      line-height: 1.5;
    }
  }
}

.input-area {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx 30rpx;
  background-color: #fff;
  border-top: 1rpx solid #e5e5ea;
  box-sizing: border-box;
  
  .chat-input {
    flex: 1;
    height: 72rpx;
    background-color: #f5f5f5;
    border-radius: 36rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    color: #333;
    
    .input-placeholder {
      color: #999;
    }
  }
  
  .send-btn {
    width: 120rpx;
    height: 72rpx;
    line-height: 72rpx;
    border-radius: 36rpx;
    background-color: #007aff;
    color: #fff;
    font-size: 28rpx;
    padding: 0;
  }
}

.video-preview-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  
  .video-preview-content {
    width: 90%;
    max-width: 750rpx;
    background-color: #000;
    border-radius: 12rpx;
    overflow: hidden;
    position: relative;
    
    .video-preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx 30rpx;
      background-color: rgba(0, 0, 0, 0.7);
      
      .video-preview-title {
        font-size: 32rpx;
        color: #fff;
        font-weight: bold;
      }
      
      .video-close-btn {
        width: 60rpx;
        height: 60rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 48rpx;
        color: #fff;
        cursor: pointer;
        
        &:active {
          opacity: 0.7;
        }
      }
    }
    
    .video-player {
      width: 100%;
      height: 500rpx;
      background-color: #000;
    }
  }
}
</style>

