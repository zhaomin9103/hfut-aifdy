import { ref, reactive } from 'vue'

/**
 * 弹窗表单逻辑复用 Hook
 * 封装弹窗开关、表单重置、新增/编辑状态管理、提交逻辑
 *
 * @param {Function} initFormFn - 表单初始值工厂函数,返回表单默认对象
 * @returns {Object} 弹窗状态和操作方法
 *
 * @example
 * const {
 *   visible, isEdit, formRef, form, submitting,
 *   open, close, submit
 * } = useDialog(() => ({ name: '', age: 0 }))
 */
export function useDialog(initFormFn) {
  const visible = ref(false)
  const isEdit = ref(false)
  const editingId = ref(null)
  const submitting = ref(false)
  const formRef = ref(null)

  // 表单数据(响应式代理)
  const form = reactive(initFormFn())

  /**
   * 打开弹窗
   * @param {Object|null} row - 编辑时传入行数据,新增时传 null 或不传
   */
  function open(row) {
    if (row) {
      // 编辑模式
      isEdit.value = true
      editingId.value = row.id
      // 将 row 数据填充到 form(仅填充 form 中已存在的字段)
      Object.keys(form).forEach(key => {
        if (row[key] !== undefined) {
          form[key] = row[key]
        }
      })
    } else {
      // 新增模式
      isEdit.value = false
      editingId.value = null
      Object.assign(form, initFormFn())
    }
    visible.value = true
  }

  /**
   * 关闭弹窗
   */
  function close() {
    visible.value = false
    // 延迟重置表单,避免关闭动画时看到表单清空
    setTimeout(() => {
      formRef.value?.resetFields()
    }, 200)
  }

  /**
   * 提交表单
   * @param {Function} apiCreateFn - 新增 API 方法,接收 form 对象
   * @param {Function} apiUpdateFn - 编辑 API 方法,接收 (id, form)
   * @param {Function} onSuccess - 成功回调(可选)
   */
  async function submit(apiCreateFn, apiUpdateFn, onSuccess) {
    if (!formRef.value) {
      console.error('[useDialog] formRef is null')
      return
    }

    try {
      // 先校验表单
      const valid = await formRef.value.validate()
      if (!valid) return

      submitting.value = true

      if (isEdit.value) {
        // 编辑模式
        await apiUpdateFn(editingId.value, form)
      } else {
        // 新增模式
        await apiCreateFn(form)
      }

      close()
      onSuccess?.()
    } catch (error) {
      // 表单校验失败或 API 调用失败
      // API 错误已由拦截器统一提示,这里仅处理表单校验失败
      if (error.name === 'ValidationError') {
        console.warn('[useDialog] Form validation failed:', error)
      } else {
        console.error('[useDialog] Submit error:', error)
      }
    } finally {
      submitting.value = false
    }
  }

  return {
    visible,
    isEdit,
    editingId,
    submitting,
    formRef,
    form,
    open,
    close,
    submit
  }
}
