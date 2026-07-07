<template>
  <div class="page-container">
    <div class="card-compact">
      <!-- Toolbar -->
      <div class="card-toolbar">
        <el-input
          v-model="searchText"
          placeholder="搜索问题名称"
          :prefix-icon="Search"
          clearable
          style="width: 280px"
          @clear="loadData"
        />
        <el-button type="primary" :icon="Plus" @click="openDialog()">添加问题</el-button>
      </div>

      <!-- Table -->
      <el-table :data="tableData" :row-key="(row) => row.id" style="width: 100%" v-loading="loading">
        <el-table-column label="" width="60" align="center" fixed="left">
          <template #default>
            <div class="drag-handle" style="cursor: move;">
              <el-icon :size="16"><Operation /></el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="title" label="问题名称" min-width="200">
          <template #default="{ row }">
            <span class="cell-name">{{ row.title }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="agentName" label="关联智能体" width="160">
          <template #default="{ row }">
            <el-tag type="primary" size="small">{{ row.agentName }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="useCount" label="点击次数" width="120" align="center">
          <template #default="{ row }">
            <span class="mono">{{ row.useCount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column label="操作" width="140" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
            <el-popconfirm title="确定删除该问题？" @confirm="handleDelete(row)">
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑快捷问题' : '添加快捷问题'"
      width="520px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="问题" prop="title">
          <el-input
            v-model="form.title"
            type="textarea"
            :rows="4"
            placeholder="请输入问题内容"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="关联智能体" prop="agentId">
          <el-select v-model="form.agentId" placeholder="请选择关联智能体" style="width: 100%" filterable>
            <el-option
              v-for="a in agentOptions"
              :key="a.id"
              :label="a.name"
              :value="a.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Plus, Operation } from '@element-plus/icons-vue'
import Sortable from 'sortablejs'
import {
  getQuickQuestions,
  createQuickQuestion,
  updateQuickQuestion,
  deleteQuickQuestion,
  batchUpdateQuickQuestionSort
} from '../api/quickQuestion'
import { getAgents } from '../api/agent'
import { useCrudList, useDialog } from '../composables'

const agentOptions = ref([])

// CRUD 列表逻辑
const {
  loading,
  tableData,
  loadData,
  deleteItem
} = useCrudList({ getList: getQuickQuestions })

// 搜索
const searchText = ref('')
function handleSearch() {
  loadData({ page: 1, size: 999, title: searchText.value || undefined })
}

// 弹窗逻辑
const {
  visible: dialogVisible,
  isEdit,
  formRef,
  form,
  submitting,
  open: openDialog,
  submit: submitForm
} = useDialog(() => ({
  title: '',
  agentId: ''
}))

const rules = {
  title: [{ required: true, message: '请输入问题内容', trigger: 'blur' }],
  agentId: [{ required: true, message: '请选择关联智能体', trigger: 'change' }]
}

async function loadAgentOptions() {
  try {
    const res = await getAgents({ page: 1, size: 100 })
    agentOptions.value = res.list
  } catch (e) {
    // 错误已由拦截器统一提示
  }
}

async function handleSubmit() {
  await submitForm(createQuickQuestion, updateQuickQuestion, () => {
    ElMessage.success('操作成功')
    handleSearch()
  })
}

async function handleDelete(row) {
  await deleteItem(row.id, deleteQuickQuestion)
  ElMessage.success('删除成功')
  handleSearch()
}

// 拖拽排序
let sortableInstance = null

function initDragSort() {
  nextTick(() => {
    // 直接查询当前页面的tbody元素
    const tbody = document.querySelector('.el-table__body tbody')
    if (!tbody) {
      console.warn('未找到表格tbody元素')
      return
    }

    // 销毁旧实例
    if (sortableInstance) {
      sortableInstance.destroy()
    }

    sortableInstance = Sortable.create(tbody, {
      handle: '.drag-handle',
      animation: 150,
      ghostClass: 'sortable-ghost',
      onEnd: async (evt) => {
        if (evt.oldIndex === evt.newIndex) return

        // 构建新的排序数组
        const newTableData = [...tableData.value]
        const movedItem = newTableData.splice(evt.oldIndex, 1)[0]
        newTableData.splice(evt.newIndex, 0, movedItem)

        // 更新 sortOrder 值
        const sortUpdateData = newTableData.map((item, index) => ({
          id: item.id,
          sortOrder: index
        }))

        try {
          await batchUpdateQuickQuestionSort(sortUpdateData)
          ElMessage.success('排序已更新')
          // 重新加载保持服务端数据一致
          await loadData({ page: 1, size: 999, title: searchText.value || undefined })
        } catch (e) {
          // 错误已由拦截器统一提示，重新加载恢复原顺序
          await loadData({ page: 1, size: 999, title: searchText.value || undefined })
        }
      }
    })
  })
}

onMounted(() => {
  loadAgentOptions()
  loadData({ page: 1, size: 999 }).then(() => {
    initDragSort()
  })
})
</script>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.card-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--line);
  gap: 14px;
  flex-wrap: wrap;
}

.cell-name {
  font-weight: 600;
  color: var(--ink-900);
}

.drag-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
  transition: color 0.2s;
}

.drag-handle:hover {
  color: var(--el-color-primary);
}

:deep(.sortable-ghost) {
  opacity: 0.4;
  background: var(--el-fill-color-light);
}
</style>
