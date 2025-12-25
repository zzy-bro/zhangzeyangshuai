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
				
			}
		},
		methods: {
			
		}
	}
</script>

<style>

</style>
