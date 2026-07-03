<template>
  <div class="page-container">
    <crud-table
      :data="tableData"
      :loading="loading"
      :total="pageInfo.total"
      :page-size="pageInfo.size"
      :current-page="pageInfo.page"
      create-text="新增分类"
      delete-confirm-text="该分类"
      @create="openDialog()"
      @edit="openDialog"
      @delete="handleDelete"
      @size-change="handleSearch"
      @current-change="handleSearch"
    >
      <template #search>
        <el-input
          v-model="searchText"
          placeholder="搜索分类名称"
          :prefix-icon="Search"
          clearable
          style="width: 220px"
          @clear="handleSearch"
          @input="resetPage"
        />
      </template>

      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="分类名称" min-width="160">
        <template #default="{ row }">
          <span class="cell-name">{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="排序" width="160" align="center">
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
      :title="isEdit ? '编辑分类' : '新增分类'"
      width="460px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="分类名称" prop="name">
          <el-input
            v-model="form.name"
            placeholder="请输入分类名称"
            maxlength="12"
            show-word-limit
          />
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
import { Search } from '@element-plus/icons-vue'
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api/category'
import { AppDialog } from '../components/base'
import { CrudTable } from '../components/business'
import { useCrudList, useDialog } from '../composables'

// CRUD 列表逻辑
const {
  loading,
  tableData,
  pageInfo,
  loadData,
  deleteItem,
  resetPage
} = useCrudList({ getList: getCategories })

// 搜索
const searchText = ref('')
function handleSearch() {
  resetPage()
  loadData({ name: searchText.value || undefined })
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
} = useDialog(() => ({ name: '' }))

const rules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { max: 12, message: '不能超过12个字', trigger: 'blur' }
  ]
}

async function handleSubmit() {
  await submitForm(createCategory, updateCategory, () => {
    ElMessage.success('操作成功')
    handleSearch()
  })
}

async function handleDelete(row) {
  await deleteItem(row.id, deleteCategory)
  ElMessage.success('删除成功')
  handleSearch()
}

// 排序更新
async function saveSort(row) {
  try {
    await updateCategory(row.id, { sortOrder: row.sortOrder })
    ElMessage.success('排序已更新')
  } catch (e) {
    // 错误已由拦截器统一提示
  }
}

onMounted(() => loadData())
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
