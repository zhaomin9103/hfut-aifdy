<template>
  <div class="stat-card">
    <div class="stat-label">{{ label }}</div>
    <div class="stat-value">{{ value }}</div>
    <div v-if="showProgress" class="stat-progress">
      <el-progress
        :percentage="percentage"
        :color="progressColor"
        :show-text="false"
        :stroke-width="6"
      />
    </div>
    <div v-if="trend" class="stat-trend" :class="trendClass">
      <span class="trend-text">{{ trend }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: {
    type: String,
    required: true
  },
  value: {
    type: [String, Number],
    required: true
  },
  showProgress: {
    type: Boolean,
    default: false
  },
  percentage: {
    type: Number,
    default: 0
  },
  progressColor: {
    type: String,
    default: 'var(--primary)'
  },
  trend: {
    type: String,
    default: ''
  },
  trendType: {
    type: String,
    default: 'up', // 'up' | 'down' | 'neutral'
    validator: (val) => ['up', 'down', 'neutral'].includes(val)
  }
})

const trendClass = computed(() => {
  return `trend-${props.trendType}`
})
</script>

<style scoped>
.stat-card {
  padding: 20px;
  background: var(--surface-1);
  border-radius: 8px;
  border: 1px solid var(--line);
}

.stat-label {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--ink-900);
  font-family: 'JetBrains Mono', monospace;
  margin-bottom: 12px;
}

.stat-progress {
  margin-bottom: 8px;
}

.stat-trend {
  font-size: 12px;
  font-weight: 600;
  margin-top: 8px;
}

.trend-up {
  color: #67c23a;
}

.trend-down {
  color: #f56c6c;
}

.trend-neutral {
  color: var(--text-muted);
}

.trend-text::before {
  content: '';
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  margin-right: 4px;
}

.trend-up .trend-text::before {
  border-bottom: 6px solid #67c23a;
}

.trend-down .trend-text::before {
  border-top: 6px solid #f56c6c;
  margin-bottom: 2px;
}
</style>
