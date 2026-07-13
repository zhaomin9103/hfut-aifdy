<template>
  <div class="page-container">
    <!-- 顶部工具栏 -->
    <div class="toolbar-section">
      <el-radio-group v-model="period" size="default" @change="loadData">
        <el-radio-button label="7">近7天</el-radio-button>
        <el-radio-button label="30">近30天</el-radio-button>
        <el-radio-button label="180">近180天</el-radio-button>
        <el-radio-button label="all">累计</el-radio-button>
      </el-radio-group>
      <el-button :icon="Refresh" @click="loadData" :loading="loading">刷新</el-button>
    </div>

    <!-- 数据加载中 -->
    <div v-if="loading && !statsData" v-loading="true" style="height: 400px"></div>

    <!-- 数据展示区 -->
    <div v-else-if="statsData" class="data-sections">

      <!-- 1. 拦截概览 -->
      <div class="section-card overview-section">
        <div class="section-title">拦截概览</div>

        <!-- 概览网格：左侧统计列表 + 右侧饼图 -->
        <div class="overview-grid">
          <!-- 左侧统计列表 -->
          <div class="stats-list">
            <div class="stat-item stat-item-safe">
              <span class="stat-item-label">总请求数</span>
              <span class="stat-item-value">{{ statsData.overview.totalRequests.toLocaleString() }}</span>
            </div>

            <div class="stat-item stat-item-unsafe">
              <span class="stat-item-label">拦截数</span>
              <span class="stat-item-value danger">{{ statsData.overview.blockedCount.toLocaleString() }}</span>
            </div>

            <div class="stat-item stat-item-controversial">
              <span class="stat-item-label">拦截率</span>
              <span class="stat-item-value warning">{{ statsData.overview.blockRate }}</span>
            </div>
          </div>

          <!-- 右侧安全等级分布饼图 -->
          <div class="chart-card">
            <div class="chart-title">安全等级分布</div>
            <v-chart :option="levelPieOption" :autoresize="true" style="flex: 1; min-height: 0" />
          </div>
        </div>
      </div>

      <!-- 2. 违规分类分布 -->
      <div class="section-card">
        <div class="section-title">违规分类分布</div>

        <div class="chart-card">
          <div class="chart-title">分类拦截次数</div>
          <v-chart :option="categoryBarOption" :autoresize="true" style="height: 350px" />
        </div>

        <div class="chart-card" style="margin-top: 20px">
          <div class="chart-title">分类时间趋势</div>
          <v-chart :option="categoryTrendOption" :autoresize="true" style="height: 400px" />
        </div>
      </div>

      <!-- 3. 用户维度 -->
      <div class="section-card">
        <div class="section-title">高频触发用户 TOP 10</div>

        <el-table :data="statsData.topUsers" style="width: 100%">
          <el-table-column label="排名" width="80" align="center">
            <template #default="{ $index }">
              <span v-if="$index === 0" class="rank-medal">🥇</span>
              <span v-else-if="$index === 1" class="rank-medal">🥈</span>
              <span v-else-if="$index === 2" class="rank-medal">🥉</span>
              <span v-else class="rank-number">{{ $index + 1 }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="userId" label="用户ID" width="200">
            <template #default="{ row }">
              <span class="mono">{{ row.userId }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="username" label="用户名" width="120" />
          <el-table-column prop="blockCount" label="拦截次数" width="120" align="center" sortable>
            <template #default="{ row }">
              <el-tag type="danger" size="small">{{ row.blockCount }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="lastBlockTime" label="最后拦截时间" min-width="180">
            <template #default="{ row }">
              <span class="mono">{{ row.lastBlockTime }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 4. Controversial 专项 -->
      <div class="section-card">
        <div class="section-title">Controversial（争议）专项分析</div>

        <div class="pie-charts-grid">
          <div class="chart-card">
            <div class="chart-title">Controversial 分类分布</div>
            <v-chart :option="controversialPieOption" :autoresize="true" style="height: 300px" />
          </div>
          <div class="chart-card">
            <div class="chart-title">Controversial 时间趋势</div>
            <v-chart :option="controversialTrendOption" :autoresize="true" style="height: 300px" />
          </div>
        </div>
      </div>
    </div>

    <!-- 空态 -->
    <el-empty v-else description="暂无数据" />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { getRiskStats } from '../api/riskInterception'

// 状态
const period = ref('7')
const loading = ref(false)
const statsData = ref(null)

// 加载数据
async function loadData() {
  loading.value = true
  try {
    const res = await getRiskStats({ period: period.value })
    statsData.value = res
  } catch (e) {
    console.error('加载风险拦截数据失败:', e)
  } finally {
    loading.value = false
  }
}

// 三级分布饼图配置
const levelPieOption = computed(() => {
  if (!statsData.value) return {}

  const { safeCount, unsafeCount, controversialCount } = statsData.value.overview

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: '10%',
      top: 'center',
      itemGap: 16,
      textStyle: {
        fontSize: 12
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold' }
        },
        data: [
          { value: safeCount, name: '安全', itemStyle: { color: '#52C41A' } },
          { value: unsafeCount, name: '不安全', itemStyle: { color: '#FF4D4F' } },
          { value: controversialCount, name: '争议', itemStyle: { color: '#FAAD14' } }
        ]
      }
    ]
  }
})

// 违规分类柱状图配置
const categoryBarOption = computed(() => {
  if (!statsData.value) return {}

  const categories = statsData.value.categoryDistribution
  const names = categories.map(c => c.name)
  const counts = categories.map(c => c.count)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: { interval: 0, rotate: 30 }
    },
    yAxis: {
      type: 'value',
      name: '拦截次数'
    },
    series: [
      {
        type: 'bar',
        data: counts,
        itemStyle: { color: '#3748FF' },
        barWidth: '60%'
      }
    ]
  }
})

// 违规分类时间趋势折线图配置
const categoryTrendOption = computed(() => {
  if (!statsData.value) return {}

  const trendData = statsData.value.categoryTrend
  const categories = statsData.value.categoryDistribution

  const dates = trendData.map(d => d.date.slice(5))
  const series = categories.map(cat => ({
    name: cat.name,
    type: 'line',
    smooth: true,
    data: trendData.map(d => d[cat.category] || 0)
  }))

  return {
    tooltip: { trigger: 'axis' },
    legend: {
      data: categories.map(c => c.name),
      bottom: '5%',
      type: 'scroll'
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates
    },
    yAxis: {
      type: 'value',
      name: '拦截次数'
    },
    dataZoom: [
      { type: 'inside', start: 0, end: 100 },
      { start: 0, end: 100 }
    ],
    series
  }
})

// Controversial 分类饼图配置
const controversialPieOption = computed(() => {
  if (!statsData.value) return {}

  const distribution = statsData.value.controversialData.distribution

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      bottom: '5%',
      left: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 16, fontWeight: 'bold' }
        },
        data: distribution.map(d => ({
          value: d.count,
          name: d.name
        }))
      }
    ]
  }
})

// Controversial 时间趋势折线图配置
const controversialTrendOption = computed(() => {
  if (!statsData.value) return {}

  const trend = statsData.value.controversialData.trend
  const dates = trend.map(d => d.date.slice(5))
  const counts = trend.map(d => d.count)

  return {
    tooltip: { trigger: 'axis' },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates
    },
    yAxis: {
      type: 'value',
      name: '争议数量'
    },
    series: [
      {
        name: 'Controversial',
        type: 'line',
        smooth: true,
        data: counts,
        itemStyle: { color: '#E0901B' },
        areaStyle: { color: 'rgba(224, 144, 27, 0.1)' }
      }
    ]
  }
})

// 初始化
onMounted(() => {
  loadData()
})
</script>

<style scoped>
.toolbar-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.data-sections {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 模块容器 */
.section-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink-900);
  margin-bottom: 20px;
}

/* 拦截概览区域高度限制 */
.overview-section {
  height: 320px;
  display: flex;
  flex-direction: column;
}

/* 拦截概览网格布局 */
.overview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  flex: 1;
  min-height: 0; /* 允许子元素正确收缩 */
}

/* 左侧统计列表 */
.stats-list {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  padding: 0 24px 24px 24px; /* 左侧24px间距，底部预留24px间距 */
}

/* 统计项：标题在左，数值在右，带背景卡片 */
.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 56px;
  padding: 0 20px;
  border-radius: var(--r-md);
  background: #F6F7FB;
}

.stat-item-label {
  font-size: 16px;
  font-weight: 500;
  color: var(--ink-600);
}

.stat-item-value {
  font-size: 28px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--ink-800);
}

/* 左侧统计卡片列 - 已废弃 */
.stats-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 统计卡片网格 - 已废弃，保留用于其他可能的用途 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 20px;
  text-align: center;
}

.stat-label {
  font-size: 13px;
  color: var(--ink-500);
  margin-bottom: 12px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--ink-900);
  font-family: var(--font-mono);
}

.stat-value.danger {
  color: var(--danger);
}

.stat-value.warning {
  color: var(--warn);
}

/* 单个图表容器 */
.single-chart {
  margin-top: 24px;
}

/* 饼图网格 */
.pie-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-top: 24px;
}

.chart-card {
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  min-height: 0; /* 允许子元素正确收缩 */
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-700);
  margin-bottom: 8px;
  text-align: center;
  flex-shrink: 0;
}

/* TOP 10 表格 */
.rank-medal {
  font-size: 20px;
}

.rank-number {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-600);
}

.mono {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-600);
}

/* 响应式 */
@media (max-width: 768px) {
  .overview-section {
    height: auto;
  }

  .overview-grid {
    grid-template-columns: 1fr;
    height: auto;
  }

  .stats-list {
    padding: 0;
  }

  .stat-item-value {
    font-size: 24px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .stat-value {
    font-size: 24px;
  }

  .pie-charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>



