/**
 * 身份证实名认证API
 */
import { getToken } from '@/utils/auth.js';

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * OCR识别身份证（只上传图片，自动识别姓名和身份证号）
 * @param {String} frontImagePath 身份证正面图片路径
 * @param {String} backImagePath 身份证反面图片路径（可选）
 */
export function ocrRecognizeIdCard(frontImagePath, backImagePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    const header = {};
    if (token) {
      header.Authorization = `Bearer ${token}`;
    }

    console.log('📤 开始上传图片进行OCR识别...');
    
    // 先上传正面图片
    uni.uploadFile({
      url: `${API_BASE_URL}/idcard/ocr-recognize`,
      filePath: frontImagePath,
      name: 'frontImage',
      header,
      success: (frontRes) => {
        try {
          const frontData = typeof frontRes.data === 'string' ? JSON.parse(frontRes.data) : frontRes.data;
          
          // 即使OCR识别不完整（partial），也返回成功，让前端处理
          if (frontData.success === false && !frontData.partial) {
            // 只有完全失败时才reject
            reject(new Error(frontData.message || 'OCR识别失败'));
            return;
          }
          // partial或success都resolve，让前端判断
          
          // 如果上传了反面图片，继续上传反面
          if (backImagePath) {
            uni.uploadFile({
              url: `${API_BASE_URL}/idcard/ocr-recognize`,
              filePath: backImagePath,
              name: 'backImage',
              formData: {
                frontImageId: frontData.frontImageId || ''
              },
              header,
              success: (backRes) => {
                try {
                  const backData = typeof backRes.data === 'string' ? JSON.parse(backRes.data) : backRes.data;
                  if (backData.success) {
                    // 合并结果
                    const mergedData = {
                      ...frontData,
                      data: {
                        ...frontData.data,
                        issueDate: backData.data?.issueDate || '',
                        expiryDate: backData.data?.expiryDate || '',
                        issueAuthority: backData.data?.issueAuthority || ''
                      },
                      backImageId: backData.backImageId || frontData.backImageId
                    };
                    console.log('✅ OCR识别成功（包含反面）:', mergedData.data);
                    resolve(mergedData);
                  } else {
                    // 反面识别失败，但正面成功，仍然返回正面结果
                    console.log('⚠️ 反面识别失败，但正面识别成功');
                    resolve(frontData);
                  }
                } catch (e) {
                  console.error('解析反面OCR识别响应失败:', e);
                  // 反面失败，返回正面结果
                  resolve(frontData);
                }
              },
              fail: (err) => {
                console.warn('上传反面图片失败，但正面识别成功:', err);
                // 反面失败，返回正面结果
                resolve(frontData);
              }
            });
          } else {
            // 只有正面图片
            console.log('✅ OCR识别成功:', frontData.data);
            resolve(frontData);
          }
        } catch (e) {
          console.error('解析OCR识别响应失败:', e);
          reject(new Error('解析OCR识别响应失败'));
        }
      },
      fail: (err) => {
        console.error('OCR识别请求失败:', err);
        reject(new Error('OCR识别请求失败: ' + (err.errMsg || '网络错误')));
      }
    });
  });
}

/**
 * 身份证实名认证（支持图片上传和验证）
 * @param {String} name 姓名
 * @param {String} idNumber 身份证号
 * @param {String} frontImagePath 身份证正面图片路径（可选，如果有imageId）
 * @param {String} backImagePath 身份证反面图片路径（可选，如果有imageId）
 * @param {String} frontImageId 正面图片ID（可选，如果已通过OCR识别）
 * @param {String} backImageId 反面图片ID（可选，如果已通过OCR识别）
 */
export function verifyIdCard(name, idNumber, frontImagePath, backImagePath, frontImageId, backImageId) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    const header = {};
    if (token) {
      header.Authorization = `Bearer ${token}`;
    }

    // 如果已经有图片ID（通过OCR识别获得），直接使用
    if (frontImageId && backImageId) {
      console.log('📤 使用已识别的图片ID进行认证...');
      uni.request({
        url: `${API_BASE_URL}/idcard/verify`,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          ...header
        },
        data: {
          name: name.trim(),
          idNumber: idNumber.trim().toUpperCase(),
          frontImageId: frontImageId,
          backImageId: backImageId
        },
        success: (verifyRes) => {
          if (verifyRes.statusCode === 200) {
            resolve(verifyRes.data);
          } else {
            const errorMsg = verifyRes.data?.message || '验证失败';
            reject(new Error(errorMsg));
          }
        },
        fail: (err) => {
          console.error('❌ 验证请求失败:', err);
          reject(new Error('验证请求失败: ' + (err.errMsg || '网络错误')));
        }
      });
      return;
    }
    
    console.log('📤 开始上传身份证正面图片...');
    console.log('图片路径:', frontImagePath);
    
    // 先上传身份证正面图片
    uni.uploadFile({
      url: `${API_BASE_URL}/idcard/upload-front`,
      filePath: frontImagePath,
      name: 'frontImage',
      formData: {
        name: name.trim(),
        idNumber: idNumber.trim().toUpperCase()
      },
      header,
      success: (frontRes) => {
        console.log('📥 正面图片上传响应:', frontRes);
        try {
          const frontData = typeof frontRes.data === 'string' ? JSON.parse(frontRes.data) : frontRes.data;
          console.log('✅ 正面图片上传成功，imageId:', frontData.imageId || frontData.data?.imageId);
          
          // 上传身份证反面图片
          uni.uploadFile({
            url: `${API_BASE_URL}/idcard/upload-back`,
            filePath: backImagePath,
            name: 'backImage',
            formData: {
              name: name.trim(),
              idNumber: idNumber.trim().toUpperCase(),
              frontImageId: frontData.imageId || frontData.data?.imageId || ''
            },
            header,
            success: (backRes) => {
              try {
                const backData = typeof backRes.data === 'string' ? JSON.parse(backRes.data) : backRes.data;
                
                // 调用验证接口
                uni.request({
                  url: `${API_BASE_URL}/idcard/verify`,
                  method: 'POST',
                  header: {
                    'Content-Type': 'application/json',
                    ...header
                  },
                  data: {
                    name: name.trim(),
                    idNumber: idNumber.trim().toUpperCase(),
                    frontImageId: frontData.imageId || frontData.data?.imageId,
                    backImageId: backData.imageId || backData.data?.imageId
                  },
                  success: (verifyRes) => {
                    if (verifyRes.statusCode === 200) {
                      resolve(verifyRes.data);
                    } else {
                      const errorMsg = verifyRes.data?.message || '验证失败';
                      // 不在这里显示toast，让页面统一处理弹框
                      console.error('验证接口返回错误:', errorMsg);
                      reject(new Error(errorMsg));
                    }
                  },
                  fail: (err) => {
                    console.error('❌ 验证请求失败:', err);
                    // 不在这里显示toast，让页面统一处理弹框
                    reject(new Error('验证请求失败: ' + (err.errMsg || '网络错误')));
                  }
                });
              } catch (e) {
                console.error('解析反面图片上传响应失败:', e);
                reject(new Error('解析反面图片上传响应失败'));
              }
            },
            fail: (err) => {
              console.error('上传反面图片失败:', err);
              uni.showToast({ title: '上传反面图片失败', icon: 'none' });
              reject(err);
            }
          });
        } catch (e) {
          console.error('❌ 解析正面图片上传响应失败:', e);
          reject(new Error('解析正面图片上传响应失败，请重试'));
        }
      },
      fail: (err) => {
        console.error('❌ 上传正面图片失败:', err);
        console.error('错误详情:', JSON.stringify(err));
        const errorMsg = err.errMsg || '上传正面图片失败';
        uni.showToast({ 
          title: errorMsg.includes('timeout') ? '上传超时，请检查网络' : '上传正面图片失败', 
          icon: 'none',
          duration: 3000
        });
        reject(err);
      }
    });
  });
}

