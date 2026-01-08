<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { get, post, del } from '@/utils/request'

interface Staff {
  _id: string
  name: string
  employeeId?: string
  phone?: string
  email?: string
  gender?: string
  avatar?: string
  department?: string
  position?: string
  jobTitle?: string
  workStatus?: string
  hireDate?: string
  birthday?: string
  address?: string
  idCard?: string
  emergencyContact?: {
    name?: string
    phone?: string
    relationship?: string
  }
  remarks?: string
}

const router = useRouter()

// 数据
const staffList = ref<Staff[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const selectedCategory = ref('全部') // 筛选类别：全部、医生、护士、驾驶员、其他办公职员
const departments = ref<string[]>([])

// 视图模式：card（卡片）或 list（列表）
const viewMode = ref<'card' | 'list'>('card')

// 分页
const currentPage = ref(1)
const pageSize = ref(12) // 每页显示12条（卡片视图3行x4列，列表视图更合理）
const total = ref(0)
const totalPages = ref(0)

// 数据缓存
const staffListCache = ref<Map<string, Staff[]>>(new Map())
const cacheKey = computed((): string => {
  const category = selectedCategory.value || '全部'
  const keyword = searchKeyword.value || ''
  return `${category}-${keyword}-${currentPage.value}`
})

// 新建员工相关
const showCreateDialog = ref(false)
const creating = ref(false)
const newStaffForm = ref({
  name: '',
  employeeId: '',
  phone: '',
  email: '',
  gender: '',
  birthday: '',
  department: '',
  position: '',
  jobTitle: '',
  workStatus: '在职',
  hireDate: new Date().toISOString().split('T')[0],
  address: '',
  idCard: '',
  emergencyContact: {
    name: '',
    phone: '',
    relationship: ''
  },
  remarks: ''
})

// 获取员工列表
async function fetchStaffList() {
  loading.value = true
  try {
    const params: Record<string, string | number> = {
      page: currentPage.value,
      pageSize: pageSize.value
    }

    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }

    // 根据类别筛选
    if (selectedCategory.value !== '全部') {
      // 将类别映射到部门或职位
      const categoryMap: Record<string, string> = {
        '医生': '医生',
        '护士': '护士',
        '驾驶员': '驾驶员',
        '其他办公职员': '其他'
      }
      params.department = categoryMap[selectedCategory.value] || selectedCategory.value
    }

    // 检查缓存（仅在非搜索时使用缓存）
    const key = cacheKey.value
    const cache = staffListCache.value.get(key)
    if (cache && !searchKeyword.value && staffList.value.length > 0) {
      staffList.value = cache
      loading.value = false
      return
    }

    const response = await get<{
      success: boolean
      data: {
        list: Staff[]
        total: number
        page: number
        pageSize: number
        totalPages: number
      }
    }>('/staff/list', { data: params })

    if (response.success) {
      staffList.value = response.data.list
      total.value = response.data.total
      currentPage.value = response.data.page
      totalPages.value = response.data.totalPages

      // 缓存结果（仅在非搜索时缓存）
      if (!searchKeyword.value) {
        const cacheKeyValue = cacheKey.value
        staffListCache.value.set(cacheKeyValue, response.data.list)
        // 限制缓存大小，最多保留10个
        if (staffListCache.value.size > 10) {
          const firstKey = staffListCache.value.keys().next().value
          if (firstKey) {
            staffListCache.value.delete(firstKey)
          }
        }
      }
    }
  } catch (error: unknown) {
    console.error('获取员工列表失败:', error)
    const errorMessage = error instanceof Error ? error.message : '获取员工列表失败'
    console.error('错误详情:', errorMessage)

    if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
      alert('无法连接到服务器，请检查：\n1. 后端服务器是否已启动\n2. 服务器地址是否正确（默认: http://localhost:3000）\n3. 网络连接是否正常')
    } else {
      alert(`获取员工列表失败：${errorMessage}`)
    }
  } finally {
    loading.value = false
  }
}

// 获取部门列表
async function fetchDepartments() {
  try {
    const response = await get<{
      success: boolean
      data: string[]
    }>('/staff/departments')

    if (response.success) {
      departments.value = response.data
    }
  } catch (error: unknown) {
    console.error('获取部门列表失败:', error)
    const errorMessage = error instanceof Error ? error.message : '获取部门列表失败'
    console.warn('获取部门列表失败，将使用空列表:', errorMessage)
  }
}

// 搜索防抖
let searchTimer: ReturnType<typeof setTimeout> | null = null

function handleSearch() {
  // 清除之前的定时器
  if (searchTimer) {
    clearTimeout(searchTimer)
  }

  // 设置新的定时器，延迟300ms执行搜索
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    fetchStaffList()
  }, 300)
}

// 立即搜索（回车时）
function handleSearchImmediate() {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  currentPage.value = 1
  fetchStaffList()
}

// 筛选类别
function selectCategory(category: string) {
  selectedCategory.value = category
  currentPage.value = 1
  fetchStaffList()
}

// 查看详情
function viewDetail(staff: Staff) {
  router.push(`/staff/${staff._id}`)
}

// 删除员工
async function deleteStaff(staff: Staff, event: Event) {
  event.stopPropagation()

  if (!confirm(`确定要删除员工 "${staff.name}" 吗？`)) {
    return
  }

  try {
    const response = await del<{ success: boolean; message: string }>(`/staff/${staff._id}`)

    if (response.success) {
      alert('删除成功')
      fetchStaffList()
    }
  } catch (error) {
    console.error('删除员工失败:', error)
    alert('删除失败，请稍后重试')
  }
}

// 获取员工头像（使用images中的图片）
function getStaffAvatar(staff: Staff, index: number) {
  if (staff.avatar) {
    return staff.avatar
  }
  // 根据索引循环使用3张图片
  const avatarIndex = (index % 3) + 1
  return `/images/doctor${avatarIndex}.png`
}

// 隐藏姓名中间部分
function maskName(name: string) {
  if (!name || name.length <= 2) return name
  if (name.length === 2) return name.charAt(0) + '*'
  return name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1)
}

// 计算年龄
function calculateAge(birthday?: string) {
  if (!birthday) return null
  const birthDate = new Date(birthday)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

// 获取职位显示
function getJobDisplay(staff: Staff) {
  return staff.jobTitle || staff.position || staff.department || '员工'
}

// 判断是否为全职（根据hireDate判断，这里简化处理）
function isFullTime(staff: Staff) {
  // 可以根据实际业务逻辑判断
  return staff.workStatus === '在职' && !staff.employeeId?.includes('EXT')
}

// 跳转页码输入
const jumpPage = ref<number>(1)

// 跳转到指定页
function jumpToPage() {
  const page = Number(jumpPage.value)
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchStaffList()
  } else {
    alert(`请输入 1 到 ${totalPages.value} 之间的页码`)
    jumpPage.value = currentPage.value
  }
}

// 监听页码变化，同步跳转输入框
watch(() => currentPage.value, (newPage) => {
  jumpPage.value = newPage
}, { immediate: true })

// 获取显示的页码数组
function getPageNumbers() {
  const pages: (number | string)[] = []
  const maxVisible = 7 // 最多显示7个页码

  if (totalPages.value <= maxVisible) {
    // 如果总页数小于等于7，显示所有页码
    for (let i = 1; i <= totalPages.value; i++) {
      pages.push(i)
    }
  } else {
    // 总是显示第一页
    pages.push(1)

    if (currentPage.value <= 3) {
      // 当前页在前3页
      for (let i = 2; i <= 5; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(totalPages.value)
    } else if (currentPage.value >= totalPages.value - 2) {
      // 当前页在后3页
      pages.push('...')
      for (let i = totalPages.value - 4; i <= totalPages.value; i++) {
        pages.push(i)
      }
    } else {
      // 当前页在中间
      pages.push('...')
      for (let i = currentPage.value - 1; i <= currentPage.value + 1; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(totalPages.value)
    }
  }

  return pages
}

// 打开新建对话框
function openCreateDialog() {
  showCreateDialog.value = true
  newStaffForm.value = {
    name: '',
    employeeId: '',
    phone: '',
    email: '',
    gender: '',
    birthday: '',
    department: '',
    position: '',
    jobTitle: '',
    workStatus: '在职',
    hireDate: new Date().toISOString().split('T')[0],
    address: '',
    idCard: '',
    emergencyContact: {
      name: '',
      phone: '',
      relationship: ''
    },
    remarks: ''
  }
}

// 关闭新建对话框
function closeCreateDialog() {
  showCreateDialog.value = false
}

// 创建新员工
async function createStaff() {
  if (!newStaffForm.value.name) {
    alert('请输入员工姓名')
    return
  }

  creating.value = true
  try {
    const response = await post<{
      success: boolean
      message: string
      data: Staff
    }>('/staff', newStaffForm.value)

    if (response.success) {
      alert('员工创建成功！')
      closeCreateDialog()
      fetchStaffList()
      fetchDepartments()
    }
  } catch (error: unknown) {
    console.error('创建员工失败:', error)
    const errorMessage = error instanceof Error ? error.message : '创建失败，请稍后重试'
    alert(errorMessage)
  } finally {
    creating.value = false
  }
}

// 调试：检查API连接
async function checkApiConnection() {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
  console.log('🔍 API基础URL:', apiBaseUrl)
  console.log('🔍 完整的员工列表URL:', `${apiBaseUrl}/staff/list`)
  console.log('🔍 完整的部门列表URL:', `${apiBaseUrl}/staff/departments`)

  try {
    const healthCheck = await fetch(apiBaseUrl.replace('/api', '/health'))
    if (healthCheck.ok) {
      const health = await healthCheck.json()
      console.log('✅ 后端服务器连接正常:', health)
    }
  } catch (e) {
    console.error('❌ 无法连接到后端服务器:', e)
    console.error('💡 请确保后端服务器已启动: cd houduan && node app.js')
  }
}

onMounted(() => {
  checkApiConnection()
  fetchStaffList()
  fetchDepartments()
})
</script>

<template>
  <div class="page-container">
    <!-- 顶部标题和筛选 -->
    <header class="page-header">
      <h1 class="page-title">员工管理</h1>

      <div class="header-controls">
        <!-- 筛选标签 -->
        <div class="filter-tabs">
          <button
            v-for="category in ['全部', '医生', '护士', '驾驶员', '其他办公职员']"
            :key="category"
            class="filter-tab"
            :class="{ active: selectedCategory === category }"
            @click="selectCategory(category)"
          >
            {{ category }}
          </button>
        </div>

        <!-- 搜索和新建 -->
        <div class="header-actions">
          <div class="view-toggle">
            <button
              class="view-btn"
              :class="{ active: viewMode === 'card' }"
              @click="viewMode = 'card'"
              title="卡片视图"
            >
              <span class="view-icon">⊞</span>
            </button>
            <button
              class="view-btn"
              :class="{ active: viewMode === 'list' }"
              @click="viewMode = 'list'"
              title="列表视图"
            >
              <span class="view-icon">☰</span>
            </button>
          </div>
          <div class="search-wrapper">
            <span class="search-icon">🔍</span>
            <input
              v-model="searchKeyword"
              type="text"
              placeholder="搜索"
              class="search-input"
              @input="handleSearch"
              @keyup.enter="handleSearchImmediate"
            />
          </div>
          <button class="add-btn" @click="openCreateDialog" title="新建员工">
            <span class="add-icon">+</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 员工列表 -->
    <div class="staff-list-container">
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <span>加载中...</span>
      </div>

      <div v-else-if="staffList.length === 0" class="empty-state">
        <div class="empty-icon">👥</div>
        <div class="empty-title">暂无员工数据</div>
        <div class="empty-subtitle">请添加员工或调整搜索条件</div>
      </div>

      <!-- 卡片视图 -->
      <div v-if="viewMode === 'card'" class="staff-grid">
        <div
          v-for="(staff, index) in staffList"
          :key="staff._id"
          class="staff-card"
        >
          <div class="card-header">
            <img
              :src="getStaffAvatar(staff, index)"
              :alt="staff.name"
              class="staff-avatar"
              @error="(e) => {
                (e.target as HTMLImageElement).src = '/images/doctor1.png'
              }"
            />
            <div class="status-tags">
              <span class="status-tag status-active">在职</span>
              <span v-if="isFullTime(staff)" class="status-tag status-fulltime">全职</span>
              <span v-else class="status-tag status-external">外聘</span>
            </div>
          </div>

          <div class="card-body">
            <h3 class="staff-name">{{ maskName(staff.name) }}</h3>
            <div v-if="calculateAge(staff.birthday)" class="staff-age">
              {{ calculateAge(staff.birthday) }}岁
            </div>
            <div class="staff-job">{{ getJobDisplay(staff) }}</div>
          </div>

          <div class="card-actions">
            <button class="action-btn detail-btn" @click="viewDetail(staff)">
              详情
            </button>
            <button class="action-btn delete-btn" @click="deleteStaff(staff, $event)">
              删除
            </button>
          </div>
        </div>
      </div>

      <!-- 列表视图 -->
      <div v-else class="staff-list-view">
        <div class="list-header">
          <div class="list-col list-col-avatar">头像</div>
          <div class="list-col list-col-name">姓名</div>
          <div class="list-col list-col-age">年龄</div>
          <div class="list-col list-col-job">职位</div>
          <div class="list-col list-col-dept">部门</div>
          <div class="list-col list-col-phone">电话</div>
          <div class="list-col list-col-email">邮箱</div>
          <div class="list-col list-col-status">状态</div>
          <div class="list-col list-col-actions">操作</div>
        </div>
        <div
          v-for="(staff, index) in staffList"
          :key="staff._id"
          class="list-row"
        >
          <div class="list-col list-col-avatar">
            <img
              :src="getStaffAvatar(staff, index)"
              :alt="staff.name"
              class="list-avatar"
              @error="(e) => {
                (e.target as HTMLImageElement).src = '/images/doctor1.png'
              }"
            />
          </div>
          <div class="list-col list-col-name">
            <span class="list-name">{{ staff.name }}</span>
          </div>
          <div class="list-col list-col-age">
            <span v-if="calculateAge(staff.birthday)">{{ calculateAge(staff.birthday) }}岁</span>
            <span v-else class="text-muted">-</span>
          </div>
          <div class="list-col list-col-job">
            <span>{{ getJobDisplay(staff) }}</span>
          </div>
          <div class="list-col list-col-dept">
            <span>{{ staff.department || '-' }}</span>
          </div>
          <div class="list-col list-col-phone">
            <span>{{ staff.phone || '-' }}</span>
          </div>
          <div class="list-col list-col-email">
            <span>{{ staff.email || '-' }}</span>
          </div>
          <div class="list-col list-col-status">
            <span class="status-tag status-active">在职</span>
            <span v-if="isFullTime(staff)" class="status-tag status-fulltime">全职</span>
            <span v-else class="status-tag status-external">外聘</span>
          </div>
          <div class="list-col list-col-actions">
            <button class="action-btn detail-btn" @click="viewDetail(staff)">
              详情
            </button>
            <button class="action-btn delete-btn" @click="deleteStaff(staff, $event)">
              删除
            </button>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1 || total > 0" class="pagination-wrapper">
        <div class="pagination-info">
          共 {{ total }} 条记录，每页显示 {{ pageSize }} 条
        </div>
        <div class="pagination">
          <button
            class="page-btn"
            :disabled="currentPage === 1"
            @click="currentPage = 1; fetchStaffList()"
          >
            首页
          </button>
          <button
            class="page-btn"
            :disabled="currentPage === 1"
            @click="currentPage--; fetchStaffList()"
          >
            上一页
          </button>

          <!-- 页码按钮 -->
          <div class="page-numbers">
            <button
              v-for="page in getPageNumbers()"
              :key="page"
              class="page-number-btn"
              :class="{ active: page === currentPage, ellipsis: page === '...' }"
              :disabled="page === '...'"
              @click="page !== '...' && (currentPage = page as number); fetchStaffList()"
            >
              {{ page }}
            </button>
          </div>

          <button
            class="page-btn"
            :disabled="currentPage === totalPages"
            @click="currentPage++; fetchStaffList()"
          >
            下一页
          </button>
          <button
            class="page-btn"
            :disabled="currentPage === totalPages"
            @click="currentPage = totalPages; fetchStaffList()"
          >
            末页
          </button>

          <div class="page-jump">
            <span>跳至</span>
            <input
              type="number"
              :min="1"
              :max="totalPages"
              v-model.number="jumpPage"
              class="page-input"
              @keyup.enter="jumpToPage"
            />
            <span>页</span>
            <button class="page-jump-btn" @click="jumpToPage">确定</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 新建员工对话框 -->
    <div v-if="showCreateDialog" class="modal-overlay" @click="closeCreateDialog">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2 class="modal-title">新建员工</h2>
          <button class="modal-close" @click="closeCreateDialog">×</button>
        </div>
        <div class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">姓名 <span class="required">*</span></label>
              <input
                v-model="newStaffForm.name"
                type="text"
                class="form-input"
                placeholder="请输入姓名"
              />
            </div>
            <div class="form-group">
              <label class="form-label">工号</label>
              <input
                v-model="newStaffForm.employeeId"
                type="text"
                class="form-input"
                placeholder="留空将自动生成"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">性别</label>
              <select v-model="newStaffForm.gender" class="form-input">
                <option value="">请选择</option>
                <option value="男">男</option>
                <option value="女">女</option>
                <option value="保密">保密</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">出生日期</label>
              <input
                v-model="newStaffForm.birthday"
                type="date"
                class="form-input"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">手机号码</label>
              <input
                v-model="newStaffForm.phone"
                type="tel"
                class="form-input"
                placeholder="请输入手机号码"
              />
            </div>
            <div class="form-group">
              <label class="form-label">邮箱</label>
              <input
                v-model="newStaffForm.email"
                type="email"
                class="form-input"
                placeholder="请输入邮箱"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">部门</label>
              <input
                v-model="newStaffForm.department"
                type="text"
                class="form-input"
                placeholder="请输入部门"
              />
            </div>
            <div class="form-group">
              <label class="form-label">职位</label>
              <input
                v-model="newStaffForm.position"
                type="text"
                class="form-input"
                placeholder="请输入职位"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">职称</label>
              <input
                v-model="newStaffForm.jobTitle"
                type="text"
                class="form-input"
                placeholder="请输入职称"
              />
            </div>
            <div class="form-group">
              <label class="form-label">工作状态</label>
              <select v-model="newStaffForm.workStatus" class="form-input">
                <option value="在职">在职</option>
                <option value="离职">离职</option>
                <option value="休假">休假</option>
                <option value="停职">停职</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">入职日期</label>
              <input
                v-model="newStaffForm.hireDate"
                type="date"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label class="form-label">身份证号</label>
              <input
                v-model="newStaffForm.idCard"
                type="text"
                class="form-input"
                placeholder="请输入身份证号"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group form-group-full">
              <label class="form-label">地址</label>
              <input
                v-model="newStaffForm.address"
                type="text"
                class="form-input"
                placeholder="请输入地址"
              />
            </div>
          </div>

          <div class="form-section-title">紧急联系人</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">联系人姓名</label>
              <input
                v-model="newStaffForm.emergencyContact.name"
                type="text"
                class="form-input"
                placeholder="请输入联系人姓名"
              />
            </div>
            <div class="form-group">
              <label class="form-label">联系电话</label>
              <input
                v-model="newStaffForm.emergencyContact.phone"
                type="tel"
                class="form-input"
                placeholder="请输入联系电话"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">关系</label>
              <input
                v-model="newStaffForm.emergencyContact.relationship"
                type="text"
                class="form-input"
                placeholder="请输入关系"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group form-group-full">
              <label class="form-label">备注</label>
              <textarea
                v-model="newStaffForm.remarks"
                class="form-textarea"
                placeholder="请输入备注信息"
                rows="3"
              ></textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="modal-btn cancel-btn" @click="closeCreateDialog">取消</button>
          <button class="modal-btn confirm-btn" @click="createStaff" :disabled="creating">
            {{ creating ? '创建中...' : '创建' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7f4;
  padding: 24px;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  color: #2d2f31;
  margin: 0 0 20px 0;
}

.header-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.filter-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-tab {
  padding: 8px 16px;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-tab:hover {
  background: #f5f5f5;
}

.filter-tab.active {
  background: #e9ecef;
  border-color: #007aff;
  color: #007aff;
  font-weight: 500;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.view-toggle {
  display: flex;
  gap: 4px;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 4px;
}

.view-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  color: #666;
}

.view-btn:hover {
  background: #f5f5f5;
}

.view-btn.active {
  background: #007aff;
  color: #fff;
}

.view-icon {
  font-size: 18px;
  line-height: 1;
}

.search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  font-size: 16px;
  color: #999;
}

.search-input {
  padding: 10px 16px 10px 36px;
  border: 1px solid #e0e0e0;
  border-radius: 20px;
  font-size: 14px;
  outline: none;
  width: 200px;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #007aff;
}

.add-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #4CAF50;
  border: none;
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  box-shadow: 0 2px 8px rgba(76, 175, 80, 0.3);
}

.add-btn:hover {
  background: #45a049;
}

.add-icon {
  line-height: 1;
}

.staff-list-container {
  background: #ffffff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  min-height: 400px;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #007aff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 18px;
  font-weight: 500;
  color: #2d2f31;
  margin-bottom: 8px;
}

.empty-subtitle {
  font-size: 14px;
  color: #6e736c;
}

/* 员工卡片网格 - 每行3个 */
.staff-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-bottom: 24px;
}

.staff-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  position: relative;
}

.staff-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  border-color: #007aff;
}

.card-header {
  position: relative;
  margin-bottom: 16px;
}

.staff-avatar {
  width: 100%;
  height: 200px;
  object-fit: cover;
  border-radius: 8px;
  background: #f5f5f5;
}

.status-tags {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.status-tag {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.status-active {
  background: #4CAF50;
  color: #fff;
}

.status-fulltime {
  background: #e9ecef;
  color: #666;
}

.status-external {
  background: #e9ecef;
  color: #666;
}

.card-body {
  text-align: center;
}

.staff-name {
  font-size: 20px;
  font-weight: 600;
  color: #2d2f31;
  margin: 0 0 8px 0;
}

.staff-age {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.staff-job {
  font-size: 14px;
  color: #999;
}

.card-actions {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-top: 16px;
}

.action-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.detail-btn {
  background-color: #007aff;
  color: #fff;
}

.detail-btn:hover {
  background-color: #0056b3;
}

.delete-btn {
  background-color: #f44336;
  color: #fff;
}

.delete-btn:hover {
  background-color: #da190b;
}

/* 列表视图 */
.staff-list-view {
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
}

.list-header {
  display: grid;
  grid-template-columns: 80px 120px 80px 150px 120px 140px 200px 120px 140px;
  gap: 16px;
  padding: 16px 20px;
  background: #f8f9fa;
  border-bottom: 2px solid #e9ecef;
  font-weight: 600;
  font-size: 14px;
  color: #2d2f31;
}

.list-row {
  display: grid;
  grid-template-columns: 80px 120px 80px 150px 120px 140px 200px 120px 140px;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid #e9ecef;
  transition: background-color 0.2s;
  align-items: center;
}

.list-row:hover {
  background: #f8f9fa;
}

.list-col {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #2d2f31;
}

.list-col-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.list-col-actions .action-btn {
  font-size: 12px;
  padding: 6px 12px;
}

.list-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
}

.list-name {
  font-weight: 500;
  color: #2d2f31;
}

.text-muted {
  color: #999;
}

/* 分页 */
.pagination-wrapper {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e9ecef;
}

.pagination-info {
  text-align: center;
  font-size: 14px;
  color: #6e736c;
  margin-bottom: 16px;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.page-btn {
  padding: 8px 16px;
  background-color: #007aff;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
  min-width: 60px;
}

.page-btn:hover:not(:disabled) {
  background-color: #0056b3;
}

.page-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  gap: 4px;
  align-items: center;
}

.page-number-btn {
  min-width: 36px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid #e0e0e0;
  background: #ffffff;
  color: #2d2f31;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-number-btn:hover:not(:disabled):not(.active) {
  background: #f5f5f5;
  border-color: #007aff;
}

.page-number-btn.active {
  background: #007aff;
  color: #fff;
  border-color: #007aff;
}

.page-number-btn.ellipsis {
  cursor: default;
  border: none;
  background: transparent;
}

.page-number-btn.ellipsis:hover {
  background: transparent;
}

.page-jump {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 16px;
  padding-left: 16px;
  border-left: 1px solid #e9ecef;
  font-size: 14px;
  color: #666;
}

.page-input {
  width: 60px;
  padding: 6px 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  text-align: center;
  outline: none;
}

.page-input:focus {
  border-color: #007aff;
}

.page-jump-btn {
  padding: 6px 12px;
  background: #4CAF50;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.page-jump-btn:hover {
  background: #45a049;
}

/* 新建员工对话框 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #ffffff;
  border-radius: 12px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e9ecef;
}

.modal-title {
  font-size: 20px;
  font-weight: 600;
  color: #2d2f31;
  margin: 0;
}

.modal-close {
  background: none;
  border: none;
  font-size: 28px;
  color: #6e736c;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.modal-close:hover {
  background-color: #f5f5f5;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid #e9ecef;
}

.modal-btn {
  padding: 10px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.cancel-btn {
  background-color: #f5f5f5;
  color: #666;
}

.cancel-btn:hover {
  background-color: #e0e0e0;
}

.confirm-btn {
  background-color: #007aff;
  color: #fff;
}

.confirm-btn:hover:not(:disabled) {
  background-color: #0056b3;
}

.confirm-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.form-section-title {
  font-size: 16px;
  font-weight: 600;
  color: #2d2f31;
  margin: 24px 0 16px 0;
  padding-top: 16px;
  border-top: 1px solid #e9ecef;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group-full {
  grid-column: 1 / -1;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: #2d2f31;
}

.required {
  color: #f44336;
}

.form-input,
.form-textarea {
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
  font-family: inherit;
}

.form-input:focus,
.form-textarea:focus {
  border-color: #007aff;
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

@media (max-width: 1200px) {
  .staff-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 1200px) {
  .list-header,
  .list-row {
    grid-template-columns: 60px 100px 60px 120px 100px 120px 150px 100px 120px;
    font-size: 12px;
    gap: 8px;
    padding: 12px 16px;
  }
}

@media (max-width: 768px) {
  .staff-grid {
    grid-template-columns: 1fr;
  }

  .header-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-tabs {
    justify-content: center;
  }

  .header-actions {
    justify-content: center;
    flex-wrap: wrap;
  }

  .list-header,
  .list-row {
    display: none; /* 移动端隐藏列表视图，建议使用卡片视图 */
  }

  .list-header.mobile-visible,
  .list-row.mobile-visible {
    display: block;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .modal-content {
    width: 95%;
    max-height: 95vh;
  }

  .pagination {
    flex-direction: column;
    gap: 12px;
  }

  .page-jump {
    margin-left: 0;
    padding-left: 0;
    border-left: none;
    border-top: 1px solid #e9ecef;
    padding-top: 12px;
    width: 100%;
    justify-content: center;
  }

  .page-numbers {
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
