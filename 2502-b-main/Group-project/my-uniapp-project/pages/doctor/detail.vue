<template>
  <view class="page">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-back" @click="goBack">
        <text class="back-icon">‹</text>
      </view>
      <view class="nav-actions">
        <view class="nav-action-btn" @click="toggleFavorite">
          <text class="action-icon" :class="{ favorited: isFavorited }">{{ isFavorited ? '★' : '☆' }}</text>
        </view>
        <view class="nav-action-btn" @click="shareDoctor">
          <text class="action-icon">↗</text>
        </view>
      </view>
    </view>
    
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

      <!-- 医疗服务内容 -->
      <view v-if="activeTabIndex === 1" class="medical-services-content">
        <view class="service-item" @click="goExpertConsultation">
          <view class="service-icon expert-icon">
            <view class="icon-chat"></view>
          </view>
          <view class="service-info">
            <text class="service-title">专家问诊</text>
            <text class="service-desc">48小时内可追问咨询</text>
          </view>
          <view class="service-price">
            <text class="current-price">¥49/次</text>
            <text class="original-price">¥100/次</text>
          </view>
          <text class="arrow-icon">›</text>
        </view>
        
        <view class="service-item disabled">
          <view class="service-icon rehab-icon">
            <view class="icon-phone"></view>
          </view>
          <view class="service-info">
            <text class="service-title">康复电话</text>
            <text class="service-desc">诊后康复,专家随访电话服务</text>
          </view>
          <text class="service-status">暂未开通</text>
          <text class="arrow-icon">›</text>
        </view>
      </view>

      <!-- 患者评价内容 -->
      <view v-if="activeTabIndex === 2" class="reviews-content">
        <view class="section-header">
          <text class="section-title">患者评价</text>
          <text class="view-more" @click="viewMoreReviews">查看更多></text>
        </view>
        <view
          v-for="(review, index) in reviews"
          :key="index"
          class="review-item"
        >
          <view class="review-stars">
            <text
              v-for="i in 5"
              :key="i"
              class="star"
              :class="{ active: i <= review.rating }"
            >★</text>
          </view>
          <text class="review-text">{{ review.comment }}</text>
          <view class="review-meta">
            <text class="reviewer">{{ review.reviewer }} {{ review.type }}</text>
            <text class="review-dept">{{ review.department }}</text>
            <text class="review-date">{{ review.date }}</text>
          </view>
        </view>
      </view>

      <!-- 问诊历史内容 -->
      <view v-if="activeTabIndex === 3" class="consultation-history-content">
        <view class="section-header">
          <text class="section-title">历史问诊</text>
          <text class="view-more" @click="viewMoreHistory">查看更多></text>
        </view>
        <view
          v-for="(consultation, index) in consultationHistory"
          :key="index"
          class="consultation-item"
          @click="viewConsultationDetail(consultation)"
        >
          <text class="consultation-question">{{ consultation.patientInfo }} {{ consultation.question }}</text>
          <text class="consultation-reply">{{ consultation.reply }}</text>
          <text class="consultation-date">{{ consultation.date }}</text>
        </view>
      </view>

      <!-- 医生文章内容 -->
      <view v-if="activeTabIndex === 4" class="articles-content">
        <view class="section-header">
          <text class="section-title">医生文章</text>
          <text class="view-more" @click="viewMoreArticles">查看更多></text>
        </view>
        <view
          v-for="(article, index) in articles"
          :key="index"
          class="article-item"
          @click="viewArticle(article)"
        >
          <view class="article-content">
            <text class="article-title">{{ article.title }}</text>
            <text class="article-subtitle">{{ article.subtitle }}</text>
            <view class="article-meta">
              <text class="article-reads">{{ article.readCount }}阅读</text>
              <text class="article-date">{{ article.date }}</text>
            </view>
          </view>
          <view class="article-image">
            <image :src="article.image" mode="aspectFill" class="article-img"></image>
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
      ],
      isFavorited: false, // 是否已收藏
      reviews: [
        {
          rating: 5,
          comment: '医生很有耐心,不错不错,感谢',
          reviewer: '王先生',
          type: '门诊挂号',
          department: '神经内科',
          date: '2020-03-03'
        },
        {
          rating: 4,
          comment: '医生很有耐心,不错不错,感谢',
          reviewer: '王先生',
          type: '门诊挂号',
          department: '内分泌科',
          date: '2020-03-02'
        },
        {
          rating: 3,
          comment: '问诊速度有点快,希望能和医生沟通的更久',
          reviewer: '王先生',
          type: '互联网预约',
          department: '肿瘤科',
          date: '2020-03-02'
        },
        {
          rating: 5,
          comment: '在线看病很方便,药品药单直接邮寄到家很快',
          reviewer: '李女士',
          type: '互联网预约',
          department: '内分泌科',
          date: '2020-03-01'
        }
      ],
      consultationHistory: [
        {
          patientInfo: '男(31岁)',
          question: '/甲状腺肿瘤:红肿疼痛如何缓解?',
          reply: '[医生回复]您好,根据您的症状描述为您...',
          date: '2020-03-02'
        },
        {
          patientInfo: '男(42岁)',
          question: '/内分泌紊乱失眠应该如何调理',
          reply: '[医生回复]您好,根据您的症状描述为您...',
          date: '2020-03-02'
        },
        {
          patientInfo: '男(27岁)',
          question: '/甲状腺肿瘤:红肿疼痛如何缓解?',
          reply: '[医生回复]您好,根据您的症状描述为您...',
          date: '2020-03-02'
        },
        {
          patientInfo: '男(42岁)',
          question: '/内分泌紊乱失眠应该如何调理',
          reply: '[医生回复]您好,根据您的症状描述为您...',
          date: '2020-03-02'
        }
      ],
      articles: [
        {
          id: 1,
          title: '空腹能不能吃汤圆? 无糖汤圆不"胖人"吗?',
          subtitle: '元宵吃汤圆,有什么禁忌吗?',
          readCount: '8908',
          date: '2020-03-03',
          image: '/static/logo.png'
        },
        {
          id: 2,
          title: '空腹能不能吃汤圆? 无糖汤圆不"胖人"吗?',
          subtitle: '元宵吃汤圆,有什么禁忌吗?',
          readCount: '8908',
          date: '2020-03-03',
          image: '/static/logo.png'
        },
        {
          id: 3,
          title: '空腹能不能吃汤圆? 无糖汤圆不"胖人"吗?',
          subtitle: '元宵吃汤圆,有什么禁忌吗?',
          readCount: '8908',
          date: '2020-03-03',
          image: '/static/logo.png'
        },
        {
          id: 4,
          title: '空腹能不能吃汤圆? 无糖汤圆不"胖人"吗?',
          subtitle: '元宵吃汤圆,有什么禁忌吗?',
          readCount: '8908',
          date: '2020-03-03',
          image: '/static/logo.png'
        }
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
        // 如果解析失败，尝试根据ID查找
        if (options.id) {
          this.loadDoctorById(options.id);
        } else {
          this.initDefaultDoctor();
        }
      }
    } else if (options.id) {
      // 如果只传递了ID，根据ID查找医生
      this.loadDoctorById(options.id);
    } else {
      this.initDefaultDoctor();
    }
  },
  methods: {
    // 根据ID加载医生信息
    loadDoctorById(doctorId) {
      // 这里应该从服务器或本地数据中查找
      // 暂时使用模拟数据，实际应该调用API
      const allDoctors = [
        { id: 1, name: '张医生', level: '主任医师', hospital: '北京大学第一医院', dept: '心血管内科', goodAt: '心血管疾病、心脏病、冠心病', avatar: '/static/doctor/doctor1.png', appointmentCount: 2312, consultationCount: 542, followCount: '32k' },
        { id: 2, name: '李医生', level: '副主任医师', hospital: '北京协和医院', dept: '神经内科', goodAt: '神经疾病、头痛、失眠', avatar: '/static/doctor/doctor1.png', appointmentCount: 1856, consultationCount: 432, followCount: '28k' },
        { id: 3, name: '王医生', level: '主治医师', hospital: '北京天坛医院', dept: '骨科', goodAt: '骨科疾病、骨折、关节疼痛', avatar: '/static/doctor/doctor1.png', appointmentCount: 1523, consultationCount: 389, followCount: '25k' },
        { id: 4, name: '刘医生', level: '主任医师', hospital: '北京朝阳医院', dept: '消化内科', goodAt: '消化系统疾病、胃炎、胃溃疡', avatar: '/static/doctor/doctor1.png', appointmentCount: 2098, consultationCount: 512, followCount: '30k' },
        { id: 5, name: '陈医生', level: '副主任医师', hospital: '北京友谊医院', dept: '皮肤科', goodAt: '皮肤病、湿疹、过敏', avatar: '/static/doctor/doctor1.png', appointmentCount: 1245, consultationCount: 321, followCount: '22k' },
        { id: 6, name: '赵医生', level: '主任医师', hospital: '北京同仁医院', dept: '眼科', goodAt: '眼科疾病、白内障、青光眼', avatar: '/static/doctor/doctor1.png', appointmentCount: 2689, consultationCount: 623, followCount: '35k' },
        { id: 7, name: '孙医生', level: '主治医师', hospital: '北京儿童医院', dept: '儿科', goodAt: '儿科疾病、小儿感冒、发育迟缓', avatar: '/static/doctor/doctor1.png', appointmentCount: 3124, consultationCount: 756, followCount: '40k' },
        { id: 8, name: '周医生', level: '副主任医师', hospital: '北京妇产医院', dept: '妇产科', goodAt: '妇科疾病、产科、不孕不育', avatar: '/static/doctor/doctor1.png', appointmentCount: 1987, consultationCount: 498, followCount: '29k' },
        { id: 9, name: '吴医生', level: '主任医师', hospital: '北京肿瘤医院', dept: '肿瘤内科', goodAt: '肿瘤诊断、化疗、靶向治疗', avatar: '/static/doctor/doctor1.png', appointmentCount: 1456, consultationCount: 389, followCount: '20k' },
        { id: 10, name: '郑医生', level: '主治医师', hospital: '北京口腔医院', dept: '口腔科', goodAt: '口腔疾病、牙齿矫正、种植牙', avatar: '/static/doctor/doctor1.png', appointmentCount: 1678, consultationCount: 412, followCount: '24k' },
        { id: 11, name: '钱医生', level: '副主任医师', hospital: '北京宣武医院', dept: '神经外科', goodAt: '神经外科手术、脑肿瘤、脑血管病', avatar: '/static/doctor/doctor1.png', appointmentCount: 1123, consultationCount: 298, followCount: '18k' },
        { id: 12, name: '马医生', level: '主任医师', hospital: '北京安贞医院', dept: '心外科', goodAt: '心脏外科手术、先天性心脏病', avatar: '/static/doctor/doctor1.png', appointmentCount: 987, consultationCount: 245, followCount: '16k' },
        { id: 13, name: '朱医生', level: '主治医师', hospital: '北京积水潭医院', dept: '烧伤科', goodAt: '烧伤治疗、创面修复、疤痕治疗', avatar: '/static/doctor/doctor1.png', appointmentCount: 756, consultationCount: 187, followCount: '14k' },
        { id: 14, name: '胡医生', level: '副主任医师', hospital: '北京中日友好医院', dept: '呼吸内科', goodAt: '呼吸系统疾病、哮喘、慢阻肺', avatar: '/static/doctor/doctor1.png', appointmentCount: 2145, consultationCount: 534, followCount: '31k' },
        { id: 15, name: '林医生', level: '主任医师', hospital: '北京301医院', dept: '内分泌科', goodAt: '糖尿病、甲状腺疾病、肥胖症', avatar: '/static/doctor/doctor1.png', appointmentCount: 1789, consultationCount: 467, followCount: '27k' },
        { id: 16, name: '黄医生', level: '主治医师', hospital: '北京302医院', dept: '感染科', goodAt: '感染性疾病、肝病、传染病', avatar: '/static/doctor/doctor1.png', appointmentCount: 1345, consultationCount: 356, followCount: '21k' },
        { id: 17, name: '杨医生', level: '副主任医师', hospital: '北京306医院', dept: '泌尿外科', goodAt: '泌尿系统疾病、肾结石、前列腺', avatar: '/static/doctor/doctor1.png', appointmentCount: 1567, consultationCount: 423, followCount: '23k' },
        { id: 18, name: '罗医生', level: '主任医师', hospital: '北京309医院', dept: '胸外科', goodAt: '胸部疾病、肺癌、食管癌', avatar: '/static/doctor/doctor1.png', appointmentCount: 1098, consultationCount: 287, followCount: '17k' },
        { id: 19, name: '高医生', level: '主治医师', hospital: '北京307医院', dept: '血液科', goodAt: '血液疾病、白血病、贫血', avatar: '/static/doctor/doctor1.png', appointmentCount: 892, consultationCount: 234, followCount: '15k' },
        { id: 20, name: '梁医生', level: '副主任医师', hospital: '北京308医院', dept: '康复科', goodAt: '康复治疗、运动损伤、康复训练', avatar: '/static/doctor/doctor1.png', appointmentCount: 1234, consultationCount: 312, followCount: '19k' }
      ];
      
      const doctor = allDoctors.find(d => d.id == doctorId);
      if (doctor) {
        this.doctorInfo = doctor;
      } else {
        this.initDefaultDoctor();
      }
    },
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
    },
    goBack() {
      uni.navigateBack();
    },
    toggleFavorite() {
      this.isFavorited = !this.isFavorited;
      uni.showToast({
        title: this.isFavorited ? '已收藏' : '已取消收藏',
        icon: 'none'
      });
    },
    shareDoctor() {
      uni.showToast({
        title: '分享功能开发中',
        icon: 'none'
      });
    },
    goExpertConsultation() {
      uni.navigateTo({
        url: `/pages/online-consult/index?doctorId=${this.doctorInfo.id || ''}`
      });
    },
    viewMoreReviews() {
      uni.showToast({
        title: '查看更多评价',
        icon: 'none'
      });
    },
    viewMoreHistory() {
      uni.showToast({
        title: '查看更多历史',
        icon: 'none'
      });
    },
    viewMoreArticles() {
      uni.showToast({
        title: '查看更多文章',
        icon: 'none'
      });
    },
    viewConsultationDetail(consultation) {
      uni.showToast({
        title: '查看问诊详情',
        icon: 'none'
      });
    },
    viewArticle(article) {
      uni.showToast({
        title: article.title,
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

/* 顶部导航栏 */
.nav-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx;
  background: transparent;
}

.nav-back {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .back-icon {
    font-size: 48rpx;
    color: #ffffff;
    line-height: 1;
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.nav-action-btn {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .action-icon {
    font-size: 40rpx;
    color: #ffffff;
    line-height: 1;
    
    &.favorited {
      color: #ffd700;
    }
  }
}

.doctor-header {
  background: linear-gradient(180deg, #4a90e2 0%, #2979ff 100%);
  padding: 80rpx 24rpx 40rpx;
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
  font-weight: 500;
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
  gap: 12rpx;
}

.time-slot {
  padding: 12rpx 20rpx;
  border-radius: 8rpx;
  background-color: #2979ff;
  min-width: 180rpx;
  align-items: center;
  justify-content: center;
  display: flex;
  flex: 0 0 auto;
}

.time-slot.disabled {
  background-color: #e0e0e0;
}

.slot-text {
  font-size: 26rpx;
  color: #ffffff;
  white-space: nowrap;
}

.time-slot.disabled .slot-text {
  color: #999999;
}

/* 医疗服务内容 */
.medical-services-content {
  padding-bottom: 40rpx;
}

.service-item {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  
  &.disabled {
    opacity: 0.6;
  }
}

.service-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  
  &.expert-icon {
    background-color: #e8f5e9;
  }
  
  &.rehab-icon {
    background-color: #f5f5f5;
  }
  
  .icon-chat {
    width: 40rpx;
    height: 30rpx;
    border: 3rpx solid #4caf50;
    border-radius: 8rpx;
    position: relative;
    
    &::after {
      content: '';
      position: absolute;
      bottom: -8rpx;
      left: 8rpx;
      width: 0;
      height: 0;
      border-left: 6rpx solid transparent;
      border-right: 6rpx solid transparent;
      border-top: 8rpx solid #4caf50;
    }
  }
  
  .icon-phone {
    width: 32rpx;
    height: 32rpx;
    border: 3rpx solid #999999;
    border-radius: 6rpx;
    position: relative;
    
    &::before {
      content: '';
      position: absolute;
      top: 6rpx;
      left: 50%;
      transform: translateX(-50%);
      width: 2rpx;
      height: 8rpx;
      background-color: #999999;
    }
    
    &::after {
      content: '';
      position: absolute;
      bottom: 4rpx;
      left: 50%;
      transform: translateX(-50%);
      width: 12rpx;
      height: 2rpx;
      background-color: #999999;
      border-radius: 2rpx;
    }
  }
}

.service-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  
  .service-title {
    font-size: 30rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 8rpx;
  }
  
  .service-desc {
    font-size: 24rpx;
    color: #999999;
  }
}

.service-price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-right: 16rpx;
  
  .current-price {
    font-size: 30rpx;
    font-weight: 600;
    color: #ff9800;
    margin-bottom: 4rpx;
  }
  
  .original-price {
    font-size: 22rpx;
    color: #999999;
    text-decoration: line-through;
  }
}

.service-status {
  font-size: 24rpx;
  color: #999999;
  margin-right: 16rpx;
}

.arrow-icon {
  font-size: 32rpx;
  color: #cccccc;
}

/* 患者评价内容 */
.reviews-content {
  padding-bottom: 40rpx;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
  
  .section-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333333;
  }
  
  .view-more {
    font-size: 26rpx;
    color: #999999;
  }
}

.review-item {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.review-stars {
  display: flex;
  margin-bottom: 12rpx;
  
  .star {
    font-size: 28rpx;
    color: #e0e0e0;
    margin-right: 4rpx;
    
    &.active {
      color: #ffd700;
    }
  }
}

.review-text {
  font-size: 28rpx;
  color: #333333;
  line-height: 1.6;
  margin-bottom: 12rpx;
  display: block;
}

.review-meta {
  display: flex;
  align-items: center;
  gap: 16rpx;
  
  .reviewer,
  .review-dept,
  .review-date {
    font-size: 24rpx;
    color: #999999;
  }
}

/* 问诊历史内容 */
.consultation-history-content {
  padding-bottom: 40rpx;
}

.consultation-item {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.consultation-question {
  font-size: 28rpx;
  color: #333333;
  font-weight: 500;
  margin-bottom: 12rpx;
  display: block;
}

.consultation-reply {
  font-size: 26rpx;
  color: #666666;
  line-height: 1.6;
  margin-bottom: 12rpx;
  display: block;
}

.consultation-date {
  font-size: 24rpx;
  color: #999999;
  display: block;
}

/* 医生文章内容 */
.articles-content {
  padding-bottom: 40rpx;
}

.article-item {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
}

.article-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-right: 20rpx;
  
  .article-title {
    font-size: 30rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 8rpx;
    display: block;
  }
  
  .article-subtitle {
    font-size: 26rpx;
    color: #666666;
    margin-bottom: 12rpx;
    display: block;
  }
  
  .article-meta {
    display: flex;
    align-items: center;
    gap: 16rpx;
    
    .article-reads,
    .article-date {
      font-size: 24rpx;
      color: #999999;
    }
  }
}

.article-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  overflow: hidden;
  flex-shrink: 0;
  
  .article-img {
    width: 100%;
    height: 100%;
  }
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

