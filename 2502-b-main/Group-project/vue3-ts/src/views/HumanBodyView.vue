<template>
  <div class="dashboard-container">
    <!-- 背景网格 -->
    <div class="grid-background"></div>
    
    <!-- 顶部标题栏 -->
    <div class="header">
      <div class="title-section">
        <h1 class="main-title">智慧医院数据监控中心</h1>
        <div class="datetime">{{ currentDateTime }}</div>
      </div>
      <button class="fullscreen-btn" @click="toggleFullscreen" :title="isFullscreen ? '退出全屏' : '全屏显示'">
        <span v-if="!isFullscreen">⛶</span>
        <span v-else>⛶</span>
      </button>
    </div>

    <!-- 主要内容区域 -->
    <div class="content-wrapper">
      <!-- 左侧面板 - 三个模块 -->
      <div class="left-panel">
        <!-- 今日关键指标 -->
        <div class="panel-card key-indicators-card">
          <div class="card-title">
            <span class="card-icon">📅</span>
            今日关键指标
          </div>
          <div class="key-indicators">
            <div class="indicator-item">
              <div class="indicator-icon-simple">📅</div>
              <div class="indicator-content">
                <div class="indicator-label">今日接诊患者</div>
                <div class="indicator-value">{{ keyIndicators.patients }}</div>
              </div>
            </div>
            <div class="indicator-item">
              <div class="indicator-icon-simple">➕</div>
              <div class="indicator-content">
                <div class="indicator-label">在岗医护人员</div>
                <div class="indicator-value">{{ keyIndicators.staff }}</div>
              </div>
            </div>
            <div class="indicator-item">
              <div class="indicator-icon-simple">🛏️</div>
              <div class="indicator-content">
                <div class="indicator-label">床位使用率</div>
                <div class="indicator-value">{{ keyIndicators.bedRate }}</div>
              </div>
            </div>
            <div class="indicator-item">
              <div class="indicator-icon-simple">⚠️</div>
              <div class="indicator-content">
                <div class="indicator-label">急诊病例</div>
                <div class="indicator-value">{{ keyIndicators.emergency }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 床位使用情况 -->
        <div class="panel-card bed-usage-card">
          <div class="card-title">
            <span class="card-icon">🛏️</span>
            床位使用情况
          </div>
          <div class="bed-chart-wrapper">
            <div class="chart-container" ref="bedChartRef"></div>
          </div>
        </div>

        <!-- 设备状态监控 -->
        <div class="panel-card">
          <div class="card-title">
            <span class="card-icon">🖥️</span>
            设备状态监控
          </div>
          <div class="equipment-table">
            <div class="table-header">
              <div class="table-cell">设备名称</div>
              <div class="table-cell">状态</div>
              <div class="table-cell">使用率</div>
            </div>
            <div
              v-for="(equipment, index) in equipmentList"
              :key="index"
              class="table-row"
            >
              <div class="table-cell">{{ equipment.name }}</div>
              <div class="table-cell">
                <span :class="['status-badge', equipment.statusClass]">
                  {{ equipment.status }}
                </span>
              </div>
              <div class="table-cell">{{ equipment.usage }}%</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 中央区域 - 包含人体模型和柱状图 -->
      <div class="center-section">
        <!-- 中央3D人体模型 - 70% -->
        <div class="center-panel">
          <div class="human-body-container" ref="humanBodyRef">
            <div class="human-body-overlay"></div>
            <!-- 肌肉信息面板 -->
            <div v-if="selectedMuscle" class="muscle-info-panel">
              <div class="muscle-info-header">
                <h3>{{ selectedMuscle.name }}</h3>
                <button class="close-btn" @click="closeMuscleInfo">×</button>
              </div>
              <div class="muscle-info-content">
                <div class="muscle-info-item">
                  <span class="label">位置：</span>
                  <span class="value">{{ selectedMuscle.location }}</span>
                </div>
                <div class="muscle-info-item">
                  <span class="label">功能：</span>
                  <span class="value">{{ selectedMuscle.function }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.origin">
                  <span class="label">起点：</span>
                  <span class="value">{{ selectedMuscle.origin }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.insertion">
                  <span class="label">止点：</span>
                  <span class="value">{{ selectedMuscle.insertion }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.innervation">
                  <span class="label">神经支配：</span>
                  <span class="value">{{ selectedMuscle.innervation }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.bloodSupply">
                  <span class="label">血液供应：</span>
                  <span class="value">{{ selectedMuscle.bloodSupply }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.description">
                  <span class="label">描述：</span>
                  <span class="value">{{ selectedMuscle.description }}</span>
                </div>
                <div class="muscle-info-item" v-if="selectedMuscle.clinicalNotes" style="background: rgba(255, 193, 7, 0.1); border-left-color: rgba(255, 193, 7, 0.5);">
                  <span class="label" style="color: #ffc107;">临床提示：</span>
                  <span class="value">{{ selectedMuscle.clinicalNotes }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部柱状图 - 30% -->
        <div class="bottom-panel">
          <div class="panel-card">
            <div class="card-title">科室患者分布</div>
            <div class="chart-container" ref="departmentChartRef"></div>
          </div>
        </div>
      </div>

      <!-- 右侧面板 - 三个模块 -->
      <div class="right-panel">
        <!-- 药品库存预警 -->
        <div class="panel-card">
          <div class="card-title">药品库存预警</div>
          <div class="chart-container" ref="drugChartRef"></div>
        </div>

        <!-- 患者流量趋势 -->
        <div class="panel-card">
          <div class="card-title">患者流量趋势</div>
          <div class="chart-container" ref="flowChartRef"></div>
        </div>

        <!-- 实时通知 -->
        <div class="panel-card">
          <div class="card-title">实时通知</div>
          <div class="notifications-list">
            <div
              v-for="(notification, index) in notifications"
              :key="index"
              class="notification-item"
              :class="notification.type"
            >
              <div class="notification-time">{{ notification.time }}</div>
              <div class="notification-content">{{ notification.content }}</div>
              <div class="notification-label">{{ notification.label }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import * as echarts from 'echarts'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// 当前日期时间
const currentDateTime = ref('')

// 全屏状态
const isFullscreen = ref(false)

// 今日关键指标
const keyIndicators = ref({
  patients: 231,
  staff: 157,
  bedRate: '95%',
  emergency: 21
})

// 设备列表
const equipmentList = ref([
  { name: 'CT扫描仪-01', status: '维护中', statusClass: 'maintenance', usage: 0 },
  { name: 'X光机-03', status: '正常', statusClass: 'normal', usage: 66 },
  { name: 'MRI设备-02', status: '使用中', statusClass: 'in-use', usage: 97 },
  { name: 'MRI设备-02', status: '维护中', statusClass: 'maintenance', usage: 0 },
  { name: '设备-04', status: '维护', statusClass: 'maintenance', usage: 0 }
])

// 通知列表
const notifications = ref([
  {
    time: '09:05',
    content: '门诊大厅人流量较大,请加强引导',
    label: '提醒',
    type: 'reminder'
  },
  {
    time: '09:00',
    content: '新增COVID-19疑似病例,已启动应急预案',
    label: '紧急',
    type: 'urgent'
  },
  {
    time: '09:30',
    content: '诊科收治重症患者，需要紧急处理',
    label: '紧急',
    type: 'urgent'
  },
  {
    time: '09:25',
    content: 'ICU病房3床位患者生命体征稳定',
    label: '正常',
    type: 'normal'
  }
])

// 图表引用
const bedChartRef = ref<HTMLDivElement | null>(null)
const drugChartRef = ref<HTMLDivElement | null>(null)
const flowChartRef = ref<HTMLDivElement | null>(null)
const departmentChartRef = ref<HTMLDivElement | null>(null)
const humanBodyRef = ref<HTMLDivElement | null>(null)

// Three.js 相关
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let humanBody: THREE.Group | null = null
let animationId: number | null = null
let controls: OrbitControls | null = null
let raycaster: THREE.Raycaster | null = null
let mouse: THREE.Vector2 = new THREE.Vector2()
let clickableMarkers: THREE.Mesh[] = []

// 选中的肌肉信息
const selectedMuscle = ref<any>(null)

// 肌肉部位数据（根据图片中的标注点）
const muscleData: Record<number, any> = {
  1: {
    name: '胸锁乳突肌/上斜方肌',
    location: '右侧颈部（下颌线下方，耳后区域）',
    function: '头部旋转和侧屈（胸锁乳突肌）；肩胛骨上提和旋转（上斜方肌）',
    origin: '胸锁乳突肌：胸骨柄和锁骨；上斜方肌：枕骨、项韧带',
    insertion: '胸锁乳突肌：颞骨乳突；上斜方肌：锁骨外侧1/3',
    innervation: '副神经（CN XI）',
    bloodSupply: '甲状腺上动脉、枕动脉',
    description: '位于右侧颈部上段，是颈部重要的旋转肌和肩部稳定肌。胸锁乳突肌负责头部旋转和侧屈，上斜方肌参与肩胛骨的上提和旋转运动。',
    clinicalNotes: '此区域肌肉紧张可能导致头痛、颈部僵硬和肩部不适。'
  },
  2: {
    name: '胸大肌',
    location: '左侧上胸部',
    function: '肩关节内收、内旋和屈曲',
    origin: '锁骨、胸骨、第1-6肋软骨',
    insertion: '肱骨大结节嵴',
    innervation: '胸内、外侧神经',
    bloodSupply: '胸肩峰动脉',
    description: '覆盖胸部的主要肌肉，参与上肢运动'
  },
  3: {
    name: '左三角肌',
    location: '左肩',
    function: '肩关节外展、前屈和后伸',
    origin: '锁骨外侧、肩峰、肩胛冈',
    insertion: '肱骨三角肌粗隆',
    innervation: '腋神经',
    bloodSupply: '旋肱后动脉',
    description: '肩部最外层肌肉，形成肩部轮廓'
  },
  4: {
    name: '右肱二头肌',
    location: '右上臂前侧',
    function: '肘关节屈曲、前臂旋后',
    origin: '长头：肩胛骨盂上结节；短头：肩胛骨喙突',
    insertion: '桡骨粗隆',
    innervation: '肌皮神经',
    bloodSupply: '肱动脉',
    description: '上臂前侧的主要屈肌'
  },
  5: {
    name: '肋骨（骨性结构）',
    location: '右侧肋骨前端',
    function: '保护胸腔内脏器，参与呼吸运动',
    origin: '胸椎椎体',
    insertion: '胸骨（真肋）或上位肋骨（假肋）',
    innervation: '肋间神经',
    bloodSupply: '肋间动脉',
    description: '构成胸廓的骨性结构，保护心脏和肺部'
  },
  6: {
    name: '腹直肌',
    location: '腹部中央',
    function: '脊柱前屈、压缩腹腔',
    origin: '耻骨联合和耻骨嵴',
    insertion: '第5-7肋软骨和剑突',
    innervation: '肋间神经（T7-T12）',
    bloodSupply: '腹壁上、下动脉',
    description: '腹部前壁的主要肌肉，形成"六块腹肌"'
  },
  7: {
    name: '外斜肌',
    location: '左侧腹部',
    function: '脊柱侧屈和旋转，压缩腹腔',
    origin: '第5-12肋骨外侧面',
    insertion: '髂嵴、腹股沟韧带',
    innervation: '肋间神经、髂腹下神经',
    bloodSupply: '下位肋间动脉',
    description: '腹部侧壁的主要肌肉'
  },
  8: {
    name: '左前臂肌群（前侧）',
    location: '左前臂',
    function: '腕关节和手指的屈曲',
    origin: '肱骨内上髁',
    insertion: '腕骨、掌骨、指骨',
    innervation: '正中神经、尺神经',
    bloodSupply: '桡动脉、尺动脉',
    description: '前臂前侧的屈肌群，控制手腕和手指的屈曲运动'
  },
  9: {
    name: '右前臂肌群（前侧）',
    location: '右前臂',
    function: '腕关节和手指的屈曲',
    origin: '肱骨内上髁',
    insertion: '腕骨、掌骨、指骨',
    innervation: '正中神经、尺神经',
    bloodSupply: '桡动脉、尺动脉',
    description: '前臂前侧的屈肌群，控制手腕和手指的屈曲运动'
  },
  10: {
    name: '左股四头肌',
    location: '左大腿前侧',
    function: '膝关节伸展',
    origin: '股直肌：髂前下棘；股外侧肌：股骨粗线外侧；股内侧肌：股骨粗线内侧；股中间肌：股骨前面',
    insertion: '胫骨粗隆（通过髌韧带）',
    innervation: '股神经',
    bloodSupply: '股动脉',
    description: '大腿前侧的主要伸肌群，包括股直肌、股外侧肌、股内侧肌和股中间肌'
  },
  11: {
    name: '内收肌群/缝匠肌',
    location: '左大腿内侧',
    function: '髋关节内收（内收肌）；髋关节屈曲、外旋和膝关节屈曲（缝匠肌）',
    origin: '内收肌：耻骨、坐骨；缝匠肌：髂前上棘',
    insertion: '内收肌：股骨粗线；缝匠肌：胫骨上端内侧',
    innervation: '闭孔神经（内收肌）；股神经（缝匠肌）',
    bloodSupply: '闭孔动脉、股动脉',
    description: '大腿内侧的肌肉群，包括内收长肌、内收短肌、内收大肌和缝匠肌'
  }
}

// 标记点位置（相对于模型中心的3D坐标，根据图片中的精确标注位置）
// 注意：X轴正值为右侧，负值为左侧；Y轴正值为上方，负值为下方；Z轴正值为前方，负值为后方
const markerPositions: Record<number, THREE.Vector3> = {
  1: new THREE.Vector3(0.25, 2.2, 0.15),     // 右侧颈部，胸锁乳突肌和上斜方肌区域（精确定位到颈部右侧）
  2: new THREE.Vector3(-0.35, 1.55, 0.22),   // 左侧胸大肌
  3: new THREE.Vector3(-0.68, 1.45, 0.08),   // 左三角肌，左肩
  4: new THREE.Vector3(0.72, 1.15, 0.15),    // 右肱二头肌，右上臂前侧
  5: new THREE.Vector3(0.45, 1.0, 0.18),     // 右侧肋骨前端的骨性结构
  6: new THREE.Vector3(0, 0.65, 0.25),       // 腹直肌，腹部中央（六块腹肌区域）
  7: new THREE.Vector3(-0.48, 0.35, 0.12),   // 左侧外斜肌，腹部左侧
  8: new THREE.Vector3(-0.78, 0.55, 0.08),   // 左前臂肌肉（前侧肌群）
  9: new THREE.Vector3(0.78, 0.55, 0.08),    // 右前臂肌肉（前侧肌群）
  10: new THREE.Vector3(-0.32, -0.45, 0.12), // 左股四头肌，左大腿前侧
  11: new THREE.Vector3(-0.28, -0.2, 0.15)   // 左大腿内侧，内收肌和缝匠肌
}

// ECharts 实例
let bedChart: echarts.ECharts | null = null
let drugChart: echarts.ECharts | null = null
let flowChart: echarts.ECharts | null = null
let departmentChart: echarts.ECharts | null = null

// 计算基础字体大小（基于视口宽度）
const baseFontSize = computed(() => {
  return Math.min(window.innerWidth / 100, window.innerHeight / 60)
})

// 更新日期时间
const updateDateTime = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const weekday = weekdays[now.getDay()]
  
  currentDateTime.value = `${year}.${month}.${day} ${hours}:${minutes}:${seconds} ${weekday}`
}

// 切换全屏
const toggleFullscreen = async () => {
  if (!document.fullscreenElement) {
    // 进入全屏
    const element = document.documentElement
    
    try {
      if (element.requestFullscreen) {
        await element.requestFullscreen()
      } else if ((element as any).webkitRequestFullscreen) {
        await (element as any).webkitRequestFullscreen()
      } else if ((element as any).msRequestFullscreen) {
        await (element as any).msRequestFullscreen()
      }
      
      // 全屏成功后再添加类名和调整尺寸
      document.body.classList.add('fullscreen-mode')
      // 强制设置背景色 - 设置所有层级的背景
      document.documentElement.style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
      document.documentElement.style.backgroundColor = '#0a1628'
      document.body.style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
      document.body.style.backgroundColor = '#0a1628'
      const app = document.getElementById('app')
      if (app) {
        (app as HTMLElement).style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
        ;(app as HTMLElement).style.backgroundColor = '#0a1628'
      }
      // 等待DOM更新完成后再调整
      setTimeout(() => {
        // 强制隐藏侧边栏
        const sidebar = document.querySelector('.sidebar')
        if (sidebar) {
          (sidebar as HTMLElement).style.display = 'none'
          ;(sidebar as HTMLElement).style.visibility = 'hidden'
          ;(sidebar as HTMLElement).style.opacity = '0'
          ;(sidebar as HTMLElement).style.width = '0'
          ;(sidebar as HTMLElement).style.position = 'absolute'
          ;(sidebar as HTMLElement).style.left = '-9999px'
          ;(sidebar as HTMLElement).style.pointerEvents = 'none'
        }
        
        // 强制显示内容
        const appShell = document.querySelector('.app-shell')
        if (appShell) {
          (appShell as HTMLElement).style.gridTemplateColumns = '0 1fr'
          ;(appShell as HTMLElement).style.width = '100vw'
          ;(appShell as HTMLElement).style.height = '100vh'
          ;(appShell as HTMLElement).style.position = 'fixed'
          ;(appShell as HTMLElement).style.top = '0'
          ;(appShell as HTMLElement).style.left = '0'
          ;(appShell as HTMLElement).style.right = '0'
          ;(appShell as HTMLElement).style.bottom = '0'
        }
        
        const main = document.querySelector('.main')
        if (main) {
          (main as HTMLElement).style.width = '100vw'
          ;(main as HTMLElement).style.height = '100vh'
          ;(main as HTMLElement).style.margin = '0'
          ;(main as HTMLElement).style.padding = '0'
        }
        
        const dashboardContainer = document.querySelector('.dashboard-container')
        if (dashboardContainer) {
          (dashboardContainer as HTMLElement).style.display = 'flex'
          ;(dashboardContainer as HTMLElement).style.visibility = 'visible'
          ;(dashboardContainer as HTMLElement).style.opacity = '1'
          ;(dashboardContainer as HTMLElement).style.width = '100vw'
          ;(dashboardContainer as HTMLElement).style.height = '100vh'
          ;(dashboardContainer as HTMLElement).style.position = 'fixed'
          ;(dashboardContainer as HTMLElement).style.top = '0'
          ;(dashboardContainer as HTMLElement).style.left = '0'
          ;(dashboardContainer as HTMLElement).style.right = '0'
          ;(dashboardContainer as HTMLElement).style.bottom = '0'
        }
        
        const contentWrapper = document.querySelector('.content-wrapper')
        if (contentWrapper) {
          (contentWrapper as HTMLElement).style.display = 'grid'
          ;(contentWrapper as HTMLElement).style.visibility = 'visible'
          ;(contentWrapper as HTMLElement).style.opacity = '1'
          ;(contentWrapper as HTMLElement).style.gridTemplateColumns = '25% 1fr 25%'
          ;(contentWrapper as HTMLElement).style.width = '100%'
          ;(contentWrapper as HTMLElement).style.height = '100%'
        }
        
        // 重新调整所有图表
        handleResize()
        // 重新调整3D模型
        const handle3DResize = (window as any).__handle3DResize
        if (handle3DResize) {
          handle3DResize()
        }
      }, 300)
    } catch (error) {
      console.error('全屏失败:', error)
    }
  } else {
    // 退出全屏
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen()
      } else if ((document as any).webkitExitFullscreen) {
        await (document as any).webkitExitFullscreen()
      } else if ((document as any).msExitFullscreen) {
        await (document as any).msExitFullscreen()
      }
      
      // 退出全屏后移除类名和调整尺寸
      document.body.classList.remove('fullscreen-mode')
      // 等待DOM更新完成后再调整
      setTimeout(() => {
        // 重新调整所有图表
        handleResize()
        // 重新调整3D模型
        const handle3DResize = (window as any).__handle3DResize
        if (handle3DResize) {
          handle3DResize()
        }
      }, 300)
    } catch (error) {
      console.error('退出全屏失败:', error)
    }
  }
}

// 监听全屏状态变化
const handleFullscreenChange = () => {
  const isCurrentlyFullscreen = !!(
    document.fullscreenElement ||
    (document as any).webkitFullscreenElement ||
    (document as any).msFullscreenElement
  )
  
  isFullscreen.value = isCurrentlyFullscreen
  
  // 延迟更新，确保全屏API完成后再调整
  setTimeout(() => {
    // 同步更新 body 类
    if (isCurrentlyFullscreen) {
      document.body.classList.add('fullscreen-mode')
      // 强制设置背景色 - 设置所有层级的背景
      document.documentElement.style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
      document.documentElement.style.backgroundColor = '#0a1628'
      document.body.style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
      document.body.style.backgroundColor = '#0a1628'
      const app = document.getElementById('app')
      if (app) {
        (app as HTMLElement).style.background = 'linear-gradient(135deg, #0a1628 0%, #1a2332 100%)'
        ;(app as HTMLElement).style.backgroundColor = '#0a1628'
      }
      
      // 强制隐藏侧边栏
      const sidebar = document.querySelector('.sidebar')
      if (sidebar) {
        (sidebar as HTMLElement).style.display = 'none'
        ;(sidebar as HTMLElement).style.visibility = 'hidden'
        ;(sidebar as HTMLElement).style.opacity = '0'
        ;(sidebar as HTMLElement).style.width = '0'
        ;(sidebar as HTMLElement).style.position = 'absolute'
        ;(sidebar as HTMLElement).style.left = '-9999px'
        ;(sidebar as HTMLElement).style.pointerEvents = 'none'
      }
      
      // 强制显示内容
      const appShell = document.querySelector('.app-shell')
      if (appShell) {
        (appShell as HTMLElement).style.gridTemplateColumns = '0 1fr'
        ;(appShell as HTMLElement).style.width = '100vw'
        ;(appShell as HTMLElement).style.height = '100vh'
        ;(appShell as HTMLElement).style.position = 'fixed'
        ;(appShell as HTMLElement).style.top = '0'
        ;(appShell as HTMLElement).style.left = '0'
        ;(appShell as HTMLElement).style.right = '0'
        ;(appShell as HTMLElement).style.bottom = '0'
      }
      
      const main = document.querySelector('.main')
      if (main) {
        (main as HTMLElement).style.width = '100vw'
        ;(main as HTMLElement).style.height = '100vh'
        ;(main as HTMLElement).style.margin = '0'
        ;(main as HTMLElement).style.padding = '0'
      }
      
      const dashboardContainer = document.querySelector('.dashboard-container')
      if (dashboardContainer) {
        (dashboardContainer as HTMLElement).style.display = 'flex'
        ;(dashboardContainer as HTMLElement).style.visibility = 'visible'
        ;(dashboardContainer as HTMLElement).style.opacity = '1'
        ;(dashboardContainer as HTMLElement).style.width = '100vw'
        ;(dashboardContainer as HTMLElement).style.height = '100vh'
        ;(dashboardContainer as HTMLElement).style.position = 'fixed'
        ;(dashboardContainer as HTMLElement).style.top = '0'
        ;(dashboardContainer as HTMLElement).style.left = '0'
        ;(dashboardContainer as HTMLElement).style.right = '0'
        ;(dashboardContainer as HTMLElement).style.bottom = '0'
      }
      
      const contentWrapper = document.querySelector('.content-wrapper')
      if (contentWrapper) {
        (contentWrapper as HTMLElement).style.display = 'grid'
        ;(contentWrapper as HTMLElement).style.visibility = 'visible'
        ;(contentWrapper as HTMLElement).style.opacity = '1'
        ;(contentWrapper as HTMLElement).style.gridTemplateColumns = '25% 1fr 25%'
        ;(contentWrapper as HTMLElement).style.width = '100%'
        ;(contentWrapper as HTMLElement).style.height = '100%'
      }
      
      // 确保3D模型容器和canvas可以接收点击事件
      const humanBodyContainer = document.querySelector('.human-body-container')
      if (humanBodyContainer) {
        ;(humanBodyContainer as HTMLElement).style.pointerEvents = 'auto'
        ;(humanBodyContainer as HTMLElement).style.zIndex = '10'
        ;(humanBodyContainer as HTMLElement).style.position = 'relative'
      }
      
      // 确保canvas元素可以接收点击事件
      const canvas = document.querySelector('.human-body-container canvas')
      if (canvas) {
        ;(canvas as HTMLElement).style.pointerEvents = 'auto'
        ;(canvas as HTMLElement).style.zIndex = '10'
        ;(canvas as HTMLElement).style.position = 'relative'
      }
    } else {
      document.body.classList.remove('fullscreen-mode')
      // 恢复背景色
      document.documentElement.style.background = ''
      document.documentElement.style.backgroundColor = ''
      document.body.style.background = ''
      document.body.style.backgroundColor = ''
      const app = document.getElementById('app')
      if (app) {
        (app as HTMLElement).style.background = ''
        ;(app as HTMLElement).style.backgroundColor = ''
      }
      
      // 恢复侧边栏
      const sidebar = document.querySelector('.sidebar')
      if (sidebar) {
        (sidebar as HTMLElement).style.display = ''
        ;(sidebar as HTMLElement).style.visibility = ''
        ;(sidebar as HTMLElement).style.opacity = ''
        ;(sidebar as HTMLElement).style.width = ''
        ;(sidebar as HTMLElement).style.position = ''
        ;(sidebar as HTMLElement).style.left = ''
        ;(sidebar as HTMLElement).style.pointerEvents = ''
      }
      
      // 恢复其他元素
      const appShell = document.querySelector('.app-shell')
      if (appShell) {
        (appShell as HTMLElement).style.gridTemplateColumns = ''
        ;(appShell as HTMLElement).style.width = ''
        ;(appShell as HTMLElement).style.height = ''
        ;(appShell as HTMLElement).style.position = ''
        ;(appShell as HTMLElement).style.top = ''
        ;(appShell as HTMLElement).style.left = ''
        ;(appShell as HTMLElement).style.right = ''
        ;(appShell as HTMLElement).style.bottom = ''
      }
      
      const main = document.querySelector('.main')
      if (main) {
        (main as HTMLElement).style.width = ''
        ;(main as HTMLElement).style.height = ''
        ;(main as HTMLElement).style.margin = ''
        ;(main as HTMLElement).style.padding = ''
      }
      
      const dashboardContainer = document.querySelector('.dashboard-container')
      if (dashboardContainer) {
        (dashboardContainer as HTMLElement).style.position = ''
        ;(dashboardContainer as HTMLElement).style.top = ''
        ;(dashboardContainer as HTMLElement).style.left = ''
        ;(dashboardContainer as HTMLElement).style.right = ''
        ;(dashboardContainer as HTMLElement).style.bottom = ''
        ;(dashboardContainer as HTMLElement).style.width = ''
        ;(dashboardContainer as HTMLElement).style.height = ''
      }
      
      const contentWrapper = document.querySelector('.content-wrapper')
      if (contentWrapper) {
        (contentWrapper as HTMLElement).style.gridTemplateColumns = ''
        ;(contentWrapper as HTMLElement).style.width = ''
        ;(contentWrapper as HTMLElement).style.height = ''
      }
    }
    
    // 等待DOM更新完成后再调整
    setTimeout(() => {
      // 重新调整所有图表
      handleResize()
      
      // 重新调整3D模型
      const handle3DResize = (window as any).__handle3DResize
      if (handle3DResize) {
        handle3DResize()
      }
    }, 300)
  }, 100)
}

// 创建带数字的圆圈纹理
const createNumberedCircleTexture = (number: number, size: number = 64): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  
  if (!ctx) {
    throw new Error('无法创建Canvas上下文')
  }
  
  // 绘制白色圆圈
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.lineWidth = 1
  ctx.stroke()
  
  // 绘制黑色数字
  ctx.fillStyle = '#000000'
  ctx.font = `bold ${size * 0.5}px Arial`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(number.toString(), size / 2, size / 2)
  
  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

// 创建可点击的标记点（白色圆圈+黑色数字）
const createClickableMarkers = () => {
  if (!humanBody || !scene || !humanBodyRef.value) return
  
  clickableMarkers = []
  
  // 为每个标记点创建可点击的透明球体和带数字的圆圈sprite
  Object.keys(markerPositions).forEach((key) => {
    const id = parseInt(key)
    const position = markerPositions[id]
    
    if (!position || !humanBody) return
    
    // 创建透明的可点击球体（用于点击检测）
    const geometry = new THREE.SphereGeometry(0.12, 16, 16)
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.01, // 几乎完全透明，仅用于点击检测
      visible: true
    })
    const marker = new THREE.Mesh(geometry, material)
    
    // 设置位置
    marker.position.copy(position)
    
    // 存储标记点ID
    ;(marker as any).muscleId = id
    
    // 添加到场景
    humanBody.add(marker)
    clickableMarkers.push(marker)
    
    // 创建带数字的圆圈精灵
    const texture = createNumberedCircleTexture(id, 64)
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false
    })
    const sprite = new THREE.Sprite(spriteMaterial)
    sprite.scale.set(0.15, 0.15, 1)
    sprite.position.copy(position)
    // 根据位置调整sprite的Z轴，确保在模型表面可见
    // 对于后侧标记点（Z轴负值），需要更向前移动
    if (position.z < 0) {
      sprite.position.z = position.z + 0.12 // 后侧标记点需要更向前
    } else {
      sprite.position.z = position.z + 0.05 // 前侧标记点稍微向前
    }
    
    // 存储标记点ID到sprite
    ;(sprite as any).muscleId = id
    
    // 添加到场景
    humanBody.add(sprite)
  })
}

// 处理模型点击事件
const onModelClick = (event: MouseEvent) => {
  if (!raycaster || !camera || !renderer || !humanBodyRef.value) return
  
  // 计算鼠标在归一化设备坐标中的位置
  const rect = renderer.domElement.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  // 更新射线
  raycaster.setFromCamera(mouse, camera)
  
  // 检测与标记点的交点
  const intersects = raycaster.intersectObjects(clickableMarkers)
  
  if (intersects.length > 0 && intersects[0]) {
    const clickedMarker = intersects[0].object as THREE.Mesh
    const muscleId = (clickedMarker as any).muscleId
    
    if (muscleId && muscleData[muscleId]) {
      selectedMuscle.value = muscleData[muscleId]
    }
  }
}

// 关闭肌肉信息面板
const closeMuscleInfo = () => {
  selectedMuscle.value = null
}

// 加载真实3D人体模型（直接渲染，保持原始材质）
const loadRealHumanModel = async (): Promise<THREE.Object3D | null> => {
  return new Promise((resolve) => {
    const loader = new GLTFLoader()
    const modelUrl = '/models/human-body.glb'
    
    const timeout = setTimeout(() => {
      console.warn('模型加载超时')
      resolve(null)
    }, 15000)
    
    loader.load(
      modelUrl,
      (gltf) => {
        clearTimeout(timeout)
        try {
          const model = gltf.scene.clone()
          
          // 计算边界框以居中模型
          const box = new THREE.Box3().setFromObject(model)
          const center = box.getCenter(new THREE.Vector3())
          const size = box.getSize(new THREE.Vector3())
          const maxDim = Math.max(size.x, size.y, size.z)
          
          if (maxDim === 0) {
            console.warn('模型尺寸为0')
            resolve(null)
            return
          }
          
          // 居中并缩放模型
          model.position.sub(center)
          const targetHeight = 5
          const scale = targetHeight / maxDim
          model.scale.set(scale, scale, scale)
          
          // 向上移动一个头的高度（人体高度约7-8个头高）
          const headHeight = targetHeight / 7.5 // 约一个头的高度
          model.position.y += headHeight
          
          // 确保材质和几何体正确渲染
          model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              if (child.material) {
                const materials = Array.isArray(child.material) ? child.material : [child.material]
                materials.forEach(mat => {
                  if (mat instanceof THREE.MeshStandardMaterial || 
                      mat instanceof THREE.MeshPhongMaterial ||
                      mat instanceof THREE.MeshLambertMaterial) {
                    mat.needsUpdate = true
                  }
                })
              }
              child.geometry.computeVertexNormals()
              child.castShadow = true
              child.receiveShadow = true
            }
          })
          
          resolve(model)
        } catch (error) {
          console.error('处理模型时出错:', error)
          resolve(null)
        }
      },
      undefined,
      (error) => {
        clearTimeout(timeout)
        console.warn('加载模型失败:', error)
        resolve(null)
      }
    )
  })
}

// 初始化3D人体模型 - 直接渲染GLB模型，保持原始材质
const initHumanBody = async () => {
  if (!humanBodyRef.value) return

  // 创建场景
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a1628)

  // 创建相机（根据图片样式调整初始位置）
  const width = humanBodyRef.value.clientWidth
  const height = humanBodyRef.value.clientHeight
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
  camera.position.set(0, 0, 8) // 根据图片样式调整初始距离

  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  humanBodyRef.value.appendChild(renderer.domElement)

  // 创建人体模型组（根据图片样式设置初始大小）
  humanBody = new THREE.Group()
  humanBody.scale.set(0.8, 0.8, 0.8) // 根据图片样式调整初始缩放

  // 加载真实3D模型
  const loadedModel = await loadRealHumanModel()
  
  if (!loadedModel) {
    console.error('3D模型加载失败')
    return
  }

  // 直接使用加载的模型，保持原始材质和颜色
  humanBody.add(loadedModel)
  
  // 创建可点击的标记点
  createClickableMarkers()
  
  // 添加环境光（柔和的环境光，保持模型原始颜色）
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  // 添加主光源（模拟自然光）
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(5, 10, 5)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 2048
  directionalLight.shadow.mapSize.height = 2048
  scene.add(directionalLight)

  // 添加补光（从另一侧）
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.3)
  fillLight.position.set(-5, 5, -5)
  scene.add(fillLight)

  // 添加点光源增强细节
  const pointLight = new THREE.PointLight(0xffffff, 0.5, 100)
  pointLight.position.set(0, 5, 10)
  scene.add(pointLight)

  scene.add(humanBody)

  // 初始化射线检测器
  raycaster = new THREE.Raycaster()
  
  // 添加点击事件监听（确保可以接收点击事件）
  renderer.domElement.style.pointerEvents = 'auto'
  renderer.domElement.style.cursor = 'pointer'
  renderer.domElement.addEventListener('click', onModelClick, { passive: false })

  // 创建轨道控制器（实现鼠标拖动旋转）
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true // 启用阻尼，使旋转更平滑
  controls.dampingFactor = 0.05 // 阻尼系数
  controls.enableZoom = true // 允许缩放
  controls.enablePan = false // 禁用平移（只允许旋转和缩放）
  controls.minDistance = 5 // 最小缩放距离（根据图片样式调整）
  controls.maxDistance = 20 // 最大缩放距离（根据图片样式调整）
  controls.target.set(0, 0, 0) // 设置旋转中心点
  controls.update()

  // 动画循环
  const animate = () => {
    animationId = requestAnimationFrame(animate)

    // 更新控制器（必须每帧调用）
    if (controls) {
      controls.update()
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }
  animate()

  // 窗口大小调整（3D模型专用）
  const handle3DResize = () => {
    if (!humanBodyRef.value || !camera || !renderer) return
    const width = humanBodyRef.value.clientWidth
    const height = humanBodyRef.value.clientHeight
    if (width > 0 && height > 0) {
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      // 确保canvas可以接收点击事件
      renderer.domElement.style.pointerEvents = 'auto'
      renderer.domElement.style.cursor = 'pointer'
      // 更新控制器
      if (controls) {
        controls.update()
      }
    }
  }
  window.addEventListener('resize', handle3DResize)
  
  // 将3D resize函数暴露给外部调用
  ;(window as any).__handle3DResize = handle3DResize
}

// 初始化床位使用情况图表
const initBedChart = () => {
  if (!bedChartRef.value) return

  bedChart = echarts.init(bedChartRef.value)
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c}张 ({d}%)',
      backgroundColor: 'rgba(10, 22, 40, 0.9)',
      borderColor: '#4fc3f7',
      textStyle: { color: '#ffffff' }
    },
    legend: {
      right: '5%',
      top: '50%',
      orient: 'vertical',
      itemGap: 18,
      itemWidth: 12,
      itemHeight: 12,
      icon: 'circle',
      textStyle: {
        color: '#ffffff',
        fontSize: Math.max(11, baseFontSize.value * 0.75),
        padding: [0, 0, 0, 8]
      },
      formatter: function(name: string) {
        const dataMap: Record<string, string> = {
          '已使用': '202张',
          '空闲': '97张',
          '维修中': '13张'
        }
        return name + ' ' + (dataMap[name] || '')
      }
    },
    series: [
      {
        name: '床位使用情况',
        type: 'pie',
        radius: ['38%', '68%'],
        center: ['32%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 5,
          borderColor: '#0a1628',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: Math.max(11, baseFontSize.value * 0.8),
            fontWeight: 'bold'
          }
        },
        data: [
          { value: 202, name: '已使用', itemStyle: { color: '#4fc3f7' } },
          { value: 97, name: '空闲', itemStyle: { color: '#e91e63' } },
          { value: 13, name: '维修中', itemStyle: { color: '#ffeb3b' } }
        ]
      },
      {
        name: '总数',
        type: 'pie',
        radius: ['0%', '33%'],
        center: ['32%', '50%'],
        label: {
          show: true,
          position: 'center',
          formatter: '312\n床位使用情况',
          fontSize: Math.max(12, baseFontSize.value * 0.9),
          fontWeight: 'bold',
          color: '#ffffff',
          lineHeight: 18
        },
        data: [{ value: 312, itemStyle: { color: 'transparent' } }]
      }
    ]
  }
  bedChart.setOption(option)
}

// 初始化药品库存预警图表
const initDrugChart = () => {
  if (!drugChartRef.value) return

  drugChart = echarts.init(drugChartRef.value)
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: '{b}: {c}%',
      backgroundColor: 'rgba(10, 22, 40, 0.9)',
      borderColor: '#4fc3f7',
      textStyle: { color: '#ffffff' }
    },
    grid: {
      left: '15%',
      right: '10%',
      top: '10%',
      bottom: '10%'
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(9, baseFontSize.value * 0.65)
      },
      splitLine: {
        lineStyle: {
          color: '#1a3a5c',
          type: 'dashed'
        }
      }
    },
    yAxis: {
      type: 'category',
      data: ['头孢', '布洛芬', '胰岛素', '青霉素', '阿司匹林'],
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(9, baseFontSize.value * 0.65)
      },
      axisLine: {
        lineStyle: {
          color: '#1a3a5c'
        }
      }
    },
    series: [
      {
        type: 'bar',
        data: [
          { value: 15, itemStyle: { color: '#4caf50' } },
          { value: 85, itemStyle: { color: '#ff9800' } },
          { value: 70, itemStyle: { color: '#2196f3' } },
          { value: 60, itemStyle: { color: '#4caf50' } },
          { value: 25, itemStyle: { color: '#9c27b0' } }
        ],
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%',
          color: '#ffffff',
          fontSize: Math.max(8, baseFontSize.value * 0.6)
        },
        barWidth: '50%'
      }
    ]
  }
  drugChart.setOption(option)
}

// 初始化患者流量趋势图表
const initFlowChart = () => {
  if (!flowChartRef.value) return

  flowChart = echarts.init(flowChartRef.value)
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      formatter: '{b}: {c}人',
      backgroundColor: 'rgba(10, 22, 40, 0.9)',
      borderColor: '#4fc3f7',
      textStyle: { color: '#4fc3f7' }
    },
    legend: {
      data: ['入院', '出院'],
      top: '5%',
      textStyle: {
        color: '#ffffff',
        fontSize: Math.max(10, baseFontSize.value * 0.7)
      }
    },
    grid: {
      left: '12%',
      right: '8%',
      top: '22%',
      bottom: '18%'
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: hours,
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(9, baseFontSize.value * 0.65)
      },
      axisLine: {
        lineStyle: {
          color: '#1a3a5c'
        }
      }
    },
    yAxis: {
      type: 'value',
      max: 25,
      interval: 5,
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(9, baseFontSize.value * 0.65)
      },
      splitLine: {
        lineStyle: {
          color: '#1a3a5c',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '入院',
        type: 'line',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(100, 200, 255, 0.4)' },
              { offset: 1, color: 'rgba(100, 200, 255, 0.05)' }
            ]
          }
        },
        lineStyle: {
          color: '#64c8ff',
          width: 2
        },
        itemStyle: {
          color: '#64c8ff'
        },
        data: [15, 18, 20, 20, 18, 12, 8, 5, 6, 8, 10, 12, 14, 16, 20, 20, 18, 16, 14, 12, 10, 8, 6, 5]
      },
      {
        name: '出院',
        type: 'line',
        smooth: true,
        lineStyle: {
          color: '#2196f3',
          width: 2
        },
        itemStyle: {
          color: '#2196f3'
        },
        data: [20, 18, 15, 12, 10, 8, 6, 7, 9, 11, 13, 15, 15, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2]
      }
    ]
  }
  flowChart.setOption(option)
}

// 初始化科室患者分布图表
const initDepartmentChart = () => {
  if (!departmentChartRef.value) return

  departmentChart = echarts.init(departmentChartRef.value)
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: '{b}: {c}人',
      backgroundColor: 'rgba(10, 22, 40, 0.9)',
      borderColor: '#4fc3f7',
      textStyle: { color: '#ffffff' }
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '10%',
      bottom: '15%'
    },
    xAxis: {
      type: 'category',
      data: ['内科', '外科', '儿科', '妇产科', '骨科', '心内科', '神经科'],
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(9, baseFontSize.value * 0.65),
        rotate: 0
      },
      axisLine: {
        lineStyle: {
          color: '#1a3a5c'
        }
      }
    },
    yAxis: {
      type: 'value',
      max: 150,
      name: '患者数量(人)',
      nameTextStyle: {
        color: '#ffffff',
        fontSize: Math.max(8, baseFontSize.value * 0.6)
      },
      axisLabel: {
        color: '#ffffff',
        fontSize: Math.max(8, baseFontSize.value * 0.6)
      },
      splitLine: {
        lineStyle: {
          color: '#1a3a5c',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        type: 'bar',
        data: [78, 105, 141, 116, 54, 123, 87],
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#4fc3f7' },
              { offset: 1, color: '#00e5ff' }
            ]
          },
          borderRadius: [4, 4, 0, 0]
        },
        label: {
          show: true,
          position: 'top',
          formatter: '{c}人',
          color: '#ffffff',
          fontSize: Math.max(8, baseFontSize.value * 0.6),
          fontWeight: 'bold'
        },
        barWidth: '55%',
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(79, 195, 247, 0.5)'
          }
        }
      }
    ]
  }
  departmentChart.setOption(option)
}

// 处理窗口大小调整
const handleResize = () => {
  // 使用 nextTick 确保 DOM 更新完成
  setTimeout(() => {
    try {
  bedChart?.resize()
  drugChart?.resize()
  flowChart?.resize()
  departmentChart?.resize()
  
  // 重新设置图表字体大小
  if (bedChart) {
    const bedOption = bedChart.getOption() as any
        if (bedOption && bedOption.legend && bedOption.legend.textStyle) {
    bedOption.legend.textStyle.fontSize = Math.max(9, baseFontSize.value * 0.65)
    bedChart.setOption(bedOption)
  }
      }
    } catch (error) {
      console.error('调整图表尺寸时出错:', error)
    }
  }, 50)
}

onMounted(() => {
  updateDateTime()
  setInterval(updateDateTime, 1000)

  // 初始化图表 - 延迟确保DOM已渲染
  setTimeout(async () => {
    initBedChart()
    initDrugChart()
    initFlowChart()
    initDepartmentChart()
    await initHumanBody()
  }, 300)

  window.addEventListener('resize', handleResize)
  
  // 监听全屏状态变化
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
  document.addEventListener('msfullscreenchange', handleFullscreenChange)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  
  // 移除全屏监听
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
  document.removeEventListener('msfullscreenchange', handleFullscreenChange)
  
  // 清理全屏类
  document.body.classList.remove('fullscreen-mode')
  
  // 清理window上的3D resize函数引用
  if ((window as any).__handle3DResize) {
    delete (window as any).__handle3DResize
  }
  
  // 清理控制器
  if (controls) {
    controls.dispose()
    controls = null
  }
  
  // 移除点击事件监听
  if (renderer) {
    renderer.domElement.removeEventListener('click', onModelClick)
  }
  
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  
  bedChart?.dispose()
  drugChart?.dispose()
  flowChart?.dispose()
  departmentChart?.dispose()
  
  if (renderer) {
    renderer.dispose()
  }
})
</script>

<style scoped>
.dashboard-container {
  width: 100%;
  height: 100vh;
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%);
  color: #4fc3f7;
  overflow: hidden;
  position: relative;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  display: flex;
  flex-direction: column;
}

/* 背景网格 */
.grid-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(79, 195, 247, 0.15) 1px, transparent 1px),
    linear-gradient(90deg, rgba(79, 195, 247, 0.15) 1px, transparent 1px);
  background-size: 2vw 2vh;
  pointer-events: none;
  z-index: 0;
  opacity: 0.6;
}

/* 顶部标题栏 */
.header {
  height: clamp(50px, 6vh, 70px);
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 clamp(16px, 2vw, 24px);
  border-bottom: 1px solid rgba(79, 195, 247, 0.2);
  background: rgba(10, 22, 40, 0.8);
  backdrop-filter: blur(10px);
  position: relative;
  z-index: 1;
  flex-shrink: 0;
}

.title-section {
  text-align: center;
}

.main-title {
  font-size: clamp(18px, 2vw, 36px);
  font-weight: bold;
  margin: 0;
  background: linear-gradient(90deg, #4fc3f7, #00e5ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 20px rgba(79, 195, 247, 0.5);
  line-height: 1.2;
}

.datetime {
  font-size: clamp(10px, 1vw, 16px);
  color: #ffffff;
  margin-top: clamp(2px, 0.3vh, 4px);
  opacity: 0.9;
}

/* 全屏按钮 */
.fullscreen-btn {
  background: rgba(79, 195, 247, 0.2);
  border: 1px solid rgba(79, 195, 247, 0.4);
  border-radius: clamp(6px, 0.6vw, 8px);
  color: #ffffff;
  font-size: clamp(18px, 1.8vw, 24px);
  width: clamp(36px, 3.5vw, 44px);
  height: clamp(36px, 3.5vw, 44px);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 0;
  outline: none;
  box-shadow: 0 0 10px rgba(79, 195, 247, 0.2);
}

.fullscreen-btn:hover {
  background: rgba(79, 195, 247, 0.35);
  border-color: rgba(79, 195, 247, 0.6);
  box-shadow: 0 0 15px rgba(79, 195, 247, 0.4);
  transform: scale(1.05);
}

.fullscreen-btn:active {
  transform: scale(0.95);
}

/* 主要内容区域 */
.content-wrapper {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 25% 1fr 25%;
  gap: clamp(8px, 1vw, 16px);
  padding: clamp(8px, 1vh, 12px) clamp(8px, 1vw, 16px);
  position: relative;
  z-index: 1;
  overflow: hidden;
}

/* 中央区域 - 包含人体模型和柱状图 */
.center-section {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1vh, 12px);
  min-width: 0;
  overflow: hidden;
}

/* 左侧面板 */
.left-panel {
  display: flex;
  flex-direction: column;
  gap: clamp(6px, 0.8vh, 12px);
  min-width: 0;
  overflow: hidden;
}

/* 右侧面板 */
.right-panel {
  display: flex;
  flex-direction: column;
  gap: clamp(6px, 0.8vh, 12px);
  min-width: 0;
  overflow: hidden;
}

/* 中央面板 - 人体模型区域 70% */
.center-panel {
  flex: 0 0 70%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.human-body-container {
  width: 100%;
  height: 100%;
  position: relative;
}

.human-body-overlay {
  pointer-events: none;
}

/* 肌肉信息面板 */
.muscle-info-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 350px;
  max-height: 80vh;
  background: linear-gradient(135deg, rgba(10, 22, 40, 0.95) 0%, rgba(26, 35, 50, 0.95) 100%);
  border: 2px solid rgba(79, 195, 247, 0.6);
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(79, 195, 247, 0.3);
  backdrop-filter: blur(10px);
  z-index: 1000;
  overflow-y: auto;
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.muscle-info-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid rgba(79, 195, 247, 0.3);
}

.muscle-info-header h3 {
  color: #4fc3f7;
  font-size: 20px;
  font-weight: bold;
  margin: 0;
  text-shadow: 0 0 10px rgba(79, 195, 247, 0.5);
}

.close-btn {
  background: rgba(244, 67, 54, 0.3);
  border: 1px solid #f44336;
  color: #f44336;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.close-btn:hover {
  background: rgba(244, 67, 54, 0.5);
  transform: scale(1.1);
  box-shadow: 0 0 10px rgba(244, 67, 54, 0.5);
}

.muscle-info-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.muscle-info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px;
  background: rgba(79, 195, 247, 0.08);
  border-radius: 8px;
  border-left: 3px solid rgba(79, 195, 247, 0.5);
  transition: all 0.3s ease;
}

.muscle-info-item:hover {
  background: rgba(79, 195, 247, 0.15);
  border-left-color: #4fc3f7;
}

.muscle-info-item .label {
  color: #4fc3f7;
  font-weight: bold;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.muscle-info-item .value {
  color: #ffffff;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
}

/* 自定义滚动条 */
.muscle-info-panel::-webkit-scrollbar {
  width: 6px;
}

.muscle-info-panel::-webkit-scrollbar-track {
  background: rgba(26, 58, 92, 0.3);
  border-radius: 3px;
}

.muscle-info-panel::-webkit-scrollbar-thumb {
  background: rgba(79, 195, 247, 0.5);
  border-radius: 3px;
}

.muscle-info-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(79, 195, 247, 0.7);
}

.human-body-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at center, transparent 0%, rgba(10, 22, 40, 0.3) 100%);
  pointer-events: none;
  z-index: 1;
}

/* 面板卡片 */
.panel-card {
  background: rgba(26, 58, 92, 0.5);
  border: 1px solid rgba(79, 195, 247, 0.3);
  border-radius: clamp(6px, 0.6vw, 12px);
  padding: clamp(8px, 1vh, 12px) clamp(8px, 0.8vw, 12px);
  backdrop-filter: blur(10px);
  box-shadow: 
    0 0 20px rgba(79, 195, 247, 0.15),
    inset 0 0 20px rgba(79, 195, 247, 0.05);
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  transition: all 0.3s ease;
}

.panel-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, rgba(79, 195, 247, 0.3), rgba(0, 229, 255, 0.2));
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.card-title {
  font-size: clamp(11px, 1vw, 16px);
  font-weight: bold;
  color: #ffffff;
  margin-bottom: clamp(4px, 0.5vh, 8px);
  text-align: left;
  padding-bottom: clamp(4px, 0.5vh, 6px);
  border-bottom: 1px solid rgba(79, 195, 247, 0.3);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: clamp(4px, 0.5vw, 8px);
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
  letter-spacing: 0.5px;
}

.card-icon {
  font-size: clamp(14px, 1.2vw, 18px);
  display: inline-block;
}

/* 今日关键指标卡片 - 缩小整体尺寸 */
.key-indicators-card {
  flex: 0 0 auto;
  max-height: 35%;
  min-height: 0;
}

/* 今日关键指标 */
.key-indicators {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(4px, 0.5vh, 8px);
  flex: 1;
  min-height: 0;
  padding: clamp(2px, 0.3vh, 4px);
}

.indicator-item {
  background: rgba(79, 195, 247, 0.15);
  border: 1px solid rgba(79, 195, 247, 0.4);
  border-radius: clamp(5px, 0.5vw, 8px);
  padding: clamp(6px, 0.7vh, 10px) clamp(8px, 0.7vw, 12px);
  transition: all 0.3s ease;
  display: flex;
  flex-direction: row;
  align-items: center;
  min-height: 0;
  box-shadow: 0 0 8px rgba(79, 195, 247, 0.1);
  scale: 0.9;
  transform-origin: center;
}

.indicator-item:hover {
  background: rgba(79, 195, 247, 0.22);
  box-shadow: 0 0 12px rgba(79, 195, 247, 0.3);
  transform: translateY(-2px) scale(0.92);
}

.indicator-icon-simple {
  width: clamp(24px, 2.2vw, 32px);
  height: clamp(24px, 2.2vw, 32px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: clamp(14px, 1.4vw, 18px);
  margin-right: clamp(6px, 0.6vw, 10px);
  color: #ffffff;
  filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.4));
  flex-shrink: 0;
}

.indicator-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  flex: 1;
  min-width: 0;
}

.indicator-label {
  font-size: clamp(9px, 0.75vw, 12px);
  color: #ffffff;
  opacity: 0.9;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}

.indicator-value {
  font-size: clamp(14px, 1.4vw, 20px);
  font-weight: bold;
  color: #ffffff;
  text-shadow: 0 0 8px rgba(0, 229, 255, 0.6);
  line-height: 1.2;
  white-space: nowrap;
}

/* 图表容器 */
.chart-container {
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1;
  position: relative;
}

/* 床位使用情况特殊布局 */
.bed-usage-card {
  position: relative;
}

.bed-chart-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1;
  position: relative;
}

/* 设备状态表格 */
.equipment-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  font-size: clamp(9px, 0.75vw, 13px);
  overflow: hidden;
}

.table-header,
.table-row {
  display: grid;
  grid-template-columns: 1.8fr 1fr 0.8fr;
  gap: clamp(4px, 0.5vw, 8px);
  padding: clamp(6px, 0.8vh, 10px) clamp(4px, 0.5vw, 8px);
  flex-shrink: 0;
  align-items: center;
}

.table-header {
  background: rgba(79, 195, 247, 0.15);
  border-bottom: 2px solid rgba(79, 195, 247, 0.4);
  font-weight: bold;
  color: #ffffff;
  text-shadow: 0 0 5px rgba(255, 255, 255, 0.3);
  font-size: clamp(10px, 0.85vw, 14px);
}

.table-row {
  border-bottom: 1px solid rgba(79, 195, 247, 0.15);
  color: #ffffff;
  transition: background 0.3s ease;
  font-size: clamp(9px, 0.8vw, 13px);
}

.table-row:hover {
  background: rgba(79, 195, 247, 0.1);
}

.table-cell {
  display: flex;
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  justify-content: flex-start;
}

.table-cell:last-child {
  justify-content: flex-end;
}

.status-badge {
  padding: clamp(2px, 0.2vh, 4px) clamp(6px, 0.6vw, 10px);
  border-radius: clamp(4px, 0.4vw, 6px);
  font-size: clamp(9px, 0.75vw, 12px);
  white-space: nowrap;
  font-weight: 500;
  display: inline-block;
}

.status-badge.normal {
  background: rgba(76, 175, 80, 0.4);
  color: #4caf50;
  border: 1px solid #4caf50;
  box-shadow: 0 0 5px rgba(76, 175, 80, 0.3);
}

.status-badge.in-use {
  background: rgba(255, 152, 0, 0.4);
  color: #ff9800;
  border: 1px solid #ff9800;
  box-shadow: 0 0 5px rgba(255, 152, 0, 0.3);
}

.status-badge.maintenance {
  background: rgba(244, 67, 54, 0.4);
  color: #f44336;
  border: 1px solid #f44336;
  box-shadow: 0 0 5px rgba(244, 67, 54, 0.3);
}

/* 通知列表 */
.notifications-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: clamp(4px, 0.5vh, 8px);
  padding-right: clamp(4px, 0.5vw, 8px);
}

/* 自定义滚动条样式 */
.notifications-list::-webkit-scrollbar {
  width: clamp(4px, 0.4vw, 6px);
}

.notifications-list::-webkit-scrollbar-track {
  background: rgba(26, 58, 92, 0.3);
  border-radius: clamp(2px, 0.2vw, 4px);
}

.notifications-list::-webkit-scrollbar-thumb {
  background: rgba(79, 195, 247, 0.5);
  border-radius: clamp(2px, 0.2vw, 4px);
  transition: background 0.3s ease;
}

.notifications-list::-webkit-scrollbar-thumb:hover {
  background: rgba(79, 195, 247, 0.7);
}

.notification-item {
  background: rgba(79, 195, 247, 0.12);
  border-left: 3px solid;
  border-radius: clamp(4px, 0.4vw, 8px);
  padding: clamp(6px, 0.7vh, 10px) clamp(6px, 0.7vw, 10px);
  font-size: clamp(9px, 0.75vw, 13px);
  transition: all 0.3s ease;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  box-shadow: 0 0 8px rgba(79, 195, 247, 0.1);
  min-height: fit-content;
}

.notification-item:hover {
  background: rgba(79, 195, 247, 0.2);
  transform: translateX(5px);
}

.notification-item.urgent {
  border-left-color: #f44336;
}

.notification-item.reminder {
  border-left-color: #ff9800;
}

.notification-item.normal {
  border-left-color: #4caf50;
}

.notification-time {
  color: #ffffff;
  font-weight: bold;
  margin-bottom: clamp(1px, 0.2vh, 2px);
  font-size: clamp(10px, 0.8vw, 14px);
  line-height: 1.2;
}

.notification-content {
  color: #ffffff;
  margin-bottom: clamp(2px, 0.3vh, 4px);
  line-height: 1.5;
  word-break: break-word;
  word-wrap: break-word;
  font-size: clamp(9px, 0.75vw, 13px);
  overflow: visible;
  white-space: normal;
  display: block;
  flex: 1;
}

.notification-label {
  display: inline-block;
  padding: clamp(1px, 0.15vh, 3px) clamp(3px, 0.4vw, 6px);
  border-radius: clamp(3px, 0.25vw, 5px);
  font-size: clamp(8px, 0.65vw, 11px);
  font-weight: bold;
  margin-top: clamp(2px, 0.2vh, 3px);
  align-self: flex-start;
}

.notification-item.urgent .notification-label {
  background: rgba(244, 67, 54, 0.3);
  color: #f44336;
}

.notification-item.reminder .notification-label {
  background: rgba(255, 152, 0, 0.3);
  color: #ff9800;
}

.notification-item.normal .notification-label {
  background: rgba(76, 175, 80, 0.3);
  color: #4caf50;
}

/* 底部面板 - 柱状图区域 30% */
.bottom-panel {
  flex: 0 0 30%;
  min-height: 0;
  max-height: 30%;
  position: relative;
  z-index: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.bottom-panel .panel-card {
  height: 100%;
  min-height: 0;
  padding: clamp(8px, 1vh, 12px) clamp(8px, 0.8vw, 12px);
  display: flex;
  flex-direction: column;
}

/* 移除滚动条样式，因为不再需要滚动 */

/* 全屏模式样式 - 完全隐藏侧边栏，可视化数据占满整个屏幕 */
:global(body.fullscreen-mode),
:global(body.fullscreen-mode) html {
  overflow: hidden !important;
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%) !important;
  background-color: #0a1628 !important;
}

:global(body.fullscreen-mode) #app {
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%) !important;
  background-color: #0a1628 !important;
  min-height: 100vh !important;
}

:global(body.fullscreen-mode) html {
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%) !important;
  background-color: #0a1628 !important;
}

:global(body.fullscreen-mode) .app-shell {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  grid-template-columns: 0 1fr !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  z-index: 99999 !important;
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%) !important;
}

:global(body.fullscreen-mode) .sidebar {
  display: none !important;
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
  overflow: hidden !important;
  visibility: hidden !important;
  opacity: 0 !important;
  position: absolute !important;
  left: -9999px !important;
  z-index: -1 !important;
  pointer-events: none !important;
  border: none !important;
  padding: 0 !important;
  margin: 0 !important;
}

:global(body.fullscreen-mode) .main {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  z-index: 1 !important;
  background: transparent !important;
}

/* 全屏模式下的 dashboard-container 占据全屏 */
:global(body.fullscreen-mode) .dashboard-container {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  background: linear-gradient(135deg, #0a1628 0%, #1a2332 100%) !important;
  display: flex !important;
  flex-direction: column !important;
  visibility: visible !important;
  opacity: 1 !important;
  z-index: 1 !important;
}

/* 确保全屏模式下内容区域可见并占满全屏，保持正确的grid布局 */
:global(body.fullscreen-mode) .content-wrapper {
  visibility: visible !important;
  opacity: 1 !important;
  display: grid !important;
  grid-template-columns: 25% 1fr 25% !important;
  width: 100% !important;
  height: 100% !important;
  flex: 1 !important;
  min-height: 0 !important;
  overflow: hidden !important;
  padding: clamp(8px, 1vh, 12px) clamp(8px, 1vw, 16px) !important;
  gap: clamp(8px, 1vw, 16px) !important;
}

:global(body.fullscreen-mode) .header {
  visibility: visible !important;
  opacity: 1 !important;
  display: flex !important;
  width: 100% !important;
  flex-shrink: 0 !important;
}

:global(body.fullscreen-mode) .left-panel,
:global(body.fullscreen-mode) .right-panel,
:global(body.fullscreen-mode) .center-section {
  visibility: visible !important;
  opacity: 1 !important;
  display: flex !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* 确保全屏模式下所有面板正常显示 */
:global(body.fullscreen-mode) .panel-card,
:global(body.fullscreen-mode) .stat-card {
  visibility: visible !important;
  opacity: 1 !important;
  display: flex !important;
  flex-direction: column !important;
}

:global(body.fullscreen-mode) .chart-container {
  visibility: visible !important;
  opacity: 1 !important;
  display: block !important;
  width: 100% !important;
  height: 100% !important;
}

:global(body.fullscreen-mode) .notifications-list {
  visibility: visible !important;
  opacity: 1 !important;
  display: flex !important;
  flex-direction: column !important;
}

/* 确保全屏模式下背景网格可见 */
:global(body.fullscreen-mode) .grid-background {
  visibility: visible !important;
  opacity: 0.6 !important;
  z-index: 0 !important;
  width: 100% !important;
  height: 100% !important;
}

/* 确保全屏模式下3D模型容器可以接收点击事件 */
:global(body.fullscreen-mode) .human-body-container {
  pointer-events: auto !important;
  z-index: 10 !important;
  position: relative !important;
}

/* 确保全屏模式下canvas元素可以接收点击事件 */
:global(body.fullscreen-mode) .human-body-container canvas {
  pointer-events: auto !important;
  z-index: 10 !important;
  position: relative !important;
}

/* 确保全屏模式下overlay不阻止点击 */
:global(body.fullscreen-mode) .human-body-overlay {
  pointer-events: none !important;
  z-index: 1 !important;
}

/* 超小屏幕适配 */
@media (max-width: 1024px) {
  .content-wrapper {
    grid-template-columns: clamp(180px, 16%, 240px) 1fr clamp(180px, 16%, 240px);
    gap: clamp(6px, 0.8vw, 12px);
    padding: clamp(6px, 0.8vh, 10px) clamp(6px, 0.8vw, 12px);
  }
  
  .header {
    height: clamp(45px, 5vh, 60px);
  }
  
  .bottom-panel {
    height: clamp(50px, 5vh, 70px);
  }
}

/* 极小屏幕适配 */
@media (max-width: 768px) {
  .content-wrapper {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr auto;
    gap: clamp(4px, 0.6vh, 8px);
  }
  
  .left-panel,
  .right-panel {
    flex-direction: row;
    overflow-x: hidden;
  }
  
  .panel-card {
    min-width: clamp(180px, 35vw, 260px);
  }
}
</style>
