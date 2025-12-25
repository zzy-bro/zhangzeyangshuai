<template>
  <view class="page">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-back" @click.stop="goBack">
        <uni-icons type="left" size="20" :color="navIconColor"></uni-icons>
      </view>
      <text class="nav-title">我的预约</text>
      <view class="nav-right"></view>
    </view>

    <!-- 标签栏 -->
    <view class="tabs-container">
      <view 
        v-for="(tab, index) in tabs" 
        :key="tab.key"
        class="tab-item" 
        :class="{ active: activeTab === tab.key }"
        @click="switchTab(tab.key)"
      >
        <text class="tab-text">{{ tab.label }}</text>
        <view v-if="activeTab === tab.key" class="tab-indicator"></view>
      </view>
    </view>

    <!-- 预约列表 -->
    <scroll-view class="appointment-list" scroll-y>
      <view 
        v-for="(item, index) in appointmentList" 
        :key="index"
        class="appointment-card"
      >
        <!-- 医生信息区域 -->
        <view class="doctor-info">
          <image 
            class="doctor-avatar" 
            :src="item.avatar" 
            mode="aspectFill"
          />
          <view class="doctor-details">
            <view class="doctor-name-row">
              <text class="doctor-name">{{ item.doctorName }}</text>
              <text class="doctor-title">{{ item.title }}</text>
            </view>
            <text class="hospital-name">{{ item.hospital }}</text>
            <text class="specialty">{{ item.specialty }}</text>
            <text class="expertise">擅长:{{ item.expertise }}</text>
          </view>
        </view>

        <!-- 状态标签 -->
        <view class="status-badge" :class="'status-' + item.status">
          <text class="status-text">{{ getStatusText(item.status) }}</text>
        </view>

        <!-- 底部信息 -->
        <view class="card-footer">
          <view class="patient-info">
            <text class="patient-text">就诊人:{{ item.patientName }} {{ item.date }} {{ item.time }}</text>
          </view>
          <view class="price-info">
            <text class="price-text">¥{{ item.price }}</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 主题切换按钮 -->
    <ThemeToggle />
  </view>
</template>

<script>
import ThemeToggle from '@/components/ThemeToggle.vue';
import { getCurrentTheme } from '@/utils/theme.js';

export default {
  components: {
    ThemeToggle
  },
  data() {
    return {
      activeTab: 'all',
      theme: getCurrentTheme(),
      tabs: [
        { key: 'all', label: '全部' },
        { key: 'pendingVisit', label: '待就诊' },
        { key: 'pendingRate', label: '待评价' },
        { key: 'rated', label: '已评价' },
        { key: 'history', label: '历史' }
      ],
      appointmentList: [
        {
          avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
          doctorName: '王医生',
          title: '主任医师',
          hospital: '北京大学第一医院',
          specialty: '心血管内科',
          expertise: '心血管疾病,心脏病,冠心病,心胸血...',
          status: 'pendingVisit',
          patientName: '王先生',
          date: '2020-05-05',
          time: '下午',
          price: 50
        },
        {
          avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
          doctorName: '王医生',
          title: '主任医师',
          hospital: '北京大学第一医院',
          specialty: '心血管内科',
          expertise: '心血管疾病,心脏病,冠心病,心胸血...',
          status: 'pendingVisit',
          patientName: '王先生',
          date: '2020-05-05',
          time: '下午',
          price: 50
        },
        {
          avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
          doctorName: '王医生',
          title: '主任医师',
          hospital: '北京大学第一医院',
          specialty: '心血管内科',
          expertise: '心血管疾病,心脏病,冠心病,心胸血...',
          status: 'pendingVisit',
          patientName: '王先生',
          date: '2020-05-05',
          time: '下午',
          price: 50
        }
      ]
    };
  },
  computed: {
    navIconColor() {
      // 暗色主题下导航栏是蓝色背景，图标应该是白色
      return this.theme.name === 'dark' ? '#ffffff' : this.theme.textColor;
    }
  },
  onLoad(query) {
    if (query && query.type) {
      this.activeTab = query.type;
    }
  },
  onShow() {
    // 监听主题变更
    uni.$on('themeChange', this.updateTheme);
    this.updateTheme();
  },
  onHide() {
    uni.$off('themeChange', this.updateTheme);
  },
  methods: {
    goBack() {
      // 检查是否有上一页可以返回
      const pages = getCurrentPages();
      if (pages && pages.length > 1) {
        uni.navigateBack({
          delta: 1,
          fail: (err) => {
            // 如果返回失败，尝试跳转到我的页面
            console.warn('返回失败，跳转到我的页面:', err);
            uni.switchTab({
              url: '/pages/mine/mine',
              fail: () => {
                // 如果切换tab也失败，显示提示
                uni.showToast({
                  title: '返回失败',
                  icon: 'none',
                  duration: 2000
                });
              }
            });
          }
        });
      } else {
        // 如果没有上一页，跳转到我的页面
        uni.switchTab({
          url: '/pages/mine/mine',
          fail: () => {
            uni.showToast({
              title: '无法返回',
              icon: 'none',
              duration: 2000
            });
          }
        });
      }
    },
    switchTab(tabKey) {
      this.activeTab = tabKey;
      // 这里可以根据选中的标签过滤列表
      this.filterAppointments();
    },
    filterAppointments() {
      // 根据 activeTab 过滤预约列表的逻辑
      // 这里暂时显示所有数据
    },
    getStatusText(status) {
      const statusMap = {
        pendingVisit: '待就诊',
        pendingRate: '待评价',
        rated: '已评价',
        history: '历史'
      };
      return statusMap[status] || '未知';
    },
    updateTheme(theme) {
      try {
        this.theme = theme || getCurrentTheme();
      } catch (e) {
        console.warn('主题更新失败:', e);
        this.theme = getCurrentTheme();
      }
    }
  }
};
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background-color: var(--bg-color);
  transition: background-color 0.3s ease;
}

/* 顶部导航栏 */
.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx;
  padding-top: calc(20rpx + env(safe-area-inset-top));
  background-color: var(--card-bg);
  border-bottom: 1rpx solid var(--border-color);
  transition: background-color 0.3s ease, border-color 0.3s ease;
  
  /* 暗色主题下导航栏为蓝色背景 */
  [data-theme="dark"] & {
    background-color: #4a90e2;
    border-bottom: none;
  }
  
  .nav-back {
    width: 60rpx;
    height: 60rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: opacity 0.2s ease;
    
    /* 点击反馈效果 */
    &:active {
      opacity: 0.6;
    }
    
    /* 暗色主题下图标为白色 */
    [data-theme="dark"] & {
      color: #ffffff;
    }
  }
  
  .nav-title {
    flex: 1;
    text-align: center;
    font-size: 36rpx;
    font-weight: 700;
    color: var(--text-color);
    transition: color 0.3s ease;
    
    /* 暗色主题下文字为白色 */
    [data-theme="dark"] & {
      color: #ffffff;
    }
  }
  
  .nav-right {
    width: 60rpx;
  }
}

/* 标签栏 */
.tabs-container {
  display: flex;
  align-items: center;
  padding: 0;
  padding-left: 30rpx;
  padding-right: 30rpx;
  background-color: var(--card-bg);
  border-bottom: 1rpx solid var(--border-color);
  transition: background-color 0.3s ease, border-color 0.3s ease;
  
  /* 暗色主题下标签栏背景 */
  [data-theme="dark"] & {
    background-color: #2d2d2d;
    border-bottom-color: #404040;
  }
  
  .tab-item {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24rpx 0;
    cursor: pointer;
    box-sizing: border-box;
    
    .tab-text {
      font-size: 28rpx;
      color: var(--text-color-secondary);
      transition: color 0.3s ease, font-weight 0.3s ease;
      
      /* 暗色主题下未选中标签文字颜色 */
      [data-theme="dark"] & {
        color: #999999;
      }
    }
    
    &.active {
      .tab-text {
        color: var(--text-color);
        font-weight: 700;
        
        /* 暗色主题下选中标签文字颜色 */
        [data-theme="dark"] & {
          color: #ffffff;
        }
      }
      
      .tab-indicator {
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 60rpx;
        height: 6rpx;
        background-color: var(--text-color);
        border-radius: 3rpx;
        transition: background-color 0.3s ease;
        
        /* 暗色主题下指示器颜色 */
        [data-theme="dark"] & {
          background-color: #ffffff;
        }
      }
    }
  }
}

/* 预约列表 */
.appointment-list {
  flex: 1;
  padding: 20rpx 30rpx;
  padding-left: 30rpx;
  padding-right: 30rpx;
  height: calc(100vh - 200rpx);
  box-sizing: border-box;
}

/* 预约卡片 */
.appointment-card {
  position: relative;
  background-color: var(--card-bg);
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  margin-left: 0;
  margin-right: 0;
  box-shadow: 0 4rpx 12rpx var(--shadow-color);
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
  box-sizing: border-box;
  
  /* 医生信息区域 */
  .doctor-info {
    display: flex;
    align-items: flex-start;
    margin-bottom: 20rpx;
    
    .doctor-avatar {
      width: 120rpx;
      height: 120rpx;
      border-radius: 12rpx;
      margin-right: 24rpx;
      flex-shrink: 0;
    }
    
    .doctor-details {
      flex: 1;
      display: flex;
      flex-direction: column;
      
      .doctor-name-row {
        display: flex;
        align-items: center;
        margin-bottom: 8rpx;
        
        .doctor-name {
          font-size: 32rpx;
          font-weight: 700;
          color: var(--text-color);
          margin-right: 12rpx;
          transition: color 0.3s ease;
        }
        
        .doctor-title {
          font-size: 24rpx;
          color: var(--text-color-secondary);
          transition: color 0.3s ease;
        }
      }
      
      .hospital-name {
        font-size: 26rpx;
        color: var(--text-color-secondary);
        margin-bottom: 6rpx;
        transition: color 0.3s ease;
      }
      
      .specialty {
        font-size: 24rpx;
        color: var(--text-color-secondary);
        margin-bottom: 6rpx;
        transition: color 0.3s ease;
      }
      
      .expertise {
        font-size: 24rpx;
        color: var(--text-color-tertiary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        transition: color 0.3s ease;
      }
    }
  }
  
  /* 状态标签 */
  .status-badge {
    position: absolute;
    top: 30rpx;
    right: 30rpx;
    padding: 6rpx 16rpx;
    border-radius: 8rpx;
    
    &.status-pendingVisit {
      background-color: rgba(30, 115, 232, 0.15);
      
      .status-text {
        color: #1e73e8;
        font-size: 24rpx;
        font-weight: 500;
      }
    }
    
    &.status-pendingRate {
      background-color: rgba(255, 152, 0, 0.15);
      
      .status-text {
        color: #ff9800;
        font-size: 24rpx;
        font-weight: 500;
      }
    }
    
    &.status-rated {
      background-color: rgba(76, 175, 80, 0.15);
      
      .status-text {
        color: #4caf50;
        font-size: 24rpx;
        font-weight: 500;
      }
    }
    
    &.status-history {
      background-color: rgba(158, 158, 158, 0.15);
      
      .status-text {
        color: #9e9e9e;
        font-size: 24rpx;
        font-weight: 500;
      }
    }
  }
  
  /* 暗色主题下的状态标签 */
  [data-theme="dark"] .appointment-card {
    .status-badge {
      &.status-pendingVisit {
        background-color: rgba(30, 115, 232, 0.25);
        
        .status-text {
          color: #5ba0f2;
        }
      }
      
      &.status-pendingRate {
        background-color: rgba(255, 152, 0, 0.25);
        
        .status-text {
          color: #ffb74d;
        }
      }
      
      &.status-rated {
        background-color: rgba(76, 175, 80, 0.25);
        
        .status-text {
          color: #81c784;
        }
      }
      
      &.status-history {
        background-color: rgba(158, 158, 158, 0.25);
        
        .status-text {
          color: #bdbdbd;
        }
      }
    }
  }
  
  /* 底部信息 */
  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 20rpx;
    border-top: 1rpx solid var(--border-color);
    transition: border-color 0.3s ease;
    
    .patient-info {
      flex: 1;
      
      .patient-text {
        font-size: 26rpx;
        color: var(--text-color);
        transition: color 0.3s ease;
      }
    }
    
    .price-info {
      .price-text {
        font-size: 32rpx;
        font-weight: 700;
        color: #ff9800;
      }
    }
  }
}
</style>
