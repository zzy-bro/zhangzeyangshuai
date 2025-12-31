/**
 * 咨询记录本地存储工具
 */

const STORAGE_KEY = 'consultation_records'

/**
 * 获取所有咨询记录
 */
export function getAllConsultations() {
  try {
    const records = uni.getStorageSync(STORAGE_KEY)
    return records ? JSON.parse(records) : []
  } catch (error) {
    console.error('获取咨询记录失败:', error)
    return []
  }
}

/**
 * 保存咨询记录
 * @param {Object} consultationData - 咨询数据
 */
export function saveConsultation(consultationData) {
  try {
    const records = getAllConsultations()
    
    // 生成咨询ID（如果不存在）
    if (!consultationData.id) {
      consultationData.id = `consult_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
    
    // 设置创建时间（如果不存在）
    if (!consultationData.createdAt) {
      consultationData.createdAt = Date.now()
    }
    
    // 更新最后更新时间
    consultationData.updatedAt = Date.now()
    
    // 检查是否已存在（根据ID查找）
    const existingIndex = records.findIndex(r => r.id === consultationData.id)
    
    if (existingIndex >= 0) {
      // 更新现有记录
      records[existingIndex] = {
        ...records[existingIndex],
        ...consultationData,
        updatedAt: Date.now()
      }
    } else {
      // 添加新记录（插入到开头）
      records.unshift(consultationData)
    }
    
    // 限制最多保存50条记录
    if (records.length > 50) {
      records.splice(50)
    }
    
    // 保存到本地存储
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(records))
    
    console.log('✅ 咨询记录已保存:', consultationData.id)
    return consultationData.id
  } catch (error) {
    console.error('保存咨询记录失败:', error)
    throw error
  }
}

/**
 * 根据ID获取咨询记录
 * @param {String} consultationId - 咨询ID
 */
export function getConsultationById(consultationId) {
  try {
    const records = getAllConsultations()
    return records.find(r => r.id === consultationId) || null
  } catch (error) {
    console.error('获取咨询记录失败:', error)
    return null
  }
}

/**
 * 删除咨询记录
 * @param {String} consultationId - 咨询ID
 */
export function deleteConsultation(consultationId) {
  try {
    const records = getAllConsultations()
    const filtered = records.filter(r => r.id !== consultationId)
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(filtered))
    console.log('✅ 咨询记录已删除:', consultationId)
    return true
  } catch (error) {
    console.error('删除咨询记录失败:', error)
    return false
  }
}

/**
 * 清除所有咨询记录
 */
export function clearAllConsultations() {
  try {
    uni.removeStorageSync(STORAGE_KEY)
    console.log('✅ 所有咨询记录已清除')
    return true
  } catch (error) {
    console.error('清除咨询记录失败:', error)
    return false
  }
}

/**
 * 格式化时间
 * @param {Number} timestamp - 时间戳
 */
export function formatTime(timestamp) {
  if (!timestamp) return ''
  
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  
  // 超过7天显示具体日期
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${month}月${day}日`
}
