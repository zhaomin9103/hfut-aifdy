<template>
  <div class="card-footer">
    <div class="footer-info">
      共 {{ total }} 条 · 每页 {{ pageSize }} 条
    </div>
    <el-pagination
      v-model:current-page="internalCurrentPage"
      v-model:page-size="internalPageSize"
      :total="total"
      :page-sizes="pageSizes"
      :layout="layout"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  total: {
    type: Number,
    default: 0
  },
  pageSize: {
    type: Number,
    default: 10
  },
  currentPage: {
    type: Number,
    default: 1
  },
  pageSizes: {
    type: Array,
    default: () => [10, 20, 50]
  },
  layout: {
    type: String,
    default: 'prev, pager, next, sizes, jumper'
  }
})

const emit = defineEmits(['update:pageSize', 'update:currentPage', 'size-change', 'current-change'])

// 内部响应式代理,支持 v-model
const internalCurrentPage = computed({
  get: () => props.currentPage,
  set: (val) => emit('update:currentPage', val)
})

const internalPageSize = computed({
  get: () => props.pageSize,
  set: (val) => emit('update:pageSize', val)
})

// 事件转发(兼容原有页面逻辑)
function handleSizeChange(val) {
  emit('size-change', val)
}

function handleCurrentChange(val) {
  emit('current-change', val)
}
</script>

<style scoped>
.card-footer {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--line);
}

.footer-info {
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: var(--text-muted);
  letter-spacing: 0.3px;
}
</style>
