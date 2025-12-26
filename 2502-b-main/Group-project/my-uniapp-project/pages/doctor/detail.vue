<template>
  <view class="page">
    <!-- 医生信息头部 -->
    <view class="doctor-header">
      <view class="doctor-info-card">
        <image class="doctor-avatar-large" :src="doctorInfo.avatar" mode="aspectFill" />
        <view class="doctor-info-right">
          <view class="doctor-name-row">
            <text class="doctor-name-large">{{ doctorInfo.name }}</text>
            <text class="doctor-level-large">{{ doctorInfo.level }}</text>
          </view>
          <text class="doctor-hospital-large">{{ doctorInfo.hospital }}{{ doctorInfo.title || '' }}</text>
          <view class="doctor-stats">
            <view class="stat-item">
              <text class="stat-value">预约量 {{ doctorInfo.appointmentCount || 2312 }}</text>
            </view>
            <view class="stat-item">
              <text class="stat-value">咨询量 {{ doctorInfo.consultationCount || 542 }}</text>
            </view>
            <view class="stat-item">
              <text class="stat-value">关注量 {{ doctorInfo.followCount || '32k' }}</text>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 医生简介 -->
      <view class="doctor-intro">
        <text class="intro-quote">"</text>
        <text class="intro-text">{{ doctorInfo.introduction || doctorInfo.goodAt || '内分泌专家,甲状腺综合手术治疗专家,省级内分泌科委员会委员,独创中医疗法,内分泌科疑难杂症综合治疗' }}</text>
      </view>
    </view>

    <!-- 导航标签 -->
    <view class="nav-tabs">
      <view
        v-for="(tab, index) in tabs"
        :key="index"
        class="tab-item"
        :class="{ active: activeTabIndex === index }"
        @click="switchTab(index)"
      >
        <text class="tab-text">{{ tab }}</text>
      </view>
    </view>

    <!-- 内容区域 -->
    <scroll-view class="content" scroll-y>
      <!-- 预约挂号内容 -->
      <view v-if="activeTabIndex === 0" class="appointment-content">
        <!-- 医院1 -->
        <view class="hospital-section">
          <view class="hospital-header">
            <text class="hospital-name">{{ doctorInfo.hospital }}</text>
            <text class="hospital-link" @click="goHospitalHome">医院首页 ></text>
          </view>
          <view class="dept-section">
            <text class="dept-name">{{ doctorInfo.dept }}门诊</text>
            <view class="time-slots">
              <view
                v-for="(slot, index) in appointmentSlots1"
                :key="index"
                class="time-slot"
                :class="{ disabled: slot.status === 'full' }"
                @click="bookAppointment(slot)"
              >
                <text class="slot-text">{{ slot.date }} {{ slot.time }} {{ slot.status === 'full' ? '约满' : '预约' }}</text>
              </view>
            </view>
          </view>
          
          <!-- 特需门诊 -->
          <view class="dept-section">
            <view class="dept-header-row">
              <text class="dept-name">特需{{ doctorInfo.dept }}门诊(西院)</text>
              <text class="internet-link" @click="showInternetDesc">互联网门诊说明></text>
            </view>
            <view class="time-slots">
              <view
                v-for="(slot, index) in appointmentSlots2"
                :key="index"
                class="time-slot"
                :class="{ disabled: slot.status === 'full' }"
                @click="bookAppointment(slot)"
              >
                <text class="slot-text">{{ slot.date }} {{ slot.time }} {{ slot.status === 'full' ? '约满' : '预约' }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- 医院2 - 多点坐诊 -->
        <view class="hospital-section">
          <view class="hospital-header">
            <view class="hospital-name-row">
              <text class="hospital-name">朝阳医院社区门诊中心</text>
              <text class="multi-tag">多点坐诊</text>
            </view>
            <text class="hospital-link" @click="goHospitalHome">医院首页 ></text>
          </view>
          <view class="dept-section">
            <text class="dept-name">普通内科门诊</text>
            <view class="time-slots">
              <view
                v-for="(slot, index) in appointmentSlots3"
                :key="index"
                class="time-slot"
                :class="{ disabled: slot.status === 'full' }"
                @click="bookAppointment(slot)"
              >
                <text class="slot-text">{{ slot.date }} {{ slot.time }} {{ slot.status === 'full' ? '约满' : '预约' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 其他标签内容占位 -->
      <view v-else class="tab-content-placeholder">
        <text>{{ tabs[activeTabIndex] }}内容开发中...</text>
      </view>
    </scroll-view>

    <!-- 右下角悬浮按钮 -->
    <view class="float-btn" @click="onFloatClick">
      <text class="float-icon">☀️</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      doctorInfo: {},
      activeTabIndex: 0,
      tabs: ['预约挂号', '医疗服务', '患者评价', '问诊历史', '医生文章'],
      appointmentSlots1: [
        { date: '05/08', time: '周五上午', status: 'full' },
        { date: '05/08', time: '周五上午', status: 'full' },
        { date: '05/09', time: '周五上午', status: 'available' },
        { date: '05/10', time: '周五上午', status: 'available' }
      ],
      appointmentSlots2: [
        { date: '05/10', time: '周一上午', status: 'available' },
        { date: '05/11', time: '周一下午', status: 'available' }
      ],
      appointmentSlots3: [
        { date: '05/09', time: '周五上午', status: 'full' },
        { date: '05/10', time: '周日上午', status: 'available' }
      ]
    };
  },
  onLoad(options) {
    // 接收传递的医生信息
    if (options.doctor) {
      try {
        this.doctorInfo = JSON.parse(decodeURIComponent(options.doctor));
      } catch (e) {
        console.error('解析医生信息失败', e);
        // 使用默认数据
        this.initDefaultDoctor();
      }
    } else {
      this.initDefaultDoctor();
    }
  },
  methods: {
    initDefaultDoctor() {
      this.doctorInfo = {
        name: '王医生',
        level: '主任医师',
        hospital: '北京协和医院',
        title: '博士生导师',
        dept: '内分泌科',
        avatar: '/static/doctor/doctor1.png',
        goodAt: '内分泌专家,甲状腺综合手术治疗专家,省级内分泌科委员会委员,独创中医疗法,内分泌科疑难杂症综合治疗',
        appointmentCount: 2312,
        consultationCount: 542,
        followCount: '32k'
      };
    },
    switchTab(index) {
      this.activeTabIndex = index;
    },
    bookAppointment(slot) {
      if (slot.status === 'full') {
        uni.showToast({
          title: '该时间段已约满',
          icon: 'none'
        });
        return;
      }
      // 跳转到预约页面
      const doctorQuery = encodeURIComponent(JSON.stringify(this.doctorInfo));
      const hospital = encodeURIComponent(this.doctorInfo.hospital || '北京协和医院');
      const dept = encodeURIComponent(this.doctorInfo.dept || '内分泌科');
      // 转换日期格式：05/08 -> 2020年05月08日（简化处理，使用当前年份）
      const currentYear = new Date().getFullYear();
      const dateParts = slot.date.split('/');
      const formattedDate = `${currentYear}年${dateParts[0]}月${dateParts[1]}日`;
      const date = encodeURIComponent(formattedDate);
      const time = encodeURIComponent(slot.time);
      const type = encodeURIComponent('专家门诊');
      const fee = encodeURIComponent(318);
      
      uni.navigateTo({
        url: `/pages/doctor/appointment?doctor=${doctorQuery}&hospital=${hospital}&dept=${dept}&date=${date}&time=${time}&type=${type}&fee=${fee}`
      });
    },
    goHospitalHome() {
      uni.showToast({
        title: '跳转医院首页',
        icon: 'none'
      });
    },
    showInternetDesc() {
      uni.showToast({
        title: '互联网门诊说明',
        icon: 'none'
      });
    },
    onFloatClick() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none'
      });
    }
  }
};
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f6fa;
}

.doctor-header {
  background: linear-gradient(180deg, #4a90e2 0%, #2979ff 100%);
  padding: 20rpx 24rpx 40rpx;
}

.doctor-info-card {
  flex-direction: row;
  display: flex;
  margin-bottom: 24rpx;
}

.doctor-avatar-large {
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  margin-right: 24rpx;
  background-color: #ffffff;
}

.doctor-info-right {
  flex: 1;
}

.doctor-name-row {
  flex-direction: row;
  display: flex;
  align-items: baseline;
  margin-bottom: 12rpx;
}

.doctor-name-large {
  font-size: 36rpx;
  font-weight: 600;
  color: #ffffff;
  margin-right: 16rpx;
}

.doctor-level-large {
  font-size: 26rpx;
  color: #ffffff;
  opacity: 0.9;
}

.doctor-hospital-large {
  font-size: 26rpx;
  color: #ffffff;
  opacity: 0.9;
  margin-bottom: 20rpx;
  display: block;
}

.doctor-stats {
  flex-direction: row;
  display: flex;
  gap: 24rpx;
}

.stat-item {
  flex-direction: row;
  display: flex;
}

.stat-value {
  font-size: 24rpx;
  color: #ffffff;
  opacity: 0.9;
}

.doctor-intro {
  background-color: rgba(255, 255, 255, 0.15);
  border-radius: 16rpx;
  padding: 24rpx;
  position: relative;
}

.intro-quote {
  font-size: 60rpx;
  color: #ffffff;
  opacity: 0.3;
  position: absolute;
  left: 20rpx;
  top: 10rpx;
}

.intro-text {
  font-size: 26rpx;
  color: #ffffff;
  line-height: 1.6;
  padding-left: 40rpx;
}

.nav-tabs {
  flex-direction: row;
  display: flex;
  background-color: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
}

.tab-item {
  flex: 1;
  padding: 24rpx 0;
  align-items: center;
  justify-content: center;
  display: flex;
  position: relative;
}

.tab-item.active {
  border-bottom: 4rpx solid #2979ff;
}

.tab-item.active .tab-text {
  color: #2979ff;
  font-weight: 600;
}

.tab-text {
  font-size: 28rpx;
  color: #666666;
}

.content {
  flex: 1;
  padding: 20rpx 24rpx;
}

.appointment-content {
  padding-bottom: 40rpx;
}

.hospital-section {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.hospital-header {
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.hospital-name-row {
  flex-direction: row;
  display: flex;
  align-items: center;
}

.hospital-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
  margin-right: 12rpx;
}

.multi-tag {
  font-size: 20rpx;
  color: #2979ff;
  background-color: #e6f0ff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.hospital-link {
  font-size: 24rpx;
  color: #2979ff;
}

.dept-section {
  margin-bottom: 32rpx;
}

.dept-section:last-child {
  margin-bottom: 0;
}

.dept-header-row {
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.dept-name {
  font-size: 28rpx;
  color: #333333;
  margin-bottom: 16rpx;
  display: block;
}

.internet-link {
  font-size: 24rpx;
  color: #ff9800;
}

.time-slots {
  flex-direction: row;
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.time-slot {
  padding: 16rpx 24rpx;
  border-radius: 8rpx;
  background-color: #2979ff;
  min-width: 200rpx;
  align-items: center;
  justify-content: center;
  display: flex;
}

.time-slot.disabled {
  background-color: #e0e0e0;
}

.slot-text {
  font-size: 24rpx;
  color: #ffffff;
}

.time-slot.disabled .slot-text {
  color: #999999;
}

.tab-content-placeholder {
  padding: 100rpx 0;
  align-items: center;
  justify-content: center;
  display: flex;
}

.tab-content-placeholder text {
  font-size: 28rpx;
  color: #999999;
}

.float-btn {
  position: fixed;
  right: 40rpx;
  bottom: 160rpx;
  width: 96rpx;
  height: 96rpx;
  border-radius: 48rpx;
  background-color: #ffb84d;
  align-items: center;
  justify-content: center;
  display: flex;
  box-shadow: 0 8rpx 20rpx rgba(255, 170, 51, 0.5);
}

.float-icon {
  font-size: 40rpx;
}
</style>

