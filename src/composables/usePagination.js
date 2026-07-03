import { computed } from 'vue'

/**
 * 分页逻辑复用 Hook
 * 提供分页状态的 v-model 绑定支持
 *
 * @param {Object} pageInfo - 响应式分页对象 { page, size, total }
 * @param {Function} onPageChange - 分页改变时的回调函数
 * @returns {Object} 分页相关的计算属性和方法
 *
 * @example
 * const pageInfo = reactive({ page: 1, size: 10, total: 0 })
 * const { currentPage, pageSize } = usePagination(pageInfo, loadData)
 */
export function usePagination(pageInfo, onPageChange) {
  // v-model:current-page 绑定
  const currentPage = computed({
    get: () => pageInfo.page,
    set: (val) => {
      pageInfo.page = val
      onPageChange?.()
    }
  })

  // v-model:page-size 绑定
  const pageSize = computed({
    get: () => pageInfo.size,
    set: (val) => {
      pageInfo.size = val
      pageInfo.page = 1 // 改变分页大小时重置到第一页
      onPageChange?.()
    }
  })

  return {
    currentPage,
    pageSize
  }
}
