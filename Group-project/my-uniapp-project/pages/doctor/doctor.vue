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
			theme: getCurrentTheme(),
			city: '北京',
			keyword: '',
			activeFilterIndex: -1,
			filters: [
				{ type: 'dept', label: '科室', value: '' },
				{ type: 'disease', label: '疾病', value: '' },
				{ type: 'hospital', label: '医院', value: '' },
				{ type: 'sort', label: '排序', value: '' }
			],
			doctorList: [
				{
					id: 1,
					name: '张医生',
					level: '主任医师',
					hospital: '北京大学第一医院',
					dept: '心血管内科',
					goodAt: '心血管疾病、心脏病、冠心病',
					avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
					price: 50
				},
				{
					id: 2,
					name: '李医生',
					level: '副主任医师',
					hospital: '北京协和医院',
					dept: '神经内科',
					goodAt: '神经疾病、头痛、失眠',
					avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
					price: 60
				},
				{
					id: 3,
					name: '王医生',
					level: '主治医师',
					hospital: '北京天坛医院',
					dept: '骨科',
					goodAt: '骨科疾病、骨折、关节疼痛',
					avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
					price: 45
				},
				{
					id: 4,
					name: '刘医生',
					level: '主任医师',
					hospital: '北京朝阳医院',
					dept: '消化内科',
					goodAt: '消化系统疾病、胃炎、胃溃疡',
					avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
					price: 55
				},
				{
					id: 5,
					name: '陈医生',
					level: '副主任医师',
					hospital: '北京友谊医院',
					dept: '皮肤科',
					goodAt: '皮肤病、湿疹、过敏',
					avatar: 'https://dummyimage.com/120x120/4a90e2/ffffff&text=医生',
					price: 40
				}
			]
		}
	},
	onShow() {
		// 监听主题变更
		uni.$on('themeChange', this.updateTheme);
		this.updateTheme();
		
		// 监听城市变更
		uni.$on('cityChanged', this.onCityChanged);
		
		// 加载城市信息
		this.loadCity();
	},
	onHide() {
		uni.$off('themeChange', this.updateTheme);
		uni.$off('cityChanged', this.onCityChanged);
	},
	methods: {
		updateTheme(theme) {
			try {
				this.theme = theme || getCurrentTheme();
				// 使用 $nextTick 确保在正确的渲染周期更新
				this.$nextTick(() => {
					// 仅在必要时强制更新
					if (this.$forceUpdate && typeof this.$forceUpdate === 'function') {
						this.$forceUpdate();
					}
				});
			} catch (e) {
				console.warn('主题更新失败:', e);
				// 即使出错也更新主题数据
				this.theme = getCurrentTheme();
			}
		},
		chooseCity() {
			uni.navigateTo({
				url: '/pages/city/index'
			});
		},
		onSearch() {
			// 搜索逻辑
			console.log('搜索关键词:', this.keyword);
			uni.showToast({
				title: '搜索功能开发中',
				icon: 'none'
			});
		},
		goChat() {
			uni.showToast({
				title: '客服功能开发中',
				icon: 'none'
			});
		},
		onFilterChange(index) {
			this.activeFilterIndex = index;
			const filter = this.filters[index];
			
			// 根据筛选类型跳转到对应页面
			switch (filter.type) {
				case 'dept':
					uni.navigateTo({
						url: '/pages/doctor/department'
					});
					break;
				case 'disease':
					uni.navigateTo({
						url: '/pages/doctor/disease'
					});
					break;
				case 'hospital':
					uni.showToast({
						title: '医院筛选开发中',
						icon: 'none'
					});
					break;
				case 'sort':
					uni.showToast({
						title: '排序功能开发中',
						icon: 'none'
					});
					break;
			}
		},
		getFilterText(index, item) {
			if (item.value) {
				return item.value;
			}
			return item.label;
		},
		goDoctorDetail(doctor) {
			uni.navigateTo({
				url: `/pages/doctor/detail?id=${doctor.id}`
			});
		},
		onReserve(doctor) {
			uni.navigateTo({
				url: `/pages/doctor/appointment?doctorId=${doctor.id}`
			});
		},
		onConsult(doctor) {
			uni.showToast({
				title: '在线咨询功能开发中',
				icon: 'none'
			});
		},
		loadCity() {
			// 从本地存储加载城市信息
			try {
				const savedCity = uni.getStorageSync('currentCity');
				if (savedCity) {
					this.city = savedCity;
				}
			} catch (e) {
				console.warn('加载城市信息失败:', e);
			}
		},
		onCityChanged(cityName) {
			this.city = cityName;
		}
		}
	}
</script>

<style lang="scss">
.page {
	height: 100vh;
	display: flex;
	flex-direction: column;
	background-color: var(--bg-color);
	transition: background-color 0.3s ease;
	overflow: hidden;
}

/* 顶部搜索栏 */
.header {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	padding: 20rpx 30rpx;
	padding-left: 30rpx;
	padding-right: 30rpx;
	background-color: var(--card-bg);
	border-bottom: 1rpx solid var(--border-color);
	transition: background-color 0.3s ease, border-color 0.3s ease;
	
	.city {
		display: flex;
		align-items: center;
		margin-right: 20rpx;
		
		.city-name {
			font-size: 28rpx;
			color: var(--text-color);
			margin-right: 8rpx;
			transition: color 0.3s ease;
		}
		
		.city-arrow {
			font-size: 20rpx;
			color: var(--text-color-secondary);
			transition: color 0.3s ease;
		}
	}
	
	.search-box {
		flex: 1;
		display: flex;
		align-items: center;
		background-color: var(--bg-color);
		border-radius: 40rpx;
		padding: 12rpx 20rpx;
		transition: background-color 0.3s ease;
		
		.icon-search {
			font-size: 32rpx;
			margin-right: 12rpx;
		}
		
		.search-input {
			flex: 1;
			font-size: 28rpx;
			color: var(--text-color);
			transition: color 0.3s ease;
		}
		
		.search-placeholder {
			color: var(--text-color-tertiary);
		}
	}
	
	.chat-icon {
		width: 60rpx;
		height: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 20rpx;
		font-size: 36rpx;
	}
}

/* 筛选栏 */
.filter-bar {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	padding: 0 30rpx;
	padding-left: 30rpx;
	padding-right: 30rpx;
	background-color: var(--card-bg);
	border-bottom: 1rpx solid var(--border-color);
	transition: background-color 0.3s ease, border-color 0.3s ease;
	
	.filter-item {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24rpx 0;
		cursor: pointer;
		
		&.active {
			.filter-text {
				color: var(--primary-color);
				font-weight: 600;
			}
		}
		
		.filter-text {
			font-size: 26rpx;
			color: var(--text-color-secondary);
			margin-right: 8rpx;
			transition: color 0.3s ease;
		}
		
		.filter-arrow {
			font-size: 20rpx;
			color: var(--text-color-tertiary);
			transition: color 0.3s ease;
		}
	}
}

/* 医生列表 */
.doctor-list {
	flex: 1;
	padding: 20rpx 30rpx;
	padding-left: 30rpx;
	padding-right: 30rpx;
	box-sizing: border-box;
	overflow-y: auto;
	-webkit-overflow-scrolling: touch;
}

/* 医生卡片 */
.doctor-card {
	display: flex;
	background-color: var(--card-bg);
	border-radius: 16rpx;
	padding: 30rpx;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 12rpx var(--shadow-color);
	transition: background-color 0.3s ease, box-shadow 0.3s ease;
	
	.doctor-left {
		margin-right: 24rpx;
		
		.doctor-avatar {
			width: 120rpx;
			height: 120rpx;
			border-radius: 12rpx;
		}
	}
	
	.doctor-right {
		flex: 1;
		display: flex;
		flex-direction: column;
		
		.doctor-header-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 12rpx;
			
			.doctor-title-box {
				display: flex;
				align-items: center;
				
				.doctor-name {
					font-size: 32rpx;
					font-weight: 700;
					color: var(--text-color);
					margin-right: 12rpx;
					transition: color 0.3s ease;
				}
				
				.doctor-level {
					font-size: 24rpx;
					color: var(--text-color-secondary);
					transition: color 0.3s ease;
				}
			}
			
			.btn-reserve {
				padding: 8rpx 24rpx;
				background-color: var(--primary-color);
				color: #ffffff;
				border-radius: 8rpx;
				font-size: 24rpx;
				border: none;
			}
		}
		
		.doctor-hospital-row {
			display: flex;
			align-items: center;
			margin-bottom: 12rpx;
			
			.hospital {
				font-size: 26rpx;
				color: var(--text-color-secondary);
				margin-right: 12rpx;
				transition: color 0.3s ease;
			}
			
			.dept {
				font-size: 26rpx;
				color: var(--text-color-secondary);
				transition: color 0.3s ease;
			}
		}
		
		.doctor-goodat-row {
			display: flex;
			align-items: flex-start;
			margin-bottom: 16rpx;
			
			.goodat-label {
				font-size: 24rpx;
				color: var(--text-color-tertiary);
				margin-right: 8rpx;
				transition: color 0.3s ease;
			}
			
			.goodat-text {
				flex: 1;
				font-size: 24rpx;
				color: var(--text-color-tertiary);
				transition: color 0.3s ease;
			}
		}
		
		.doctor-tags-row {
			display: flex;
			align-items: center;
			gap: 16rpx;
			
			.tag {
				display: flex;
				align-items: center;
				padding: 6rpx 16rpx;
				border-radius: 8rpx;
				font-size: 22rpx;
				
				.tag-dot {
					font-size: 16rpx;
					margin-right: 6rpx;
				}
				
				&.tag-reserve {
					background-color: rgba(74, 144, 226, 0.1);
					color: var(--primary-color);
				}
				
				&.tag-online {
					background-color: rgba(255, 152, 0, 0.1);
					color: #ff9800;
				}
			}
		}
	}
}
</style>
