import { ref, reactive } from 'vue'

/**
 * CRUD 列表逻辑复用 Hook
 * 封装列表加载、分页、删除等通用逻辑
 *
 * @param {Object} apiService - API 服务对象,必须包含 getList 方法
 * @param {Function} apiService.getList - 列表查询方法,接收 { page, size, ...filters }
 * @returns {Object} 列表状态和操作方法
 *
 * @example
 * const { loading, tableData, pageInfo, loadData, deleteItem } = useCrudList({
 *   getList: getCategories
 * })
 */
export function useCrudList(apiService) {
  const loading = ref(false)
  const tableData = ref([])
  const pageInfo = reactive({
    page: 1,
    size: 10,
    total: 0
  })

  /**
   * 加载列表数据
   * @param {Object} filters - 额外的查询过滤条件
   */
  async function loadData(filters = {}) {
    loading.value = true
    try {
      const res = await apiService.getList({
        page: pageInfo.page,
        size: pageInfo.size,
        ...filters
      })
      tableData.value = res.list
      pageInfo.total = res.total
      // 同步返回的分页信息(可选)
      if (res.page !== undefined) pageInfo.page = res.page
      if (res.size !== undefined) pageInfo.size = res.size
    } catch (e) {
      // 错误已由 request.js 拦截器统一提示
      console.error('[useCrudList] loadData error:', e)
    } finally {
      loading.value = false
    }
  }

  /**
   * 删除单条数据
   * @param {number|string} id - 数据 ID
   * @param {Function} apiDeleteFn - 删除 API 方法
   */
  async function deleteItem(id, apiDeleteFn) {
    try {
      await apiDeleteFn(id)
      // 删除后若当前页已空且不是第一页,回退一页
      if (tableData.value.length === 1 && pageInfo.page > 1) {
        pageInfo.page -= 1
      }
      // 不在这里调用 loadData,由页面控制(可能需要传 filters)
    } catch (e) {
      // 错误已由拦截器统一提示
      console.error('[useCrudList] deleteItem error:', e)
      throw e // 抛出让页面决定是否需要特殊处理
    }
  }

  /**
   * 重置到第一页(用于搜索场景)
   */
  function resetPage() {
    pageInfo.page = 1
  }

  /**
   * 重置分页大小
   * @param {number} size - 新的分页大小
   */
  function resetPageSize(size) {
    pageInfo.size = size
    pageInfo.page = 1
  }

  return {
    loading,
    tableData,
    pageInfo,
    loadData,
    deleteItem,
    resetPage,
    resetPageSize
  }
}
