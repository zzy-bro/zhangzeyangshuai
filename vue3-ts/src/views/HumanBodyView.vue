<!-- components/charts/MedicalHumanBody.vue -->
<template>
  <div class="human-body-view">
    <BabylonHumanBody :disease-data="diseaseData" :show-labels="true" :auto-rotate="false" />
  </div>
</template>

<script setup lang="ts">
import BabylonHumanBody from './BabylonHumanBody.vue'

// 默认病症数据
const diseaseData = [
  {
    name: '颈部疼痛',
    value: 25,
    color: '#ff6b6b',
    description: '颈部肌肉紧张，可能由长时间低头引起',
    bodyParts: ['头部', '颈部']
  },
  {
    name: '胸痛',
    value: 15,
    color: '#4ecdc4',
    description: '胸部不适，建议进一步检查',
    bodyParts: ['胸部']
  },
  {
    name: '肌肉拉伤',
    value: 30,
    color: '#ffe66d',
    description: '手臂肌肉拉伤，需要休息和理疗',
    bodyParts: ['左臂', '右臂']
  },
  {
    name: '肌膜炎',
    value: 20,
    color: '#95e1d3',
    description: '腿部肌膜炎，建议适当运动',
    bodyParts: ['左腿', '右腿']
  },
  {
    name: '腹部不适',
    value: 10,
    color: '#f38181',
    description: '腹部轻微不适，注意饮食',
    bodyParts: ['腹部']
  }
]
</script>

<style scoped>
.human-body-view {
  width: 100%;
  height: 100%;
  padding: 20px;
}
</style>

