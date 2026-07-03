<template>
  <div class="page-container">
    <crud-table
      :data="tableData"
      :loading="loading"
      :total="pageInfo.total"
      :page-size="pageInfo.size"
      :current-page="pageInfo.page"
      create-text="添加智能体"
      delete-confirm-text="该智能体"
      @create="openDialog()"
      @edit="openDialog"
      @delete="handleDelete"
      @size-change="handleSearch"
      @current-change="handleSearch"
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
          @input="resetPage"
        />
      </template>

      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="name" label="智能体名称" min-width="200">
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
      <el-table-column label="状态" width="80" align="center">
        <template #default="{ row }">
          <el-switch
            v-model="row.status"
            active-value="active"
            inactive-value="inactive"
            @change="handleStatusChange(row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="排序" width="150" align="center">
        <template #default="{ row }">
          <el-input-number
            v-model="row.sortOrder"
            :min="0"
            :max="99"
            size="small"
            controls-position="right"
            @change="saveSort(row)"
          />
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
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="form.sortOrder" :min="0" :max="99" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </app-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Link } from '@element-plus/icons-vue'
import { getAgents, createAgent, updateAgent, deleteAgent } from '../api/agent'
import { getCategories } from '../api/category'
import { AppDialog } from '../components/base'
import { CrudTable } from '../components/business'
import { useCrudList, useDialog } from '../composables'

const categoryOptions = ref([])

// CRUD 列表逻辑
const {
  loading,
  tableData,
  pageInfo,
  loadData,
  deleteItem,
  resetPage
} = useCrudList({ getList: getAgents })

// 搜索
const categoryFilter = ref('')
const searchText = ref('')
function handleSearch() {
  resetPage()
  loadData({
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
  link: '',
  sortOrder: 0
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

async function handleStatusChange(row) {
  try {
    await updateAgent(row.id, { status: row.status })
    ElMessage.success(`已${row.status === 'active' ? '启用' : '停用'}「${row.name}」`)
  } catch (e) {
    // 失败时回滚开关状态
    row.status = row.status === 'active' ? 'inactive' : 'active'
  }
}

async function saveSort(row) {
  try {
    await updateAgent(row.id, { sortOrder: row.sortOrder })
    ElMessage.success('排序已更新')
  } catch (e) {
    // 错误已由拦截器统一提示
  }
}

onMounted(() => {
  loadCategoryOptions()
  loadData()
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
</style>
