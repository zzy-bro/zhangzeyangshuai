<template>
  <view class="page">
    <!-- 顶部搜索栏 -->
    <view class="header">
      <view class="city" @click="chooseCity">
        <text class="city-name">{{ city }}</text>
        <text class="city-arrow">▼</text>
      </view>
      <view class="search-box">
        <text class="icon-search">🔍</text>
        <input
          class="search-input"
          type="text"
          v-model="keyword"
          placeholder="搜索医院、科室、疾病、医生"
          placeholder-class="search-placeholder"
          confirm-type="search"
          @confirm="onSearch"
        />
      </view>
      <view class="chat-icon" @click="goChat">
        <text>💬</text>
      </view>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view
        v-for="(item, index) in filters"
        :key="index"
        class="filter-item"
        :class="{ active: activeFilterIndex === index }"
        @click="onFilterChange(index)"
      >
        <text class="filter-text">{{ getFilterText(index, item) }}</text>
        <text class="filter-arrow">▾</text>
      </view>
    </view>

    <!-- 医生列表 -->
    <scroll-view class="doctor-list" scroll-y>
      <view
        v-for="(doctor, index) in doctorList"
        :key="index"
        class="doctor-card"
        @click="goDoctorDetail(doctor)"
      >
        <view class="doctor-left">
          <image
            class="doctor-avatar"
            :src="doctor.avatar"
            mode="aspectFill"
          />
        </view>

        <view class="doctor-right">
          <view class="doctor-header-row">
            <view class="doctor-title-box">
              <text class="doctor-name">{{ doctor.name }}</text>
              <text class="doctor-level">{{ doctor.level }}</text>
            </view>
            <button
              class="btn-reserve"
              size="mini"
              @click.stop="onReserve(doctor)"
            >
              预约
            </button>
          </view>

          <view class="doctor-hospital-row">
            <text class="hospital">{{ doctor.hospital }}</text>
            <text class="dept">{{ doctor.dept }}</text>
          </view>

          <view class="doctor-goodat-row">
            <text class="goodat-label">擅长：</text>
            <text class="goodat-text">{{ doctor.goodAt }}</text>
          </view>

          <view class="doctor-tags-row">
            <view class="tag tag-reserve" @click.stop="onReserve(doctor)">
              <text class="tag-dot">●</text>
              <text>预约挂号(多点)</text>
            </view>
            <view class="tag tag-online" @click.stop="onConsult(doctor)">
              <text class="tag-dot">●</text>
              <text>在线咨询</text>
            </view>
          </view>
        </view>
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
      city: '北京',
      keyword: '',
      filters: ['综合排序', '科室', '疾病', '筛选'],
      activeFilterIndex: 0,
      selectedDisease: '', // 选中的疾病
      allDoctorList: [ // 保存所有医生数据
        {
          name: '王志强',
          level: '主任医师',
          hospital: '北京大学第一医院',
          dept: '心血管内科',
          goodAt: '高血压、冠心病、心肌梗死及心力衰竭的综合诊治',
          avatar: '/static/doctor/doctor1.png'
        },
        {
          name: '李   娟',
          level: '副主任医师',
          hospital: '北京协和医院',
          dept: '内分泌科',
          goodAt: '糖尿病、甲状腺疾病、肥胖及代谢综合征的规范化管理',
          avatar: '/static/doctor/doctor1.png'
        },
        {
          name: '张   亮',
          level: '主治医师',
          hospital: '北京朝阳医院',
          dept: '呼吸与危重症医学科',
          goodAt: '慢性咳嗽、哮喘、慢阻肺及肺部感染的诊断和治疗',
          avatar: '/static/doctor/doctor1.png'
        },
        {
          name: '陈慧敏',
          level: '主任医师',
          hospital: '首都医科大学附属北京儿童医院',
          dept: '儿科',
          goodAt: '儿童发热、咳嗽、消化不良及常见过敏性疾病',
          avatar: '/static/doctor/doctor1.png'
        },
        {
          name: '赵立国',
          level: '副主任医师',
          hospital: '北京积水潭医院',
          dept: '骨科',
          goodAt: '颈椎病、腰椎间盘突出、骨关节炎及运动损伤的微创治疗',
          avatar: '/static/doctor/doctor1.png'
        }
      ],
      doctorList: [] // 显示的医生列表
    };
  },
  onLoad() {
    // 初始化时，doctorList等于allDoctorList
    this.doctorList = [...this.allDoctorList];
    // 从本地存储读取城市
    const savedCity = uni.getStorageSync('currentCity');
    if (savedCity) {
      this.city = savedCity;
    }
  },
  onShow() {
    // 页面显示时，检查城市是否变化
    const savedCity = uni.getStorageSync('currentCity');
    if (savedCity && savedCity !== this.city) {
      this.city = savedCity;
    }
    // 如果有选中的疾病，应用筛选
    if (this.selectedDisease) {
      this.applyDiseaseFilter();
    }
  },
  methods: {
    chooseCity() {
      // 跳转到城市选择页
      uni.navigateTo({
        url: `/pages/city/index?city=${encodeURIComponent(this.city)}`
      });
    },
    onSearch() {
      uni.showToast({
        title: '搜索：' + this.keyword,
        icon: 'none'
      });
    },
    goChat() {
      // 这里根据你项目里在线咨询的路由来写
      uni.navigateTo({
        url: '/pages/online-consult/index'
      });
    },
    onFilterChange(index) {
      this.activeFilterIndex = index;
      // 点击"科室"跳转到科室选择页
      if (index === 1) {
        uni.navigateTo({
          url: '/pages/doctor/department'
        });
        return;
      }
      // 点击"疾病"跳转到疾病选择页
      if (index === 2) {
        uni.navigateTo({
          url: '/pages/doctor/disease'
        });
        return;
      }
      // 点击"综合排序"时，清空筛选
      if (index === 0) {
        this.selectedDisease = '';
        this.doctorList = [...this.allDoctorList];
      }
    },
    applyDiseaseFilter() {
      // 根据选中的疾病筛选医生（根据医生的擅长领域）
      if (!this.selectedDisease) {
        this.doctorList = [...this.allDoctorList];
        return;
      }
      this.doctorList = this.allDoctorList.filter(doctor => 
        doctor.goodAt && doctor.goodAt.includes(this.selectedDisease)
      );
      // 设置疾病筛选为激活状态
      this.activeFilterIndex = 2;
    },
    getFilterText(index, defaultText) {
      // 动态显示筛选栏文字
      if (index === 2 && this.selectedDisease) {
        return this.selectedDisease;
      }
      return defaultText;
    },
    goDoctorDetail(doctor) {
      // 跳转到医生详情页
      const query = encodeURIComponent(JSON.stringify(doctor));
      uni.navigateTo({
        url: '/pages/doctor/detail?doctor=' + query
      });
    },
    onReserve(doctor) {
      // 跳转到预约页面
      const doctorQuery = encodeURIComponent(JSON.stringify(doctor));
      uni.navigateTo({
        url: `/pages/doctor/appointment?doctor=${doctorQuery}`
      });
    },
    onConsult(doctor) {
      uni.navigateTo({
        url: '/pages/online-consult/chat?doctor=' + encodeURIComponent(doctor.name)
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
  height: 100%;
  background-color: #f5f6fa;
  padding-bottom: 20rpx;
}

.header {
  padding: 30rpx 24rpx 10rpx;
  flex-direction: row;
  align-items: center;
  display: flex;
  background-color: #ffffff;
}

.city {
  flex-direction: row;
  align-items: center;
  display: flex;
  margin-right: 16rpx;
}

.city-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
}

.city-arrow {
  font-size: 22rpx;
  color: #999999;
  margin-left: 8rpx;
}

.search-box {
  flex: 1;
  height: 64rpx;
  border-radius: 32rpx;
  background-color: #f3f4f6;
  padding: 0 24rpx;
  flex-direction: row;
  align-items: center;
  display: flex;
}

.icon-search {
  font-size: 26rpx;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 26rpx;
}

.search-placeholder {
  color: #c0c4cc;
  font-size: 26rpx;
}

.chat-icon {
  width: 60rpx;
  height: 60rpx;
  margin-left: 16rpx;
  border-radius: 30rpx;
  background-color: #f3f5ff;
  align-items: center;
  justify-content: center;
  display: flex;
  font-size: 30rpx;
}

.filter-bar {
  flex-direction: row;
  display: flex;
  padding: 12rpx 24rpx;
  background-color: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
}

.filter-item {
  flex: 1;
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: center;
}

.filter-text {
  font-size: 24rpx;
  color: #666666;
}

.filter-arrow {
  font-size: 18rpx;
  color: #c0c4cc;
  margin-left: 4rpx;
}

.filter-item.active .filter-text {
  color: #2979ff;
  font-weight: 600;
}

.doctor-list {
  flex: 1;
  padding: 16rpx 24rpx 40rpx;
}

.doctor-card {
  flex-direction: row;
  display: flex;
  background-color: #ffffff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 6rpx 18rpx rgba(0, 0, 0, 0.04);
}

.doctor-left {
  width: 140rpx;
  margin-right: 20rpx;
}

.doctor-avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 16rpx;
}

.doctor-right {
  flex: 1;
}

.doctor-header-row {
  flex-direction: row;
  display: flex;
  align-items: center;
  margin-bottom: 8rpx;
}

.doctor-title-box {
  flex: 1;
  flex-direction: row;
  display: flex;
  align-items: baseline;
}

.doctor-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
}

.doctor-level {
  font-size: 24rpx;
  color: #666666;
  margin-left: 12rpx;
}

.btn-reserve {
  padding: 0 24rpx;
  height: 60rpx;
  line-height: 60rpx;
  font-size: 24rpx;
  color: #2979ff;
  background-color: #e6f0ff;
  border-radius: 30rpx;
}

.btn-reserve::after {
  border: none;
}

.doctor-hospital-row {
  flex-direction: row;
  display: flex;
  flex-wrap: wrap;
  font-size: 24rpx;
  color: #666666;
  margin-bottom: 8rpx;
}

.hospital {
  margin-right: 10rpx;
}

.dept {
  color: #999999;
}

.doctor-goodat-row {
  flex-direction: row;
  display: flex;
  font-size: 22rpx;
  color: #999999;
  margin-bottom: 12rpx;
}

.goodat-label {
  color: #c0c4cc;
}

.goodat-text {
  flex: 1;
}

.doctor-tags-row {
  flex-direction: row;
  display: flex;
}

.tag {
  flex-direction: row;
  display: flex;
  align-items: center;
  padding: 8rpx 18rpx;
  border-radius: 24rpx;
  font-size: 22rpx;
  margin-right: 12rpx;
}

.tag-reserve {
  background-color: #e6f0ff;
  color: #2979ff;
}

.tag-online {
  background-color: #e8f8f2;
  color: #1abc9c;
}

.tag-dot {
  font-size: 22rpx;
  margin-right: 6rpx;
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
