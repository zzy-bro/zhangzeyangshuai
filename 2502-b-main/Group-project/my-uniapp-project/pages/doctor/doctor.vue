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
          @input="onSearchInput"
        />
      </view>
      <view class="chat-icon" @click="goMessages">
        <text>💬</text>
        <view v-if="unreadMessageCount > 0" class="message-badge">{{ unreadMessageCount > 99 ? '99+' : unreadMessageCount }}</view>
      </view>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view
        class="filter-item sort-filter"
        :class="{ active: activeFilterIndex === 0 }"
        @click="toggleSortMenu"
      >
        <text class="filter-text">{{ sortTypeText }}</text>
        <text class="filter-arrow">▾</text>
      </view>
      
      <!-- 排序菜单 -->
      <view v-if="showSortMenu" class="sort-menu" @click.stop>
        <view
          v-for="(item, index) in sortOptions"
          :key="index"
          class="sort-menu-item"
          :class="{ active: sortType === item.value }"
          @click="selectSortType(item.value)"
        >
          <text class="sort-menu-text">{{ item.label }}</text>
          <text v-if="sortType === item.value" class="sort-menu-check">✓</text>
        </view>
      </view>
      
      <!-- 遮罩层 -->
      <view v-if="showSortMenu" class="sort-mask" @click="closeSortMenu"></view>
      <view
        class="filter-item"
        :class="{ active: activeFilterIndex === 1 }"
        @click="onFilterChange(1)"
      >
        <text class="filter-text">科室</text>
        <text class="filter-arrow">▾</text>
      </view>
      <view
        class="filter-item"
        :class="{ active: activeFilterIndex === 2 }"
        @click="onFilterChange(2)"
      >
        <text class="filter-text">疾病</text>
        <text class="filter-arrow">▾</text>
      </view>
      <view
        class="filter-item"
        :class="{ active: activeFilterIndex === 3 }"
        @click="onFilterChange(3)"
      >
        <text class="filter-text">筛选</text>
        <text class="filter-arrow">▾</text>
      </view>
    </view>

    <!-- 医生列表 - 瀑布流布局 -->
    <scroll-view class="doctor-list" scroll-y>
      <view class="waterfall-container">
        <view 
          v-for="(column, colIndex) in waterfallColumns" 
          :key="colIndex" 
          class="waterfall-column"
        >
          <view
            v-for="(doctor, index) in column"
            :key="doctor.id || index"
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
        </view>
      </view>
      
      <!-- 空结果提示 -->
      <view v-if="filteredDoctorList.length === 0 && keyword" class="empty-result">
        <text class="empty-text">未找到相关医生</text>
        <text class="empty-hint">请尝试其他关键词</text>
      </view>
    </scroll-view>

    <!-- 筛选弹窗 -->
    <uni-popup ref="filterPopup" type="right" :mask-click="true" @close="onFilterPopupClose">
      <view class="filter-popup">
        <scroll-view class="popup-content" scroll-y>
          <!-- 服务类型 -->
          <view class="filter-section">
            <text class="section-title">服务类型</text>
            <view class="filter-options-grid">
              <view 
                class="filter-option" 
                :class="{ active: filters.serviceType === '门诊预约' }" 
                @click="selectFilterOption('serviceType', '门诊预约')"
              >
                门诊预约
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.serviceType === '互联网医院' }" 
                @click="selectFilterOption('serviceType', '互联网医院')"
              >
                互联网医院
              </view>
            </view>
          </view>
          
          <!-- 医院等级 -->
          <view class="filter-section">
            <text class="section-title">医院等级</text>
            <view class="filter-options-grid">
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalLevel === '三甲医院' }" 
                @click="selectFilterOption('hospitalLevel', '三甲医院')"
              >
                三甲医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalLevel === '三级医院' }" 
                @click="selectFilterOption('hospitalLevel', '三级医院')"
              >
                三级医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalLevel === '二级医院' }" 
                @click="selectFilterOption('hospitalLevel', '二级医院')"
              >
                二级医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalLevel === '一级医院' }" 
                @click="selectFilterOption('hospitalLevel', '一级医院')"
              >
                一级医院
              </view>
            </view>
          </view>
          
          <!-- 距离 -->
          <view class="filter-section">
            <text class="section-title">距离</text>
            <view class="filter-options-grid">
              <view 
                class="filter-option" 
                :class="{ active: filters.distance === '5km内' }" 
                @click="selectFilterOption('distance', '5km内')"
              >
                5km内
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.distance === '10km内' }" 
                @click="selectFilterOption('distance', '10km内')"
              >
                10km内
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.distance === '20km内' }" 
                @click="selectFilterOption('distance', '20km内')"
              >
                20km内
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.distance === '50km内' }" 
                @click="selectFilterOption('distance', '50km内')"
              >
                50km内
              </view>
            </view>
          </view>
          
          <!-- 医院类型 -->
          <view class="filter-section">
            <text class="section-title">医院类型</text>
            <view class="filter-options-grid">
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '综合医院' }" 
                @click="selectFilterOption('hospitalType', '综合医院')"
              >
                综合医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '儿童医院' }" 
                @click="selectFilterOption('hospitalType', '儿童医院')"
              >
                儿童医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '骨科医院' }" 
                @click="selectFilterOption('hospitalType', '骨科医院')"
              >
                骨科医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '妇产医院' }" 
                @click="selectFilterOption('hospitalType', '妇产医院')"
              >
                妇产医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '口腔医院' }" 
                @click="selectFilterOption('hospitalType', '口腔医院')"
              >
                口腔医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '精神科医院' }" 
                @click="selectFilterOption('hospitalType', '精神科医院')"
              >
                精神科医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '肿瘤医院' }" 
                @click="selectFilterOption('hospitalType', '肿瘤医院')"
              >
                肿瘤医院
              </view>
              <view 
                class="filter-option" 
                :class="{ active: filters.hospitalType === '其他' }" 
                @click="selectFilterOption('hospitalType', '其他')"
              >
                其他
              </view>
            </view>
          </view>
          
          <!-- 底部按钮 -->
          <view class="popup-footer">
            <button class="footer-btn reset-btn" @click="resetFilters">重置</button>
            <button class="footer-btn confirm-btn" @click="applyFilters">确定</button>
          </view>
        </scroll-view>
      </view>
    </uni-popup>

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
			const allDoctorList = [
				{
					id: 1,
					name: '张医生',
					level: '主任医师',
					hospital: '北京大学第一医院',
					dept: '心血管内科',
					goodAt: '心血管疾病、心脏病、冠心病',
					avatar: '/static/doctor/doctor1.png',
					price: 50,
					appointmentCount: 2312,
					rating: 4.9,
					consultationCount: 542
				},
				{
					id: 2,
					name: '李医生',
					level: '副主任医师',
					hospital: '北京协和医院',
					dept: '神经内科',
					goodAt: '神经疾病、头痛、失眠',
					avatar: '/static/doctor/doctor1.png',
					price: 60,
					appointmentCount: 1856,
					rating: 4.8,
					consultationCount: 432
				},
				{
					id: 3,
					name: '王医生',
					level: '主治医师',
					hospital: '北京天坛医院',
					dept: '骨科',
					goodAt: '骨科疾病、骨折、关节疼痛',
					avatar: '/static/doctor/doctor1.png',
					price: 45,
					appointmentCount: 1523,
					rating: 4.7,
					consultationCount: 389
				},
				{
					id: 4,
					name: '刘医生',
					level: '主任医师',
					hospital: '北京朝阳医院',
					dept: '消化内科',
					goodAt: '消化系统疾病、胃炎、胃溃疡',
					avatar: '/static/doctor/doctor1.png',
					price: 55,
					appointmentCount: 2098,
					rating: 4.85,
					consultationCount: 512
				},
				{
					id: 5,
					name: '陈医生',
					level: '副主任医师',
					hospital: '北京友谊医院',
					dept: '皮肤科',
					goodAt: '皮肤病、湿疹、过敏',
					avatar: '/static/doctor/doctor1.png',
					price: 40,
					appointmentCount: 1245,
					rating: 4.75,
					consultationCount: 321
				},
				{
					id: 6,
					name: '赵医生',
					level: '主任医师',
					hospital: '北京同仁医院',
					dept: '眼科',
					goodAt: '眼科疾病、白内障、青光眼',
					avatar: '/static/doctor/doctor1.png',
					price: 65,
					appointmentCount: 2689,
					rating: 4.88,
					consultationCount: 623
				},
				{
					id: 7,
					name: '孙医生',
					level: '主治医师',
					hospital: '北京儿童医院',
					dept: '儿科',
					goodAt: '儿科疾病、小儿感冒、发育迟缓',
					avatar: '/static/doctor/doctor1.png',
					price: 50,
					appointmentCount: 3124,
					rating: 4.82,
					consultationCount: 756
				},
				{
					id: 8,
					name: '周医生',
					level: '副主任医师',
					hospital: '北京妇产医院',
					dept: '妇产科',
					goodAt: '妇科疾病、产科、不孕不育',
					avatar: '/static/doctor/doctor1.png',
					price: 58,
					appointmentCount: 1987,
					rating: 4.79,
					consultationCount: 498
				},
				{
					id: 9,
					name: '吴医生',
					level: '主任医师',
					hospital: '北京肿瘤医院',
					dept: '肿瘤内科',
					goodAt: '肿瘤诊断、化疗、靶向治疗',
					avatar: '/static/doctor/doctor1.png',
					price: 80,
					appointmentCount: 1456,
					rating: 4.91,
					consultationCount: 389
				},
				{
					id: 10,
					name: '郑医生',
					level: '主治医师',
					hospital: '北京口腔医院',
					dept: '口腔科',
					goodAt: '口腔疾病、牙齿矫正、种植牙',
					avatar: '/static/doctor/doctor1.png',
					price: 48,
					appointmentCount: 1678,
					rating: 4.73,
					consultationCount: 412
				},
				{
					id: 11,
					name: '钱医生',
					level: '副主任医师',
					hospital: '北京宣武医院',
					dept: '神经外科',
					goodAt: '神经外科手术、脑肿瘤、脑血管病',
					avatar: '/static/doctor/doctor1.png',
					price: 75,
					appointmentCount: 1123,
					rating: 4.86,
					consultationCount: 298
				},
				{
					id: 12,
					name: '马医生',
					level: '主任医师',
					hospital: '北京安贞医院',
					dept: '心外科',
					goodAt: '心脏外科手术、先天性心脏病',
					avatar: '/static/doctor/doctor1.png',
					price: 85,
					appointmentCount: 987,
					rating: 4.92,
					consultationCount: 245
				},
				{
					id: 13,
					name: '朱医生',
					level: '主治医师',
					hospital: '北京积水潭医院',
					dept: '烧伤科',
					goodAt: '烧伤治疗、创面修复、疤痕治疗',
					avatar: '/static/doctor/doctor1.png',
					price: 52,
					appointmentCount: 756,
					rating: 4.68,
					consultationCount: 187
				},
				{
					id: 14,
					name: '胡医生',
					level: '副主任医师',
					hospital: '北京中日友好医院',
					dept: '呼吸内科',
					goodAt: '呼吸系统疾病、哮喘、慢阻肺',
					avatar: '/static/doctor/doctor1.png',
					price: 56,
					appointmentCount: 2145,
					rating: 4.81,
					consultationCount: 534
				},
				{
					id: 15,
					name: '林医生',
					level: '主任医师',
					hospital: '北京301医院',
					dept: '内分泌科',
					goodAt: '糖尿病、甲状腺疾病、肥胖症',
					avatar: '/static/doctor/doctor1.png',
					price: 62,
					appointmentCount: 1789,
					rating: 4.84,
					consultationCount: 467
				},
				{
					id: 16,
					name: '黄医生',
					level: '主治医师',
					hospital: '北京302医院',
					dept: '感染科',
					goodAt: '感染性疾病、肝病、传染病',
					avatar: '/static/doctor/doctor1.png',
					price: 54,
					appointmentCount: 1345,
					rating: 4.76,
					consultationCount: 356
				},
				{
					id: 17,
					name: '杨医生',
					level: '副主任医师',
					hospital: '北京306医院',
					dept: '泌尿外科',
					goodAt: '泌尿系统疾病、肾结石、前列腺',
					avatar: '/static/doctor/doctor1.png',
					price: 59,
					appointmentCount: 1567,
					rating: 4.78,
					consultationCount: 423
				},
				{
					id: 18,
					name: '罗医生',
					level: '主任医师',
					hospital: '北京309医院',
					dept: '胸外科',
					goodAt: '胸部疾病、肺癌、食管癌',
					avatar: '/static/doctor/doctor1.png',
					price: 78,
					appointmentCount: 1098,
					rating: 4.87,
					consultationCount: 287
				},
				{
					id: 19,
					name: '高医生',
					level: '主治医师',
					hospital: '北京307医院',
					dept: '血液科',
					goodAt: '血液疾病、白血病、贫血',
					avatar: '/static/doctor/doctor1.png',
					price: 63,
					appointmentCount: 892,
					rating: 4.71,
					consultationCount: 234
				},
				{
					id: 20,
					name: '梁医生',
					level: '副主任医师',
					hospital: '北京308医院',
					dept: '康复科',
					goodAt: '康复治疗、运动损伤、康复训练',
					avatar: '/static/doctor/doctor1.png',
					price: 47,
					appointmentCount: 1234,
					rating: 4.74,
					consultationCount: 312
				}
			];
			
			return {
			theme: getCurrentTheme(),
			city: '北京',
			keyword: '',
			unreadMessageCount: 3, // 未读消息数量
			activeFilterIndex: -1,
			sortType: 'comprehensive', // 排序类型：comprehensive综合排序, price_asc价格从低到高, price_desc价格从高到低, appointment_desc预约量从高到低, rating_desc评分从高到低
			showSortMenu: false, // 是否显示排序菜单
			sortOptions: [
				{ label: '综合排序', value: 'comprehensive' },
				{ label: '价格从低到高', value: 'price_asc' },
				{ label: '价格从高到低', value: 'price_desc' },
				{ label: '预约量从高到低', value: 'appointment_desc' },
				{ label: '评分从高到低', value: 'rating_desc' }
			],
			// 筛选条件
			filters: {
				serviceType: null, // 服务类型
				hospitalLevel: null, // 医院等级
				distance: null, // 距离
				hospitalType: null // 医院类型
			},
			allDoctorList: allDoctorList,
			doctorList: allDoctorList
		}
	},
	computed: {
		sortTypeText() {
			const option = this.sortOptions.find(item => item.value === this.sortType);
			return option ? option.label : '综合排序';
		},
		// 瀑布流列数
		waterfallColumnCount() {
			// 根据屏幕宽度动态计算列数，移动端通常2列
			return 2;
		},
		// 瀑布流列数据
		waterfallColumns() {
			const list = this.filteredDoctorList;
			const columnCount = this.waterfallColumnCount;
			const columns = Array.from({ length: columnCount }, () => []);
			
			// 将医生列表分配到不同的列中
			list.forEach((doctor, index) => {
				// 简单轮询分配，也可以根据内容高度智能分配
				const columnIndex = index % columnCount;
				columns[columnIndex].push(doctor);
			});
			
			return columns;
		},
		filteredDoctorList() {
			let list = this.allDoctorList;
			
			// 搜索过滤
			if (this.keyword && this.keyword.trim() !== '') {
				const keyword = this.keyword.trim().toLowerCase();
				list = list.filter(doctor => {
					// 搜索医生姓名
					const nameMatch = doctor.name.toLowerCase().includes(keyword);
					// 搜索科室
					const deptMatch = doctor.dept.toLowerCase().includes(keyword);
					// 搜索医院
					const hospitalMatch = doctor.hospital.toLowerCase().includes(keyword);
					// 搜索擅长领域
					const goodAtMatch = doctor.goodAt.toLowerCase().includes(keyword);
					// 搜索职称
					const levelMatch = doctor.level.toLowerCase().includes(keyword);
					
					return nameMatch || deptMatch || hospitalMatch || goodAtMatch || levelMatch;
				});
			}
			
			// 筛选过滤
			list = list.filter(doctor => {
				const hospitalName = doctor.hospital || '';
				
				// 服务类型筛选（暂时跳过，因为医生数据中没有此字段）
				// if (this.filters.serviceType) {
				//   // 可以根据需要实现
				// }
				
				// 医院等级筛选
				if (this.filters.hospitalLevel) {
					const levelMap = {
						'三甲医院': ['三甲'],
						'三级医院': ['三甲', '三乙', '三丙', '三级'],
						'二级医院': ['二甲', '二乙', '二丙', '二级'],
						'一级医院': ['一甲', '一乙', '一丙', '一级']
					};
					const levels = levelMap[this.filters.hospitalLevel] || [];
					const hospitalLevel = this.getHospitalLevel(hospitalName);
					if (!levels.includes(hospitalLevel)) {
						return false;
					}
				}
				
				// 距离筛选（暂时跳过，因为医生数据中没有距离字段）
				// if (this.filters.distance) {
				//   // 可以根据需要实现
				// }
				
				// 医院类型筛选
				if (this.filters.hospitalType) {
					const hospitalType = this.getHospitalType(hospitalName);
					if (this.filters.hospitalType === '其他') {
						// 如果是"其他"，则匹配所有不在已知类型中的医院（即"未知"类型）
						if (hospitalType !== '未知') {
							return false;
						}
					} else {
						// 否则精确匹配
						if (hospitalType !== this.filters.hospitalType) {
							return false;
						}
					}
				}
				
				return true;
			});
			
			// 排序
			const sortedList = [...list];
			switch (this.sortType) {
				case 'price_asc':
					// 价格从低到高
					sortedList.sort((a, b) => a.price - b.price);
					break;
				case 'price_desc':
					// 价格从高到低
					sortedList.sort((a, b) => b.price - a.price);
					break;
				case 'appointment_desc':
					// 预约量从高到低
					sortedList.sort((a, b) => b.appointmentCount - a.appointmentCount);
					break;
				case 'rating_desc':
					// 评分从高到低
					sortedList.sort((a, b) => b.rating - a.rating);
					break;
				case 'comprehensive':
				default:
					// 综合排序：优先按评分和预约量的综合排序
					sortedList.sort((a, b) => {
						// 综合得分 = 评分 * 0.6 + 预约量归一化 * 0.4
						const scoreA = a.rating * 0.6 + (a.appointmentCount / 3000) * 0.4;
						const scoreB = b.rating * 0.6 + (b.appointmentCount / 3000) * 0.4;
						return scoreB - scoreA;
					});
					break;
			}
			
			return sortedList;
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
			// 搜索逻辑已通过computed实现
			console.log('搜索关键词:', this.keyword);
			if (this.keyword && this.keyword.trim() !== '') {
				const resultCount = this.filteredDoctorList.length;
				if (resultCount === 0) {
					uni.showToast({
						title: '未找到相关医生',
						icon: 'none'
					});
				}
			}
		},
		onSearchInput(e) {
			this.keyword = e.detail.value;
		},
		goChat() {
			uni.showToast({
				title: '客服功能开发中',
				icon: 'none'
			});
		},
		goMessages() {
			uni.navigateTo({
				url: '/pages/mine/messages'
			});
		},
		toggleSortMenu() {
			// 关闭其他菜单
			if (this.activeFilterIndex !== 0) {
				this.activeFilterIndex = 0;
			}
			// 切换排序菜单
			this.showSortMenu = !this.showSortMenu;
		},
		closeSortMenu() {
			this.showSortMenu = false;
		},
		selectSortType(type) {
			this.sortType = type;
			this.showSortMenu = false;
		},
		onFilterChange(index) {
			// 关闭排序菜单
			this.showSortMenu = false;
			
			// 切换激活状态
			if (this.activeFilterIndex === index) {
				this.activeFilterIndex = -1;
			} else {
				this.activeFilterIndex = index;
			}
			
			// 根据筛选类型执行相应操作
			switch (index) {
				case 0:
					// 综合排序（已在toggleSortMenu中处理）
					break;
				case 1:
					// 科室
					uni.navigateTo({
						url: '/pages/doctor/department'
					});
					break;
				case 2:
					// 疾病
					uni.navigateTo({
						url: '/pages/doctor/disease'
					});
					break;
				case 3:
					// 筛选
					this.toggleFilterPopup();
					break;
			}
		},
		goDoctorDetail(doctor) {
			// 传递完整的医生信息
			const doctorData = encodeURIComponent(JSON.stringify(doctor));
			uni.navigateTo({
				url: `/pages/doctor/detail?doctor=${doctorData}`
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
		},
		toggleFilterPopup() {
			// 关闭排序菜单
			this.showSortMenu = false;
			// 切换筛选弹窗
			if (this.$refs.filterPopup) {
				this.$refs.filterPopup.open();
			}
		},
		closeFilterPopup() {
			if (this.$refs.filterPopup) {
				this.$refs.filterPopup.close();
			}
		},
		onFilterPopupClose() {
			// 弹窗关闭时的处理
		},
		selectFilterOption(key, value) {
			// 切换选中状态，如果已选中则取消
			if (this.filters[key] === value) {
				this.filters[key] = null;
			} else {
				this.filters[key] = value;
			}
		},
		resetFilters() {
			// 重置所有筛选条件
			this.filters = {
				serviceType: null,
				hospitalLevel: null,
				distance: null,
				hospitalType: null
			};
		},
		applyFilters() {
			// 应用筛选条件
			this.closeFilterPopup();
			// 筛选逻辑已在computed中实现，这里不需要额外操作
		},
		// 从医院名称中提取医院等级
		getHospitalLevel(hospitalName) {
			if (!hospitalName) return '';
			// 常见三甲医院
			const sanjiaHospitals = ['北京大学第一医院', '北京协和医院', '北京天坛医院', '北京朝阳医院', 
				'北京友谊医院', '北京同仁医院', '北京301医院', '北京安贞医院', '北京中日友好医院'];
			if (sanjiaHospitals.some(h => hospitalName.includes(h))) {
				return '三甲';
			}
			// 检查名称中是否包含等级信息
			if (hospitalName.includes('三甲') || hospitalName.includes('三级甲等')) {
				return '三甲';
			} else if (hospitalName.includes('三乙') || hospitalName.includes('三级乙等')) {
				return '三乙';
			} else if (hospitalName.includes('三丙') || hospitalName.includes('三级丙等')) {
				return '三丙';
			} else if (hospitalName.includes('三级')) {
				return '三级';
			} else if (hospitalName.includes('二甲') || hospitalName.includes('二级甲等')) {
				return '二甲';
			} else if (hospitalName.includes('二乙') || hospitalName.includes('二级乙等')) {
				return '二乙';
			} else if (hospitalName.includes('二丙') || hospitalName.includes('二级丙等')) {
				return '二丙';
			} else if (hospitalName.includes('二级')) {
				return '二级';
			} else if (hospitalName.includes('一甲') || hospitalName.includes('一级甲等')) {
				return '一甲';
			} else if (hospitalName.includes('一乙') || hospitalName.includes('一级乙等')) {
				return '一乙';
			} else if (hospitalName.includes('一丙') || hospitalName.includes('一级丙等')) {
				return '一丙';
			} else if (hospitalName.includes('一级')) {
				return '一级';
			}
			// 默认返回空字符串，表示未知等级
			return '';
		},
		// 从医院名称中提取医院类型
		getHospitalType(hospitalName) {
			if (!hospitalName) return '未知';
			if (hospitalName.includes('儿童医院')) {
				return '儿童医院';
			} else if (hospitalName.includes('骨科医院')) {
				return '骨科医院';
			} else if (hospitalName.includes('妇产医院')) {
				return '妇产医院';
			} else if (hospitalName.includes('口腔医院')) {
				return '口腔医院';
			} else if (hospitalName.includes('精神') || hospitalName.includes('心理')) {
				return '精神科医院';
			} else if (hospitalName.includes('肿瘤')) {
				return '肿瘤医院';
			} else if (hospitalName.includes('医院')) {
				// 如果包含"医院"但不匹配上述类型，默认为综合医院
				return '综合医院';
			}
			return '未知';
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
		position: relative;
		
		.message-badge {
			position: absolute;
			top: -4rpx;
			right: -4rpx;
			min-width: 32rpx;
			height: 32rpx;
			padding: 0 8rpx;
			background-color: #ff4444;
			color: #ffffff;
			border-radius: 16rpx;
			font-size: 20rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
			border: 2rpx solid #ffffff;
		}
	}
}

/* 筛选栏 */
.filter-bar {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: var(--bg-color);
	gap: 20rpx;
	transition: background-color 0.3s ease;
	position: relative;
	
	.filter-item {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
		padding: 0 20rpx;
		background-color: var(--card-bg);
		border-radius: 12rpx;
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
		cursor: pointer;
		transition: all 0.3s ease;
		
		&.active {
			background-color: var(--primary-color);
			
			.filter-text {
				color: #ffffff;
				font-weight: 600;
			}
			
			.filter-arrow {
				color: #ffffff;
			}
		}
		
		.filter-text {
			font-size: 26rpx;
			color: var(--text-color);
			margin-right: 6rpx;
			transition: color 0.3s ease;
		}
		
		.filter-arrow {
			font-size: 18rpx;
			color: var(--text-color-secondary);
			transition: color 0.3s ease;
		}
		
		&.sort-filter {
			position: relative;
			z-index: 10;
		}
	}
	
	/* 排序菜单 */
	.sort-menu {
		position: absolute;
		top: 100%;
		left: 30rpx;
		right: calc(75% + 20rpx);
		background-color: var(--card-bg);
		border-radius: 12rpx;
		box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.15);
		margin-top: 8rpx;
		z-index: 100;
		overflow: hidden;
		
		.sort-menu-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 24rpx 30rpx;
			border-bottom: 1rpx solid var(--border-color);
			cursor: pointer;
			transition: background-color 0.2s ease;
			
			&:last-child {
				border-bottom: none;
			}
			
			&:active {
				background-color: var(--bg-color);
			}
			
			&.active {
				background-color: rgba(74, 144, 226, 0.1);
				
				.sort-menu-text {
					color: var(--primary-color);
					font-weight: 600;
				}
				
				.sort-menu-check {
					color: var(--primary-color);
				}
			}
			
			.sort-menu-text {
				font-size: 28rpx;
				color: var(--text-color);
				transition: color 0.2s ease;
			}
			
			.sort-menu-check {
				font-size: 32rpx;
				color: var(--primary-color);
				font-weight: bold;
			}
		}
	}
	
	/* 遮罩层 */
	.sort-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 99;
		background-color: transparent;
	}
}

/* 医生列表 */
.doctor-list {
	flex: 1;
	padding: 20rpx 15rpx;
	box-sizing: border-box;
	overflow-y: auto;
	-webkit-overflow-scrolling: touch;
}

/* 瀑布流容器 */
.waterfall-container {
	display: flex;
	flex-direction: row;
	align-items: flex-start;
	gap: 20rpx;
}

/* 瀑布流列 */
.waterfall-column {
	flex: 1;
	display: flex;
	flex-direction: column;
	min-width: 0;
}

/* 医生卡片 */
.doctor-card {
	display: flex;
	flex-direction: column;
	background-color: var(--card-bg);
	border-radius: 16rpx;
	padding: 20rpx;
	margin-bottom: 20rpx;
	box-shadow: 0 4rpx 12rpx var(--shadow-color);
	transition: background-color 0.3s ease, box-shadow 0.3s ease;
	width: 100%;
	box-sizing: border-box;
	
	.doctor-left {
		width: 100%;
		margin-bottom: 16rpx;
		display: flex;
		justify-content: center;
		
		.doctor-avatar {
			width: 100%;
			height: 300rpx;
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
				padding: 12rpx 28rpx;
				background-color: var(--primary-color);
				color: #ffffff;
				border-radius: 40rpx;
				font-size: 26rpx;
				font-weight: 500;
				border: none;
				height: 56rpx;
				line-height: 32rpx;
				min-width: 100rpx;
				white-space: nowrap;
				box-sizing: border-box;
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
				padding: 10rpx 20rpx;
				border-radius: 8rpx;
				font-size: 24rpx;
				height: 56rpx;
				box-sizing: border-box;
				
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

/* 空结果提示 */
.empty-result {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 100rpx 30rpx;
	
	.empty-text {
		font-size: 32rpx;
		color: var(--text-color-secondary);
		margin-bottom: 16rpx;
		transition: color 0.3s ease;
	}
	
	.empty-hint {
		font-size: 26rpx;
		color: var(--text-color-tertiary);
		transition: color 0.3s ease;
	}
}

/* 筛选弹窗样式 */
.filter-popup {
	background: var(--card-bg);
	border-radius: 0;
	width: 600rpx;
	height: 100vh;
	display: flex;
	flex-direction: column;
	transition: background-color 0.3s ease;
	overflow: hidden;
}

.filter-popup .popup-header {
	display: flex;
	align-items: center;
	padding: 30rpx 20rpx;
	border-bottom: 1rpx solid var(--border-color);
	transition: border-color 0.3s ease;
	flex-shrink: 0;
}

.filter-popup .popup-header .popup-title {
	font-size: 32rpx;
	font-weight: bold;
	color: var(--text-color);
	transition: color 0.3s ease;
}

.filter-popup .popup-content {
	flex: 1;
	overflow-y: auto;
	padding: 20rpx;
	min-height: 0;
	box-sizing: border-box;
}

.filter-popup .filter-section {
	margin-bottom: 30rpx;
}

.filter-popup .filter-section .section-title {
	font-size: 30rpx;
	font-weight: bold;
	color: var(--text-color);
	display: block;
	margin-bottom: 20rpx;
	transition: color 0.3s ease;
}

.filter-popup .filter-section .filter-options-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 20rpx;
}

.filter-popup .filter-section .filter-options-grid .filter-option {
	background: #ffffff;
	color: var(--text-color);
	font-size: 28rpx;
	padding: 20rpx 16rpx;
	border-radius: 40rpx;
	border: 1rpx solid #e0e0e0;
	text-align: center;
	transition: all 0.2s ease;
	cursor: pointer;
	min-height: 64rpx;
	display: flex;
	align-items: center;
	justify-content: center;
}

.filter-popup .filter-section .filter-options-grid .filter-option.active {
	background: #4A90E2;
	color: #ffffff;
	font-weight: bold;
	border-color: #4A90E2;
}

.filter-popup .filter-section .filter-options-grid .filter-option:active {
	transform: scale(0.95);
}

.filter-popup .popup-footer {
	display: flex;
	gap: 20rpx;
	padding: 20rpx 0;
	margin-top: 20rpx;
	background: transparent;
}

.filter-popup .popup-footer .footer-btn {
	flex: 1;
	height: 80rpx;
	border: none;
	border-radius: 40rpx;
	font-size: 30rpx;
	font-weight: bold;
}

.filter-popup .popup-footer .footer-btn.reset-btn {
	background: #E3F2FD;
	color: #4A90E2;
	transition: background-color 0.3s ease, color 0.3s ease;
}

.filter-popup .popup-footer .footer-btn.confirm-btn {
	background: var(--primary-color);
	color: #ffffff;
}
</style>
