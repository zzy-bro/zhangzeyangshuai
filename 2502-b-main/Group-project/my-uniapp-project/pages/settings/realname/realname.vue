<template>
  <view class="page">
    <!-- 认证成功页面 -->
    <view v-if="authed" class="success-page">
      <!-- 用户信息区域 -->
      <view class="user-section">
        <image class="avatar" :src="avatarUrl" mode="aspectFill"></image>
        <text class="username">{{ username }}</text>
      </view>

      <!-- 认证成功卡片 -->
      <view class="success-card">
        <view class="success-title">实名认证成功</view>
        <view class="info-item">
          <text class="info-label">真实姓名</text>
          <text class="info-value">{{ realnameMasked }}</text>
        </view>
        <view class="info-item">
          <text class="info-label">证件类型</text>
          <text class="info-value">居民身份证</text>
        </view>
        <view class="info-item">
          <text class="info-label">证件号码</text>
          <text class="info-value">{{ idCardMasked }}</text>
        </view>
      </view>

      <!-- 操作提示 -->
      <view class="tips-section">
        <view class="tip-item">
          <text class="tip-text">若实名人非账号实际使用人请</text>
          <text class="tip-link" @click="changeRealname">变更实名</text>
        </view>
        <view class="tip-item">
          <text class="tip-text">若在公安机关变更了姓名/证件号请</text>
          <text class="tip-link" @click="updateRealname">更新实名</text>
        </view>
      </view>
    </view>

    <!-- 认证表单页面 -->
    <view v-else class="card">
      <view class="title">实名认证</view>
      <view class="paragraph">
        请上传身份证照片并填写信息进行实名认证，系统将自动识别并验证身份证真伪。
      </view>
      <view class="form">
        <view class="form-item">
          <text class="label">姓名</text>
          <input v-model="realname" class="input" placeholder="自动识别或手动输入" :disabled="ocrRecognizing" />
        </view>
        <view class="form-item">
          <text class="label">身份证号</text>
          <input v-model="idCard" class="input" placeholder="自动识别或手动输入" maxlength="18" :disabled="ocrRecognizing" />
        </view>
        
        <!-- OCR识别结果显示（识别到任何信息时都显示） -->
        <view v-if="ocrResult && (ocrResult.name || ocrResult.idNumber || ocrResult.address || ocrResult.gender || ocrResult.birthDate || ocrResult.nationality)" class="ocr-result">
          <view class="ocr-result-title">
            <text v-if="ocrResult.name && ocrResult.idNumber">✅ 识别成功</text>
            <text v-else>⚠️ 部分识别</text>
          </view>
          <view v-if="ocrResult.name" class="ocr-result-item">
            <text class="ocr-label">姓名：</text>
            <text class="ocr-value">{{ ocrResult.name }}</text>
          </view>
          <view v-if="ocrResult.idNumber" class="ocr-result-item">
            <text class="ocr-label">身份证号：</text>
            <text class="ocr-value">{{ ocrResult.idNumber }}</text>
          </view>
          <view v-if="ocrResult.gender" class="ocr-result-item">
            <text class="ocr-label">性别：</text>
            <text class="ocr-value">{{ ocrResult.gender }}</text>
          </view>
          <view v-if="ocrResult.birthDate" class="ocr-result-item">
            <text class="ocr-label">出生日期：</text>
            <text class="ocr-value">{{ ocrResult.birthDate }}</text>
          </view>
          <view v-if="ocrResult.nationality" class="ocr-result-item">
            <text class="ocr-label">民族：</text>
            <text class="ocr-value">{{ ocrResult.nationality }}</text>
          </view>
          <view v-if="ocrResult.address" class="ocr-result-item">
            <text class="ocr-label">地址：</text>
            <text class="ocr-value">{{ ocrResult.address }}</text>
          </view>
          <view v-if="ocrResult.issueDate" class="ocr-result-item">
            <text class="ocr-label">签发日期：</text>
            <text class="ocr-value">{{ ocrResult.issueDate }}</text>
          </view>
          <view v-if="ocrResult.expiryDate" class="ocr-result-item">
            <text class="ocr-label">有效期至：</text>
            <text class="ocr-value">{{ ocrResult.expiryDate }}</text>
          </view>
          <view v-if="ocrResult.issueAuthority" class="ocr-result-item">
            <text class="ocr-label">签发机关：</text>
            <text class="ocr-value">{{ ocrResult.issueAuthority }}</text>
          </view>
          <view v-if="!ocrResult.name || !ocrResult.idNumber" class="ocr-result-tip">
            <text class="tip-text">⚠️ 部分信息未识别，请手动补充</text>
          </view>
        </view>
        
        <!-- 身份证正面 -->
        <view class="upload-section">
          <text class="upload-label">身份证正面</text>
          <view class="upload-box" @click="chooseIdCardImage('front')">
            <image v-if="idCardFront" :src="idCardFront" mode="aspectFill" class="upload-image"></image>
            <view v-else class="upload-placeholder">
              <text class="upload-icon">📷</text>
              <text class="upload-text">点击上传</text>
            </view>
            <view v-if="idCardFront" class="upload-remove" @click.stop="removeIdCardImage('front')">×</view>
          </view>
          <text class="upload-tip">请上传清晰的身份证正面照片</text>
        </view>
        
        <!-- 身份证反面 -->
        <view class="upload-section">
          <text class="upload-label">身份证反面</text>
          <view class="upload-box" @click="chooseIdCardImage('back')">
            <image v-if="idCardBack" :src="idCardBack" mode="aspectFill" class="upload-image"></image>
            <view v-else class="upload-placeholder">
              <text class="upload-icon">📷</text>
              <text class="upload-text">点击上传</text>
            </view>
            <view v-if="idCardBack" class="upload-remove" @click.stop="removeIdCardImage('back')">×</view>
          </view>
          <text class="upload-tip">请上传清晰的身份证反面照片</text>
        </view>
      </view>
      <view class="btn" @click="startAuth" :class="{ 'btn-disabled': loading }">
        {{ loading ? '认证中...' : '提交认证' }}
      </view>
    </view>
  </view>
</template>

<script>
import { verifyIdCard, ocrRecognizeIdCard } from '@/api/idcard.js';
import { upload } from '@/utils/api.js';

export default {
  data() {
    return {
      realname: '',
      idCard: '',
      authed: false,
      loading: false,
      ocrRecognizing: false, // OCR识别中
      ocrResult: null, // OCR识别结果
      frontImageId: null, // 正面图片ID
      backImageId: null, // 反面图片ID
      username: '',
      avatarUrl: '/static/logo.png', // 默认头像，可以从用户信息中获取
      idCardFront: '', // 身份证正面图片路径
      idCardBack: '', // 身份证反面图片路径
      idCardFrontPath: '', // 身份证正面本地文件路径（用于上传）
      idCardBackPath: '' // 身份证反面本地文件路径（用于上传）
    };
  },
  onShow() {
    // 从本地存储和全局数据加载已认证信息
    const app = getApp();
    
    try {
      // 优先从本地存储读取（最可靠）
      let stored = {};
      try {
        stored = uni.getStorageSync('userProfile') || {};
      } catch (e) {
        console.warn('读取本地存储失败，使用全局数据:', e);
      }
      
      // 如果本地存储没有，尝试从全局数据读取
      if (!stored || Object.keys(stored).length === 0) {
        stored = (app.globalData && app.globalData.userProfile) || {};
      }
      
      // 同步到全局数据
      if (stored && Object.keys(stored).length > 0) {
        app.globalData = app.globalData || {};
        app.globalData.userProfile = stored;
      }
      
      // 加载认证信息 - 根据数据库中的authStatus判断
      // 优先从后端获取最新的认证状态
      this.fetchUserInfoFromBackend();
    } catch (e) {
      console.error('❌ 加载用户信息失败:', e);
      // 失败时使用默认值
      this.authed = false;
    }
  },
  computed: {
    idCardMasked() {
      if (!this.idCard) return '';
      // 格式：1****************5（只显示首尾）
      return this.idCard.charAt(0) + '*'.repeat(this.idCard.length - 2) + this.idCard.charAt(this.idCard.length - 1);
    },
    realnameMasked() {
      if (!this.realname) return '';
      // 格式：**埔（只显示最后一个字）
      if (this.realname.length === 1) return '*';
      if (this.realname.length === 2) return '*' + this.realname.slice(-1);
      return '*'.repeat(this.realname.length - 1) + this.realname.slice(-1);
    }
  },
  methods: {
    // 从后端获取用户信息（包括认证状态）
    async fetchUserInfoFromBackend() {
      const app = getApp();
      try {
        const { request } = await import('@/utils/request.js');
        const res = await request({
          url: '/auth/me',
          method: 'GET',
          showLoading: false,
          showError: false
        });

        if (res.success && res.user) {
          const userInfoFromBackend = res.user;
          app.globalData.userInfo = userInfoFromBackend;
          uni.setStorageSync('userInfo', userInfoFromBackend);

          // 根据后端返回的authStatus判断是否已认证
          if (userInfoFromBackend.authStatus === '已认证' && userInfoFromBackend.realname) {
            this.realname = userInfoFromBackend.realname;
            this.idCard = userInfoFromBackend.idCard || '';
            this.authed = true;
          } else {
            this.realname = '';
            this.idCard = '';
            this.authed = false;
          }

          // 更新用户基本信息
          this.username = userInfoFromBackend.username || userInfoFromBackend.nickname || '用户';
          this.avatarUrl = userInfoFromBackend.avatarUrl || '/static/logo.png';

          console.log('✅ 实名认证页面已从后端加载最新资料:', {
            authed: this.authed,
            authStatus: userInfoFromBackend.authStatus,
            realname: this.realname ? '已设置' : '未设置'
          });
        } else {
          // 后端获取失败，使用本地数据
          this.loadLocalProfile();
        }
      } catch (error) {
        console.error('❌ 从后端获取用户信息异常:', error);
        // 失败时使用本地数据
        this.loadLocalProfile();
      }
    },
    // 加载本地用户资料（作为后备方案）
    loadLocalProfile() {
      const app = getApp();
      let stored = {};
      try {
        stored = uni.getStorageSync('userProfile') || {};
      } catch (e) {
        console.warn('读取本地存储失败:', e);
      }

      if (!stored || Object.keys(stored).length === 0) {
        stored = (app.globalData && app.globalData.userProfile) || {};
      }

      // 根据本地存储的authStatus判断
      if (stored.realname && stored.authStatus === '已认证') {
        this.realname = stored.realname;
        this.idCard = stored.idCard || '';
        this.authed = true;
      } else {
        this.realname = '';
        this.idCard = '';
        this.authed = false;
      }

      const userInfo = app.globalData.userInfo || uni.getStorageSync('userInfo') || stored;
      this.username = userInfo.username || userInfo.nickname || stored.nickname || '用户';
      this.avatarUrl = userInfo.avatar || stored.avatarUrl || '/static/logo.png';

      console.log('📋 实名认证页面已加载本地资料:', {
        authed: this.authed,
        realname: this.realname ? '已设置' : '未设置'
      });
    },
    // 选择身份证图片
    async chooseIdCardImage(type) {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['camera', 'album'],
        success: async (res) => {
          const tempFilePath = res.tempFilePaths[0];
          if (type === 'front') {
            this.idCardFront = tempFilePath;
            this.idCardFrontPath = tempFilePath;
            // 清除之前的OCR识别结果
            this.ocrResult = null;
            this.frontImageId = null;
            this.realname = '';
            this.idCard = '';
            
            // 上传正面图片后立即进行OCR识别
            console.log('📸 已选择身份证正面图片，开始OCR识别...');
            await this.performOCRForImage('front', tempFilePath);
          } else {
            this.idCardBack = tempFilePath;
            this.idCardBackPath = tempFilePath;
            // 清除反面图片的OCR结果
            this.backImageId = null;
            
            // 如果正面图片已识别，继续识别反面；否则只识别反面
            if (this.idCardFrontPath) {
              console.log('📸 已选择身份证反面图片，开始OCR识别...');
              await this.performOCRForImage('back', tempFilePath);
            } else {
              // 只有反面图片，也进行识别
              console.log('📸 已选择身份证反面图片（无正面），开始OCR识别...');
              await this.performOCRForImage('back', tempFilePath);
            }
          }
        },
        fail: (err) => {
          // 用户取消选择时不显示错误
          if (err.errMsg && err.errMsg.includes('cancel')) {
            console.log('用户取消选择图片');
            return;
          }
          console.error('选择图片失败:', err);
          // 只在非取消的情况下显示错误
          if (!err.errMsg || !err.errMsg.includes('cancel')) {
            uni.showToast({ title: '选择图片失败', icon: 'none' });
          }
        }
      });
    },
    
    // 为单个图片执行OCR识别（上传后立即识别）
    async performOCRForImage(type, imagePath) {
      if (!imagePath) {
        return;
      }
      
      this.ocrRecognizing = true;
      
      try {
        console.log(`🔍 开始OCR识别身份证${type === 'front' ? '正面' : '反面'}...`);
        uni.showLoading({ 
          title: type === 'front' ? '识别正面中...' : '识别反面中...', 
          mask: true 
        });
        
        // 调用OCR识别接口
        const frontPath = type === 'front' ? imagePath : this.idCardFrontPath;
        const backPath = type === 'back' ? imagePath : this.idCardBackPath;
        
        const res = await ocrRecognizeIdCard(frontPath || '', backPath || '');
        
        // 首先检查是否是因为非身份证导致的失败
        if (res.isNotIdCard || (!res.success && res.isNotIdCard !== undefined)) {
          console.warn('⚠️ 上传的图片不是身份证:', res.reason || res.message);
          uni.hideLoading();
          uni.showModal({
            title: '图片验证失败',
            content: res.message || '上传的图片不是有效的身份证照片，请重新上传清晰的身份证正面或反面照片',
            showCancel: false,
            confirmText: '我知道了',
            confirmColor: '#4a90e2'
          });
          // 清除已上传的图片
          if (type === 'front') {
            this.idCardFront = '';
            this.idCardFrontPath = '';
            this.frontImageId = null;
            this.ocrResult = null;
            this.realname = '';
            this.idCard = '';
          } else {
            this.idCardBack = '';
            this.idCardBackPath = '';
            this.backImageId = null;
          }
          return;
        }
        
        if (res.success && res.data) {
          // 再次检查识别结果是否为空（双重验证）
          const hasName = res.data.name && res.data.name.trim() !== '';
          const hasIdNumber = res.data.idNumber && res.data.idNumber.trim() !== '';
          
          // 如果姓名和身份证号都为空，说明不是身份证
          if (!hasName && !hasIdNumber) {
            console.warn('⚠️ OCR识别结果为空，不是身份证');
            uni.hideLoading();
            uni.showModal({
              title: '图片验证失败',
              content: '未识别到身份证信息，请确保上传的是清晰的身份证正面照片',
              showCancel: false,
              confirmText: '我知道了',
              confirmColor: '#4a90e2'
            });
            // 清除已上传的图片
            if (type === 'front') {
              this.idCardFront = '';
              this.idCardFrontPath = '';
              this.frontImageId = null;
              this.ocrResult = null;
              this.realname = '';
              this.idCard = '';
            } else {
              this.idCardBack = '';
              this.idCardBackPath = '';
              this.backImageId = null;
            }
            return;
          }
          
          // 保存OCR识别结果
          this.ocrResult = res.data;
          this.frontImageId = res.frontImageId || this.frontImageId;
          this.backImageId = res.backImageId || this.backImageId;
          
          // 立即自动填充姓名和身份证号（无论是否完整）
          if (hasName) {
            this.realname = res.data.name;
            console.log('✅ 已自动填充姓名:', res.data.name);
          }
          if (hasIdNumber) {
            this.idCard = res.data.idNumber;
            console.log('✅ 已自动填充身份证号:', res.data.idNumber);
          }
          
          uni.hideLoading();
          
          // 检查是否为部分识别
          if (res.partial || !hasName || !hasIdNumber) {
            // 部分识别，提示用户手动输入缺失信息
            console.log('ℹ️ OCR部分识别，已填充可用信息:', res.data);
            uni.showToast({ 
              title: '识别部分成功，请补充缺失信息', 
              icon: 'none',
              duration: 2000
            });
          } else {
            // 完全识别成功，提示用户
            console.log('✅ OCR识别成功:', res.data);
            uni.showToast({ 
              title: '识别成功，信息已自动填充', 
              icon: 'success', 
              duration: 2000 
            });
          }
        } else {
          // OCR识别失败，静默处理，不显示错误提示
          console.log('ℹ️ OCR识别未返回数据，请手动输入');
          uni.hideLoading();
          uni.showToast({ 
            title: '识别失败，请手动输入信息', 
            icon: 'none',
            duration: 2000
          });
        }
      } catch (error) {
        // OCR识别失败，静默处理
        console.log('ℹ️ OCR识别失败，请手动输入:', error.message);
        uni.hideLoading();
        uni.showToast({ 
          title: '识别失败，请手动输入信息', 
          icon: 'none',
          duration: 2000
        });
      } finally {
        this.ocrRecognizing = false;
      }
    },
    
    // 执行OCR识别
    async performOCR() {
      if (!this.idCardFrontPath) {
        return;
      }
      
      this.ocrRecognizing = true;
      this.ocrResult = null;
      
      try {
        console.log('🔍 开始OCR识别...');
        uni.showLoading({ title: '识别中...', mask: true });
        
        const res = await ocrRecognizeIdCard(this.idCardFrontPath, this.idCardBackPath);
        
        if (res.success && res.data) {
          // 保存OCR识别结果
          this.ocrResult = res.data;
          this.frontImageId = res.frontImageId;
          this.backImageId = res.backImageId;
          
          // 立即自动填充姓名和身份证号（无论是否完整）
          if (res.data.name) {
            this.realname = res.data.name;
            console.log('✅ 已填充姓名:', res.data.name);
          }
          if (res.data.idNumber) {
            this.idCard = res.data.idNumber;
            console.log('✅ 已填充身份证号:', res.data.idNumber);
          }
          
          uni.hideLoading();
          
          // 检查是否为部分识别
          if (res.partial) {
            // 部分识别，提示用户手动输入缺失信息
            console.log('ℹ️ OCR部分识别，已填充可用信息:', res.data);
            uni.showToast({ 
              title: '识别部分成功，请补充缺失信息', 
              icon: 'none',
              duration: 2000
            });
          } else {
            // 完全识别成功，提示用户
            console.log('✅ OCR识别成功:', res.data);
            uni.showToast({ title: '识别成功', icon: 'success', duration: 1500 });
            // 不自动认证，等待用户点击提交按钮
          }
        } else {
          // OCR识别失败，静默处理，不显示错误提示
          console.log('ℹ️ OCR识别未返回数据，请手动输入');
          uni.hideLoading();
          // 不显示错误提示，让用户手动输入
        }
      } catch (error) {
        // OCR识别失败，静默处理，不显示错误提示
        console.log('ℹ️ OCR识别失败，请手动输入:', error.message);
        uni.hideLoading();
        // 不显示错误提示，让用户手动输入
      } finally {
        this.ocrRecognizing = false;
      }
    },
    // 删除身份证图片
    removeIdCardImage(type) {
      if (type === 'front') {
        this.idCardFront = '';
        this.idCardFrontPath = '';
        this.frontImageId = null;
        this.ocrResult = null;
        // 删除正面图片时，不清空已输入的姓名和身份证号（用户可能想保留）
      } else {
        this.idCardBack = '';
        this.idCardBackPath = '';
        this.backImageId = null;
      }
    },
    
    // 自动认证（OCR识别成功后自动调用）
    async autoVerify() {
      if (this.loading) {
        return;
      }
      
      // 检查必要信息
      if (!this.realname || !this.idCard || !this.frontImageId) {
        console.warn('⚠️ 自动认证条件不满足，等待用户手动提交');
        return;
      }
      
      const id = this.idCard.trim().toUpperCase();
      const valid = /^[1-9]\d{16}[\dXx]$/.test(id);
      if (!valid) {
        console.warn('⚠️ 身份证号格式不正确，等待用户手动提交');
        return;
      }
      
      console.log('🚀 开始自动认证...');
      this.loading = true;
      
      try {
        const res = await verifyIdCard(
          this.realname.trim(), 
          id, 
          '', 
          '',
          this.frontImageId,
          this.backImageId
        );
        
        if (res.success && res.verified) {
          // 认证成功
          const app = getApp();
          app.globalData = app.globalData || {};
          
          if (!app.globalData.userProfile) {
            app.globalData.userProfile = {};
          }
          
          app.globalData.userProfile.realname = this.realname.trim();
          app.globalData.userProfile.idCard = id;
          app.globalData.userProfile.authStatus = '已认证';
          app.globalData.userProfile.authTime = new Date().getTime();
          
          // 根据当前用户ID按用户维度保存认证信息
          try {
            const userInfo = app.globalData.userInfo || uni.getStorageSync('userInfo') || {};
            const userId = userInfo.id || userInfo._id || userInfo.userId || userInfo.username || 'anonymous';
            const allProfiles = uni.getStorageSync('userProfilesById') || {};
            allProfiles[userId] = app.globalData.userProfile;

            uni.setStorageSync('userProfilesById', allProfiles);
            uni.setStorageSync('currentUserId', userId);
            // 兼容旧逻辑
            uni.setStorageSync('userProfile', app.globalData.userProfile);

            console.log('✅ 认证信息已按用户ID保存:', userId);
          } catch (e) {
            console.error('❌ 保存用户信息失败:', e);
          }
          
          this.realname = this.realname.trim();
          this.idCard = id;
          this.authed = true;
          
          // 清空图片和OCR结果（认证成功后自动删除）
          this.idCardFront = '';
          this.idCardBack = '';
          this.idCardFrontPath = '';
          this.idCardBackPath = '';
          this.ocrResult = null;
          this.frontImageId = null;
          this.backImageId = null;
          
          console.log('🗑️ 已清空身份证图片和OCR结果');
          
          uni.showToast({ 
            title: '认证成功', 
            icon: 'success',
            duration: 2000
          });
        } else {
          // 认证失败
          this.authed = false;
          let errorMessage = res.message || '认证失败，请稍后重试';
          
          uni.showModal({
            title: '认证失败',
            content: errorMessage,
            showCancel: false,
            confirmText: '我知道了',
            confirmColor: '#4a90e2'
          });
        }
      } catch (error) {
        console.error('❌ 自动认证失败:', error);
        this.authed = false;
        
        let errorMessage = error.message || error.errMsg || '认证失败，请稍后重试';
        
        uni.showModal({
          title: '认证失败',
          content: errorMessage,
          showCancel: false,
          confirmText: '我知道了',
          confirmColor: '#4a90e2'
        });
      } finally {
        this.loading = false;
      }
    },
    
    async startAuth() {
      // 防止重复提交
      if (this.loading) {
        console.log('⚠️ 正在提交中，请勿重复点击');
        return;
      }

      console.log('🔍 开始提交认证，检查表单数据...');
      console.log('姓名:', this.realname);
      console.log('身份证号:', this.idCard);
      console.log('正面图片路径:', this.idCardFrontPath);
      console.log('反面图片路径:', this.idCardBackPath);

      // 如果上传了图片但还没有OCR识别结果，先进行OCR识别
      if (this.idCardFrontPath && !this.frontImageId) {
        console.log('ℹ️ 已上传图片，开始进行OCR识别...');
        await this.performOCR();
        
        // OCR识别后检查结果
        if (!this.realname || !this.idCard) {
          // 如果OCR识别失败，提示用户手动输入
          if (!this.realname && !this.idCard) {
            uni.showToast({ title: '识别失败，请手动输入姓名和身份证号', icon: 'none', duration: 2000 });
            return;
          } else if (!this.realname) {
            uni.showToast({ title: '姓名识别失败，请手动输入', icon: 'none', duration: 2000 });
            return;
          } else if (!this.idCard) {
            uni.showToast({ title: '身份证号识别失败，请手动输入', icon: 'none', duration: 2000 });
            return;
          }
        }
      }
      
      // 表单验证
      if (!this.realname || !this.realname.trim()) {
        console.warn('❌ 姓名未填写');
        uni.showToast({ title: '请输入姓名或上传身份证进行识别', icon: 'none', duration: 2000 });
        return;
      }
      
      if (!this.idCard || !this.idCard.trim()) {
        console.warn('❌ 身份证号未填写');
        uni.showToast({ title: '请输入身份证号或上传身份证进行识别', icon: 'none', duration: 2000 });
        return;
      }
      
      const id = this.idCard.trim().toUpperCase();
      const valid = /^[1-9]\d{16}[\dXx]$/.test(id);
      if (!valid) {
        console.warn('❌ 身份证号格式不正确:', id);
        uni.showToast({ title: '身份证号格式不正确，请输入18位身份证号', icon: 'none', duration: 2000 });
        return;
      }
      
      // 验证身份证图片（至少需要正面）
      if (!this.idCardFrontPath && !this.frontImageId) {
        console.warn('❌ 未上传身份证正面照片');
        uni.showToast({ title: '请上传身份证正面照片', icon: 'none', duration: 2000 });
        return;
      }

      console.log('✅ 表单验证通过，开始提交...');
      this.loading = true;

      try {
        console.log('📤 开始调用认证API...');
        
        // 如果已经有OCR识别的图片ID，直接使用；否则上传图片
        let frontPath = this.idCardFrontPath;
        let backPath = this.idCardBackPath;
        
        // 调用后端API进行实名认证（包含图片）
        const res = await verifyIdCard(
          this.realname.trim(), 
          id, 
          frontPath || '', 
          backPath || '',
          this.frontImageId,
          this.backImageId
        );
        console.log('📥 收到认证响应:', res);

        if (res.success && res.verified) {
          // 认证成功，保存到本地和全局
          const app = getApp();
          app.globalData = app.globalData || {};
          
          // 确保 userProfile 对象存在
          if (!app.globalData.userProfile) {
            app.globalData.userProfile = {};
          }
          
          // 更新认证信息
          app.globalData.userProfile.realname = this.realname.trim();
          app.globalData.userProfile.idCard = id;
          app.globalData.userProfile.authStatus = '已认证';
          app.globalData.userProfile.authTime = new Date().getTime(); // 记录认证时间

          // 持久化保存到本地存储
          try {
            uni.setStorageSync('userProfile', app.globalData.userProfile);
            console.log('✅ 认证信息已保存到本地存储');
          } catch (e) {
            console.error('❌ 保存用户信息失败:', e);
            // 如果存储失败，尝试清理后重试
            try {
              uni.removeStorageSync('userProfile');
              uni.setStorageSync('userProfile', app.globalData.userProfile);
            } catch (retryError) {
              console.error('❌ 重试保存也失败:', retryError);
            }
          }

          // 更新页面状态
          this.realname = this.realname.trim();
          this.idCard = id;
          this.authed = true;
          
          // 清空图片和OCR结果（认证成功后自动删除）
          this.idCardFront = '';
          this.idCardBack = '';
          this.idCardFrontPath = '';
          this.idCardBackPath = '';
          this.ocrResult = null;
          this.frontImageId = null;
          this.backImageId = null;
          
          console.log('🗑️ 已清空身份证图片和OCR结果');
          
          uni.showToast({ 
            title: '认证成功', 
            icon: 'success',
            duration: 2000
          });
          // 不自动返回，让用户查看成功页面
        } else {
          // 认证失败，显示弹框警告
          this.authed = false;
          
          // 获取错误消息
          let errorMessage = res.message || '认证失败，请稍后重试';
          
          // 根据不同的错误类型提供更友好的提示
          if (errorMessage.includes('识别失败') || errorMessage.includes('不一致')) {
            errorMessage = '身份证图片识别失败或与输入信息不一致\n\n请检查：\n1. 图片是否清晰\n2. 姓名和身份证号是否与图片一致\n3. 图片是否为身份证原件照片';
          } else if (errorMessage.includes('实名认证失败')) {
            errorMessage = '实名认证失败\n\n可能原因：\n1. 姓名与身份证号不匹配\n2. 身份证信息有误\n3. 网络连接问题';
          }
          
          // 显示弹框警告
          uni.showModal({
            title: '认证失败',
            content: errorMessage,
            showCancel: false,
            confirmText: '我知道了',
            confirmColor: '#4a90e2',
            success: (modalRes) => {
              if (modalRes.confirm) {
                console.log('用户已查看错误提示');
              }
            }
          });
          
          console.warn('❌ 认证失败:', errorMessage);
        }
      } catch (error) {
        // 错误处理
        console.error('❌ 认证失败:', error);
        console.error('错误详情:', error.message || error);
        this.authed = false;
        
        // 获取错误消息
        let errorMessage = error.message || error.errMsg || '认证失败，请稍后重试';
        
        // 根据错误类型提供更详细的提示
        if (errorMessage.includes('timeout') || errorMessage.includes('超时')) {
          errorMessage = '请求超时\n\n请检查：\n1. 网络连接是否正常\n2. 服务器是否正常运行\n3. 稍后重试';
        } else if (errorMessage.includes('fail') || errorMessage.includes('失败')) {
          errorMessage = '网络请求失败\n\n请检查：\n1. 网络连接是否正常\n2. 后端服务是否启动\n3. 接口地址是否正确';
        } else if (errorMessage.includes('上传')) {
          errorMessage = '图片上传失败\n\n请检查：\n1. 图片格式是否正确\n2. 图片大小是否超过限制\n3. 网络连接是否正常';
        }
        
        // 显示弹框警告
        uni.showModal({
          title: '认证失败',
          content: errorMessage,
          showCancel: false,
          confirmText: '我知道了',
          confirmColor: '#4a90e2',
          success: (modalRes) => {
            if (modalRes.confirm) {
              console.log('用户已查看错误提示');
            }
          }
        });
      } finally {
        this.loading = false;
        console.log('🏁 认证流程结束');
      }
    },
    changeRealname() {
      // 变更实名 - 清除认证状态，重新认证
      uni.showModal({
        title: '变更实名',
        content: '确定要变更实名信息吗？变更后需要重新认证。',
        success: (res) => {
          if (res.confirm) {
            this.authed = false;
            this.realname = '';
            this.idCard = '';
            this.idCardFront = '';
            this.idCardBack = '';
            this.idCardFrontPath = '';
            this.idCardBackPath = '';
            const app = getApp();
            const profile = app.globalData.userProfile || {};
            profile.authStatus = '未认证';
            app.globalData.userProfile = profile;
            try {
              uni.setStorageSync('userProfile', profile);
            } catch (e) {
              console.error('保存用户信息失败:', e);
            }
          }
        }
      });
    },
    updateRealname() {
      // 更新实名 - 清除认证状态，重新认证
      uni.showModal({
        title: '更新实名',
        content: '确定要更新实名信息吗？更新后需要重新认证。',
        success: (res) => {
          if (res.confirm) {
            this.authed = false;
            this.realname = '';
            this.idCard = '';
            this.idCardFront = '';
            this.idCardBack = '';
            this.idCardFrontPath = '';
            this.idCardBackPath = '';
            const app = getApp();
            const profile = app.globalData.userProfile || {};
            profile.authStatus = '未认证';
            app.globalData.userProfile = profile;
            try {
              uni.setStorageSync('userProfile', profile);
            } catch (e) {
              console.error('保存用户信息失败:', e);
            }
          }
        }
      });
    }
  }
};
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: #f3f5fb;
  padding: 20rpx 18rpx 40rpx;
  box-sizing: border-box;
}

/* 认证成功页面样式 */
.success-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 36rpx;
}

.user-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 40rpx;
  margin-top: 40rpx;
  width: 100%;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 60rpx;
  background: #f0f0f0;
  margin-bottom: 20rpx;
}

.username {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
}

.success-card {
  width: 100%;
  background: #f8f9fa;
  border-radius: 14rpx;
  padding: 30rpx 24rpx;
  margin-bottom: 40rpx;
  box-sizing: border-box;
}

.success-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #333;
  text-align: center;
  margin-bottom: 30rpx;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #e5e5e5;
  
  &:last-child {
    border-bottom: none;
  }
}

.info-label {
  font-size: 28rpx;
  color: #666;
}

.info-value {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.tips-section {
  width: 100%;
  padding: 0;
  box-sizing: border-box;
}

.tip-item {
  font-size: 26rpx;
  color: #666;
  line-height: 1.8;
  margin-bottom: 20rpx;
  text-align: center;
}

.tip-text {
  color: #666;
}

.tip-link {
  color: #4a90e2;
  text-decoration: underline;
}

/* 认证表单页面样式 */
.card {
  background: #fff;
  border-radius: 14rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.06);
  padding: 20rpx 22rpx;
  color: #333;
}

.title {
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 14rpx;
}

.paragraph {
  font-size: 26rpx;
  line-height: 1.6;
  color: #555;
  margin-bottom: 20rpx;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.form-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 14rpx 12rpx;
  background: #f7f8fc;
  border-radius: 12rpx;
}

.label {
  width: 140rpx;
  font-size: 26rpx;
  color: #555;
}

.input {
  flex: 1;
  font-size: 26rpx;
}

.btn {
  height: 86rpx;
  line-height: 86rpx;
  text-align: center;
  background: linear-gradient(180deg, #4a90e2 0%, #1f75e7 100%);
  color: #fff;
  border-radius: 14rpx;
  font-size: 28rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.08);
  
  &.btn-disabled {
    opacity: 0.6;
    pointer-events: none;
  }
}

/* 上传相关样式 */
.upload-section {
  margin-top: 20rpx;
}

.upload-label {
  display: block;
  font-size: 26rpx;
  color: #555;
  margin-bottom: 12rpx;
  font-weight: 500;
}

.upload-box {
  position: relative;
  width: 100%;
  height: 360rpx;
  background: #f7f8fc;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 2rpx dashed #ddd;
}

.upload-image {
  width: 100%;
  height: 100%;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
}

.upload-icon {
  font-size: 60rpx;
  margin-bottom: 12rpx;
}

.upload-text {
  font-size: 26rpx;
  color: #999;
}

.upload-remove {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  width: 50rpx;
  height: 50rpx;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 50%;
  color: #fff;
  font-size: 36rpx;
  line-height: 50rpx;
  text-align: center;
  z-index: 10;
}

.upload-tip {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
}

/* OCR识别结果样式 */
.ocr-result {
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f0f9ff;
  border-radius: 12rpx;
  border: 2rpx solid #4a90e2;
}

.ocr-result-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #4a90e2;
  margin-bottom: 16rpx;
}

.ocr-result-item {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #e0e0e0;
  
  &:last-child {
    border-bottom: none;
  }
}

.ocr-label {
  font-size: 26rpx;
  color: #666;
  width: 140rpx;
}

.ocr-value {
  flex: 1;
  font-size: 26rpx;
  color: #333;
  font-weight: 500;
}

.ocr-value.ocr-missing {
  color: #ff4d4f;
  font-weight: 500;
}

/* OCR识别结果样式 */
.ocr-result {
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f0f9ff;
  border-radius: 12rpx;
  border: 2rpx solid #4a90e2;
}


.ocr-result-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #4a90e2;
  margin-bottom: 16rpx;
}

.ocr-result-item {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #e0e0e0;
  
  &:last-child {
    border-bottom: none;
  }
}

.ocr-label {
  font-size: 26rpx;
  color: #666;
  width: 140rpx;
}

.ocr-value {
  flex: 1;
  font-size: 26rpx;
  color: #333;
  font-weight: 500;
}

.ocr-result-tip {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #e0e0e0;
}

.tip-text {
  font-size: 24rpx;
  color: #ff9800;
  font-weight: 500;
}
</style>
 