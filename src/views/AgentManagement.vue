<template>
  <div class="page-container">
    <crud-table
      ref="tableRef"
      :data="tableData"
      :loading="loading"
      :show-pagination="false"
      create-text="添加智能体"
      delete-confirm-text="该智能体"
      :row-key="(row) => row.id"
      @create="openDialog()"
      @edit="openDialog"
      @delete="handleDelete"
    >
      <template #search>
        <el-select
          v-model="categoryFilter"
          placeholder="全部分类"
          clearable
          style="width: 160px"
          @change="handleSearch"
          @clear="handleSearch"
        >
          <el-option
            v-for="c in categoryOptions"
            :key="c"
            :label="c"
            :value="c"
          />
        </el-select>
        <el-input
          v-model="searchText"
          placeholder="搜索智能体名称"
          :prefix-icon="Search"
          clearable
          style="width: 280px"
          @clear="handleSearch"
        />
      </template>

      <el-table-column label="" width="60" align="center" fixed="left">
        <template #default>
          <div class="drag-handle" style="cursor: move;">
            <el-icon :size="16"><Operation /></el-icon>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="id" label="ID" width="60" />      <el-table-column prop="name" label="智能体名称" min-width="200">
        <template #default="{ row }">
          <span class="cell-name">{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="智能体链接" width="100" align="center">
        <template #default="{ row }">
          <el-link :href="row.link" target="_blank" type="primary" :underline="false">
            <el-icon :size="18"><Link /></el-icon>
          </el-link>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="分类" width="120">
        <template #default="{ row }">
          <el-tag type="primary" size="small">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
    </crud-table>

    <!-- Dialog -->
    <app-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑智能体' : '添加智能体'"
      width="520px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入智能体名称" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
            <el-option
              v-for="c in categoryOptions"
              :key="c"
              :label="c"
              :value="c"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="链接" prop="link">
          <el-input v-model="form.link" placeholder="请输入智能体链接地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </app-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Link, Operation } from '@element-plus/icons-vue'
import Sortable from 'sortablejs'
import {
  getAgents,
  createAgent,
  updateAgent,
  deleteAgent,
  batchUpdateAgentSort
} from '../api/agent'
import { getCategories } from '../api/category'
import { AppDialog } from '../components/base'
import { CrudTable } from '../components/business'
import { useCrudList, useDialog } from '../composables'

const tableRef = ref(null)
const categoryOptions = ref([])

// CRUD 列表逻辑
const {
  loading,
  tableData,
  loadData,
  deleteItem
} = useCrudList({ getList: getAgents })

// 搜索
const categoryFilter = ref('')
const searchText = ref('')
function handleSearch() {
  loadData({
    page: 1,
    size: 999,
    category: categoryFilter.value || undefined,
    name: searchText.value || undefined
  })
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
  name: '',
  category: '',
  link: ''
}))

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  link: [{ required: true, message: '请输入链接地址', trigger: 'blur' }]
}

async function loadCategoryOptions() {
  try {
    const res = await getCategories({ page: 1, size: 100 })
    categoryOptions.value = res.list.map(c => c.name)
  } catch (e) {
    // 错误已由拦截器统一提示
  }
}

async function handleSubmit() {
  await submitForm(createAgent, updateAgent, () => {
    ElMessage.success('操作成功')
    handleSearch()
  })
}

async function handleDelete(row) {
  await deleteItem(row.id, deleteAgent)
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
          await batchUpdateAgentSort(sortUpdateData)
          ElMessage.success('排序已更新')
          // 重新加载保持服务端数据一致
          await loadData({
            page: 1,
            size: 999,
            category: categoryFilter.value || undefined,
            name: searchText.value || undefined
          })
        } catch (e) {
          // 错误已由拦截器统一提示，重新加载恢复原顺序
          await loadData({
            page: 1,
            size: 999,
            category: categoryFilter.value || undefined,
            name: searchText.value || undefined
          })
        }
      }
    })
  })
}

onMounted(() => {
  loadCategoryOptions()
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


