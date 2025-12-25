<template>
  <view class="page">
    <scroll-view class="content" scroll-y>
      <!-- 5月排班 -->
      <view class="month-section">
        <text class="month-title">2020年5月</text>
        <view class="calendar">
          <!-- 星期标题 -->
          <view class="week-header">
            <text class="week-day" v-for="day in weekDays" :key="day">{{ day }}</text>
          </view>
          <!-- 日期网格 -->
          <view class="date-grid">
            <view
              v-for="(date, index) in mayDates"
              :key="index"
              class="date-cell"
              :class="getDateClass(date)"
              @click="selectDate(date, '05')"
            >
              <text v-if="date.day" class="date-number">{{ date.day }}</text>
              <text v-if="date.status" class="date-status" :class="date.statusType">{{ date.status }}</text>
              <text v-if="date.tip" class="date-tip">{{ date.tip }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 6月排班 -->
      <view class="month-section">
        <text class="month-title">2020年6月</text>
        <view class="calendar">
          <!-- 星期标题 -->
          <view class="week-header">
            <text class="week-day" v-for="day in weekDays" :key="day">{{ day }}</text>
          </view>
          <!-- 日期网格 -->
          <view class="date-grid">
            <view
              v-for="(date, index) in juneDates"
              :key="index"
              class="date-cell"
              :class="getDateClass(date)"
              @click="selectDate(date, '06')"
            >
              <text v-if="date.day" class="date-number">{{ date.day }}</text>
              <text v-if="date.status" class="date-status" :class="date.statusType">{{ date.status }}</text>
              <text v-if="date.tip" class="date-tip">{{ date.tip }}</text>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部收起按钮 -->
    <view class="bottom-actions">
      <button class="collapse-btn" @click="collapseSchedule">
        <text class="collapse-icon">▲</text>
        <text class="collapse-text">收起排班</text>
      </button>
    </view>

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
      weekDays: ['日', '一', '二', '三', '四', '五', '六'],
      deptName: '',
      hospitalName: '',
      selectedDate: null,
      mayDates: [
        { day: null }, { day: null }, { day: 1 }, { day: 2 },
        { day: 3 }, { day: 4 }, { day: 5 }, { day: 6 },
        { day: 7 }, { day: 8 }, { day: 9 }, { day: 10 },
        { day: 11 }, { day: 12 }, { day: 13, status: '今日 有号', statusType: 'today' },
        { day: 14, status: '约满', statusType: 'full' }, { day: 15, status: '约满', statusType: 'full' },
        { day: 16 }, { day: 17 }, { day: 18, status: '约满', statusType: 'full' },
        { day: 19, status: '有号', statusType: 'available' }, { day: 20, status: '有号', statusType: 'available' },
        { day: 21, status: '有号', statusType: 'available' }, { day: 22, status: '有号', statusType: 'available' },
        { day: 23 }, { day: 24 }, { day: 25, status: '有号', statusType: 'available' },
        { day: 26, status: '有号', statusType: 'available' }, { day: 27, status: '约满', statusType: 'full' },
        { day: 28, status: '约满', statusType: 'full' }, { day: 29, status: '约满', statusType: 'full' },
        { day: 30 }, { day: 31 }
      ],
      juneDates: [
        { day: 1, status: '有号', statusType: 'available' }, { day: 2, status: '有号', statusType: 'available' },
        { day: 3, status: '有号', statusType: 'available' }, { day: 4, status: '有号', statusType: 'available' },
        { day: 5, tip: '即将放号' }, { day: 6 }, { day: 7 },
        { day: 8 }, { day: 9 }, { day: 10 }, { day: 11 },
        { day: 12 }, { day: 13 }, { day: 14 }, { day: 15 },
        { day: 16 }, { day: 17 }, { day: 18 }, { day: 19 },
        { day: 20 }, { day: 21 }, { day: 22 }, { day: 23 },
        { day: 24 }, { day: 25 }, { day: 26 }, { day: 27 },
        { day: 28 }, { day: 29 }, { day: 30 }
      ]
    };
  },
  onLoad(options) {
    // 接收传递的科室和医院信息
    if (options.dept) {
      this.deptName = decodeURIComponent(options.dept);
    }
    if (options.hospital) {
      this.hospitalName = decodeURIComponent(options.hospital);
    }
    if (options.date) {
      this.selectedDate = decodeURIComponent(options.date);
    }
  },
  methods: {
    getDateClass(date) {
      const classes = [];
      if (date.statusType === 'today') {
        classes.push('date-today');
      } else if (date.statusType === 'available') {
        classes.push('date-available');
      } else if (date.statusType === 'full') {
        classes.push('date-full');
      }
      return classes.join(' ');
    },
    selectDate(date, month = '05') {
      if (!date.day) return;
      
      // 如果日期有号，跳转到预约页面
      if (date.statusType === 'available' || date.statusType === 'today') {
        // 构建日期字符串
        const dayStr = date.day < 10 ? '0' + date.day : date.day;
        const dateStr = `2020年${month}月${dayStr}日`;
        const weekDay = this.getWeekDay(date.day, month);
        
        // 准备预约信息
        const appointmentInfo = {
          hospital: this.hospitalName || '北京大学第一医院',
          dept: this.deptName || '心血管内科',
          date: dateStr,
          time: weekDay,
          type: '专家门诊',
          fee: 318
        };
        
        // 使用默认医生信息
        const doctor = {
          name: '王医生',
          level: '主任医师',
          hospital: this.hospitalName || '北京大学第一医院',
          dept: this.deptName || '心血管内科',
          avatar: '/static/doctor/doctor1.png'
        };
        
        // 跳转到预约页面
        const doctorQuery = encodeURIComponent(JSON.stringify(doctor));
        const hospital = encodeURIComponent(appointmentInfo.hospital);
        const dept = encodeURIComponent(appointmentInfo.dept);
        const dateParam = encodeURIComponent(appointmentInfo.date);
        const time = encodeURIComponent(appointmentInfo.time);
        const type = encodeURIComponent(appointmentInfo.type);
        const fee = encodeURIComponent(appointmentInfo.fee);
        
        uni.navigateTo({
          url: `/pages/doctor/appointment?doctor=${doctorQuery}&hospital=${hospital}&dept=${dept}&date=${dateParam}&time=${time}&type=${type}&fee=${fee}`
        });
      } else if (date.statusType === 'full') {
        uni.showToast({
          title: '该日期已约满',
          icon: 'none'
        });
      } else if (date.tip === '即将放号') {
        uni.showToast({
          title: '即将放号，请稍后再试',
          icon: 'none'
        });
      }
    },
    getWeekDay(day, month) {
      // 根据日期返回星期
      const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      // 2020年5月1日是周五，6月1日是周一
      let baseDay, baseWeekDay;
      if (month === '05') {
        baseDay = 1;
        baseWeekDay = 5; // 5月1日是周五
      } else if (month === '06') {
        baseDay = 1;
        baseWeekDay = 1; // 6月1日是周一
      } else {
        baseDay = 1;
        baseWeekDay = 5;
      }
      const diff = day - baseDay;
      const weekDayIndex = (baseWeekDay + diff) % 7;
      return weekDays[weekDayIndex];
    },
    collapseSchedule() {
      // 收起排班，返回上一页
      uni.navigateBack();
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

.content {
  flex: 1;
  padding: 24rpx;
  padding-bottom: 120rpx;
}

.month-section {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.month-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333333;
  margin-bottom: 24rpx;
  display: block;
}

.calendar {
  width: 100%;
}

.week-header {
  flex-direction: row;
  display: flex;
  margin-bottom: 16rpx;
}

.week-day {
  flex: 1;
  text-align: center;
  font-size: 24rpx;
  color: #666666;
  font-weight: 500;
}

.date-grid {
  flex-direction: row;
  display: flex;
  flex-wrap: wrap;
}

.date-cell {
  width: calc(100% / 7);
  min-height: 100rpx;
  flex-direction: column;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12rpx 4rpx;
  position: relative;
}

.date-number {
  font-size: 26rpx;
  color: #333333;
  margin-bottom: 4rpx;
}

.date-status {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 20rpx;
  white-space: nowrap;
}

.date-today {
  background-color: #fff3e0;
}

.date-today .date-number {
  color: #ff9800;
  font-weight: 600;
}

.date-today .date-status {
  color: #ff9800;
  background-color: transparent;
  padding: 2rpx 0;
}

.date-available {
  background-color: #e6f0ff;
}

.date-available .date-number {
  color: #2979ff;
}

.date-available .date-status {
  color: #2979ff;
  background-color: transparent;
  padding: 2rpx 0;
}

.date-full {
  background-color: #f5f5f5;
}

.date-full .date-number {
  color: #999999;
}

.date-full .date-status {
  color: #999999;
  background-color: transparent;
  padding: 2rpx 0;
}

.date-tip {
  font-size: 18rpx;
  color: #999999;
  margin-top: 4rpx;
}

.bottom-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 24rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background-color: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  flex-direction: row;
  display: flex;
  justify-content: flex-end;
}

.collapse-btn {
  padding: 16rpx 32rpx;
  background-color: #2979ff;
  color: #ffffff;
  border-radius: 8rpx;
  font-size: 26rpx;
  flex-direction: row;
  display: flex;
  align-items: center;
  height: auto;
  line-height: normal;
}

.collapse-btn::after {
  border: none;
}

.collapse-icon {
  font-size: 20rpx;
  margin-right: 8rpx;
}

.collapse-text {
  font-size: 26rpx;
}

.float-btn {
  position: fixed;
  right: 40rpx;
  bottom: 140rpx;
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

