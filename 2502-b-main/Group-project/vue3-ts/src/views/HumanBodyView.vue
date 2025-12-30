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
    </div>

    <!-- 主要内容区域 -->
    <div class="content-wrapper">
      <!-- 左侧面板 - 三个模块 -->
      <div class="left-panel">
        <!-- 今日关键指标 -->
        <div class="panel-card">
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

// 当前日期时间
const currentDateTime = ref('')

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
let gridHelper: THREE.GridHelper | null = null
let particleSystem: THREE.Points | null = null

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

// 初始化3D人体模型
const initHumanBody = () => {
  if (!humanBodyRef.value) return

  // 创建场景
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a1628)

  // 创建相机
  const width = humanBodyRef.value.clientWidth
  const height = humanBodyRef.value.clientHeight
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
  camera.position.set(0, 0, 10)

  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  humanBodyRef.value.appendChild(renderer.domElement)

  // 添加网格辅助线
  gridHelper = new THREE.GridHelper(10, 20, 0x1a3a5c, 0x0f1a28)
  scene.add(gridHelper)

  // 添加环境光
  const ambientLight = new THREE.AmbientLight(0x4fc3f7, 0.6)
  scene.add(ambientLight)

  // 添加点光源
  const pointLight1 = new THREE.PointLight(0x4fc3f7, 1.2, 100)
  pointLight1.position.set(5, 5, 5)
  scene.add(pointLight1)

  const pointLight2 = new THREE.PointLight(0x00e5ff, 1, 100)
  pointLight2.position.set(-5, -5, 5)
  scene.add(pointLight2)

  // 创建人体模型（线框模型）- 缩小到0.6倍
  humanBody = new THREE.Group()
  humanBody.scale.set(0.6, 0.6, 0.6)

  // 创建材质
  const material = new THREE.MeshBasicMaterial({
    color: 0x4fc3f7,
    wireframe: true,
    transparent: true,
    opacity: 0.9
  })

  // 头部
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), material)
  head.position.y = 2.5
  humanBody.add(head)

  // 身体
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.6), material)
  body.position.y = 0.5
  humanBody.add(body)

  // 左臂
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.5, 16), material)
  leftArm.position.set(-0.7, 0.5, 0)
  leftArm.rotation.z = 0.3
  humanBody.add(leftArm)

  // 右臂
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.5, 16), material)
  rightArm.position.set(0.7, 0.5, 0)
  rightArm.rotation.z = -0.3
  humanBody.add(rightArm)

  // 左腿
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2, 16), material)
  leftLeg.position.set(-0.3, -1.5, 0)
  humanBody.add(leftLeg)

  // 右腿
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2, 16), material)
  rightLeg.position.set(0.3, -1.5, 0)
  humanBody.add(rightLeg)

  // 添加发光效果
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.2
  })
  const glowBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.7), glowMaterial)
  glowBody.position.y = 0.5
  humanBody.add(glowBody)

  scene.add(humanBody)

  // 添加平台 - 缩小平台
  const platformGeometry = new THREE.CylinderGeometry(1.5, 1.5, 0.2, 32)
  const platformMaterial = new THREE.MeshBasicMaterial({
    color: 0x1a3a5c,
    transparent: true,
    opacity: 0.7
  })
  const platform = new THREE.Mesh(platformGeometry, platformMaterial)
  platform.position.y = -2.8
  scene.add(platform)

  // 添加数字粒子效果
  const particles = new THREE.BufferGeometry()
  const particleCount = 150
  const positions = new Float32Array(particleCount * 3)
  const colors = new Float32Array(particleCount * 3)
  
  for (let i = 0; i < particleCount * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 15
    positions[i + 1] = (Math.random() - 0.5) * 15
    positions[i + 2] = (Math.random() - 0.5) * 10
    
    const color = new THREE.Color(0x4fc3f7)
    colors[i] = color.r
    colors[i + 1] = color.g
    colors[i + 2] = color.b
  }
  
  particles.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  particles.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  
  const particleMaterial = new THREE.PointsMaterial({
    size: 0.15,
    transparent: true,
    opacity: 0.6,
    vertexColors: true,
    blending: THREE.AdditiveBlending
  })
  
  particleSystem = new THREE.Points(particles, particleMaterial)
  scene.add(particleSystem)

  // 动画循环
  const animate = () => {
    animationId = requestAnimationFrame(animate)

    if (humanBody) {
      humanBody.rotation.y += 0.003
    }

    if (particleSystem) {
      particleSystem.rotation.y += 0.001
      particleSystem.rotation.x += 0.0005
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }
  animate()

  // 窗口大小调整
  const handleResize = () => {
    if (!humanBodyRef.value || !camera || !renderer) return
    const width = humanBodyRef.value.clientWidth
    const height = humanBodyRef.value.clientHeight
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
  }
  window.addEventListener('resize', handleResize)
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
  bedChart?.resize()
  drugChart?.resize()
  flowChart?.resize()
  departmentChart?.resize()
  
  // 重新设置图表字体大小
  if (bedChart) {
    const bedOption = bedChart.getOption() as any
    bedOption.legend.textStyle.fontSize = Math.max(9, baseFontSize.value * 0.65)
    bedChart.setOption(bedOption)
  }
}

onMounted(() => {
  updateDateTime()
  setInterval(updateDateTime, 1000)

  // 初始化图表 - 延迟确保DOM已渲染
  setTimeout(() => {
    initBedChart()
    initDrugChart()
    initFlowChart()
    initDepartmentChart()
    initHumanBody()
  }, 300)

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  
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
  justify-content: center;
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

/* 今日关键指标 */
.key-indicators {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(6px, 0.8vh, 10px);
  flex: 1;
  min-height: 0;
}

.indicator-item {
  background: rgba(79, 195, 247, 0.15);
  border: 1px solid rgba(79, 195, 247, 0.4);
  border-radius: clamp(6px, 0.6vw, 10px);
  padding: clamp(8px, 1vh, 12px) clamp(10px, 0.8vw, 14px);
  transition: all 0.3s ease;
  display: flex;
  flex-direction: row;
  align-items: center;
  min-height: 0;
  box-shadow: 0 0 10px rgba(79, 195, 247, 0.1);
}

.indicator-item:hover {
  background: rgba(79, 195, 247, 0.22);
  box-shadow: 0 0 15px rgba(79, 195, 247, 0.3);
  transform: translateY(-2px);
}

.indicator-icon-simple {
  width: clamp(32px, 3vw, 40px);
  height: clamp(32px, 3vw, 40px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: clamp(18px, 1.8vw, 22px);
  margin-right: clamp(8px, 0.8vw, 12px);
  color: #ffffff;
  filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.4));
}

.indicator-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  flex: 1;
}

.indicator-label {
  font-size: clamp(10px, 0.85vw, 14px);
  color: #ffffff;
  opacity: 0.9;
  margin-bottom: 2px;
  white-space: nowrap;
}

.indicator-value {
  font-size: clamp(18px, 1.8vw, 26px);
  font-weight: bold;
  color: #ffffff;
  text-shadow: 0 0 10px rgba(0, 229, 255, 0.6);
  line-height: 1.2;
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
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: clamp(4px, 0.5vh, 8px);
  justify-content: space-around;
}

.notification-item {
  background: rgba(79, 195, 247, 0.12);
  border-left: 3px solid;
  border-radius: clamp(4px, 0.4vw, 8px);
  padding: clamp(5px, 0.6vh, 8px) clamp(5px, 0.6vw, 10px);
  font-size: clamp(9px, 0.75vw, 13px);
  transition: all 0.3s ease;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  box-shadow: 0 0 8px rgba(79, 195, 247, 0.1);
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
  margin-bottom: clamp(1px, 0.2vh, 2px);
  line-height: 1.3;
  word-break: break-word;
  font-size: clamp(9px, 0.75vw, 13px);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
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
