<template>
  <div class="page-container">
    <crud-table
      :data="tableData"
      :loading="loading"
      :total="pageInfo.total"
      :page-size="pageInfo.size"
      :current-page="pageInfo.page"
      create-text="新增用户"
      :show-edit="false"
      :show-delete="false"
      action-width="240"
      @create="openCreateDialog"
      @size-change="handleSearch"
      @current-change="handleSearch"
    >
      <template #search>
        <el-input
          v-model="searchText"
          placeholder="搜索用户名 / 姓名 / 工号"
          :prefix-icon="Search"
          clearable
          style="width: 260px"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
      </template>

      <template #toolbar-actions>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
      </template>

      <el-table-column prop="username" label="用户名" min-width="160">
        <template #default="{ row }">
          <span class="mono">{{ row.username }}</span>
          <el-tag v-if="row.isAdmin" type="warning" size="small" effect="plain" style="margin-left: 8px">
            管理员
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="姓名" min-width="120">
        <template #default="{ row }">
          <span class="cell-name">{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="employeeId" label="工号" min-width="140">
        <template #default="{ row }">
          <span v-if="row.employeeId" class="mono">{{ row.employeeId }}</span>
          <span v-else class="text-placeholder">—</span>
        </template>
      </el-table-column>

      <!-- 自定义操作列 -->
      <template #actions="{ row }">
        <template v-if="row.isAdmin">
          <span class="text-placeholder">不可操作</span>
        </template>
        <template v-else>
          <el-button link type="primary" @click="openMenuDialog(row)">菜单权限</el-button>
          <el-button link type="primary" @click="handleResetPassword(row)">重置密码</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </template>
    </crud-table>

    <!-- 新增用户弹窗 -->
    <app-dialog v-model="createVisible" title="新增用户" width="480px">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="80px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="createForm.name" placeholder="请输入姓名" maxlength="20" show-word-limit />
        </el-form-item>
        <el-form-item label="工号" prop="employeeId">
          <el-input v-model="createForm.employeeId" placeholder="选填" maxlength="20" />
        </el-form-item>
        <el-form-item label="菜单权限" prop="menuKeys">
          <el-checkbox-group v-model="createForm.menuKeys" class="menu-checkbox-group">
            <el-checkbox
              v-for="menu in MENU_ITEMS"
              :key="menu.key"
              :value="menu.key"
              :label="menu.title"
            />
          </el-checkbox-group>
        </el-form-item>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          style="margin-top: 4px"
        >
          <template #title>
            用户名将根据姓名全拼自动生成（重复则递增数字），初始密码为
            <strong>{{ DEFAULT_PASSWORD }}</strong>
          </template>
        </el-alert>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitCreate">确定</el-button>
      </template>
    </app-dialog>

    <!-- 菜单权限编辑弹窗 -->
    <app-dialog v-model="menuVisible" title="编辑菜单权限" width="480px">
      <div class="menu-dialog-header">
        为用户「<strong>{{ menuTarget.name }}</strong>（{{ menuTarget.username }}）」勾选可访问的菜单
      </div>
      <el-checkbox-group v-model="menuForm.menuKeys" class="menu-checkbox-group">
        <el-checkbox
          v-for="menu in MENU_ITEMS"
          :key="menu.key"
          :value="menu.key"
          :label="menu.title"
        />
      </el-checkbox-group>
      <template #footer>
        <el-button @click="menuVisible = false">取消</el-button>
        <el-button type="primary" :loading="menuSubmitting" @click="submitMenuKeys">保存</el-button>
      </template>
    </app-dialog>

    <!-- 密码展示弹窗（新增成功 / 重置密码后） -->
    <app-dialog
      v-model="passwordVisible"
      :title="passwordDialog.title"
      width="440px"
    >
      <div class="password-result">
        <el-result icon="success" :title="passwordDialog.subtitle">
          <template #extra>
            <div class="password-box">
              <div v-if="passwordDialog.username" class="password-row">
                <span class="password-label">用户名</span>
                <span class="mono password-value">{{ passwordDialog.username }}</span>
              </div>
              <div class="password-row">
                <span class="password-label">密码</span>
                <span class="mono password-value">{{ passwordDialog.password }}</span>
                <el-button type="primary" link :icon="CopyDocument" @click="copyPassword">
                  复制
                </el-button>
              </div>
            </div>
          </template>
        </el-result>
      </div>
      <template #footer>
        <el-button type="primary" @click="passwordVisible = false">知道了</el-button>
      </template>
    </app-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, CopyDocument } from '@element-plus/icons-vue'
import { getUsers, createUser, resetUserPassword, deleteUser, updateUserMenuKeys } from '../api/user'
import { AppDialog } from '../components/base'
import { CrudTable } from '../components/business'
import { useCrudList } from '../composables'
import { MENU_ITEMS } from '../constants/menus'

const DEFAULT_PASSWORD = 'hfut123456'

// CRUD 列表逻辑
const {
  loading,
  tableData,
  pageInfo,
  loadData,
  resetPage
} = useCrudList({ getList: getUsers })

// 搜索
const searchText = ref('')
function handleSearch() {
  resetPage()
  loadData({ keyword: searchText.value.trim() || undefined })
}

// 新增用户弹窗
const createVisible = ref(false)
const submitting = ref(false)
const createFormRef = ref(null)
const createForm = reactive({ name: '', employeeId: '', menuKeys: [] })
const createRules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { max: 20, message: '姓名不能超过20个字', trigger: 'blur' }
  ]
}

// 密码展示弹窗
const passwordVisible = ref(false)
const passwordDialog = reactive({
  title: '',
  subtitle: '',
  username: '',
  password: ''
})

function openCreateDialog() {
  createForm.name = ''
  createForm.employeeId = ''
  createForm.menuKeys = []
  createVisible.value = true
}

function submitCreate() {
  createFormRef.value.validate(async valid => {
    if (!valid) return
    submitting.value = true
    try {
      const res = await createUser({
        name: createForm.name.trim(),
        employeeId: createForm.employeeId.trim(),
        menuKeys: [...createForm.menuKeys]
      })
      createVisible.value = false
      ElMessage.success('创建成功')
      showPasswordDialog({
        title: '用户创建成功',
        subtitle: '请将以下账号信息告知用户',
        username: res.username,
        password: res.password
      })
      handleSearch()
    } catch (e) {
      // 错误已由拦截器统一提示
    } finally {
      submitting.value = false
    }
  })
}

// ===== 菜单权限编辑弹窗 =====
const menuVisible = ref(false)
const menuSubmitting = ref(false)
const menuTarget = reactive({ id: null, name: '', username: '' })
const menuForm = reactive({ menuKeys: [] })

function openMenuDialog(row) {
  menuTarget.id = row.id
  menuTarget.name = row.name
  menuTarget.username = row.username
  // 回填当前权限（拷贝避免直接引用列表数据）
  menuForm.menuKeys = Array.isArray(row.menuKeys) ? [...row.menuKeys] : []
  menuVisible.value = true
}

async function submitMenuKeys() {
  menuSubmitting.value = true
  try {
    await updateUserMenuKeys(menuTarget.id, { menuKeys: [...menuForm.menuKeys] })
    ElMessage.success('菜单权限已更新')
    menuVisible.value = false
    loadData()
  } catch (e) {
    // 错误已由拦截器统一提示
  } finally {
    menuSubmitting.value = false
  }
}

// 重置密码
async function handleResetPassword(row) {
  try {
    await ElMessageBox.confirm(
      `确认将用户「${row.name}（${row.username}）」的密码重置为默认密码？`,
      '重置密码',
      { type: 'warning', confirmButtonText: '确认重置', cancelButtonText: '取消' }
    )
    const res = await resetUserPassword(row.id)
    ElMessage.success('密码已重置')
    showPasswordDialog({
      title: '密码重置成功',
      subtitle: `用户「${row.name}」的新密码如下`,
      username: row.username,
      password: res.password
    })
  } catch (e) {
    // 取消或接口错误
  }
}

// 删除用户
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确认删除用户「${row.name}（${row.username}）」？该操作不可恢复。`,
      '删除用户',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    )
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    // 删除后若当前页已空，回退一页
    if (tableData.value.length === 1 && pageInfo.page > 1) {
      pageInfo.page -= 1
    }
    loadData()
  } catch (e) {
    // 取消或接口错误
  }
}

// 密码展示与复制
function showPasswordDialog({ title, subtitle, username, password }) {
  passwordDialog.title = title
  passwordDialog.subtitle = subtitle
  passwordDialog.username = username
  passwordDialog.password = password
  passwordVisible.value = true
}

async function copyPassword() {
  try {
    await navigator.clipboard.writeText(passwordDialog.password)
    ElMessage.success('密码已复制到剪贴板')
  } catch (e) {
    // 降级方案：clipboard API 不可用（非 HTTPS / 旧浏览器）
    fallbackCopy(passwordDialog.password)
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    document.execCommand('copy')
    ElMessage.success('密码已复制到剪贴板')
  } catch (err) {
    ElMessage.error('复制失败，请手动复制')
  } finally {
    document.body.removeChild(textarea)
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

.text-placeholder {
  color: var(--text-muted);
  font-size: 13px;
}

.password-result {
  padding: 20px 0;
}

.password-box {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: var(--surface-1);
  border-radius: 8px;
  border: 1px solid var(--line);
}

.password-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.password-label {
  font-weight: 600;
  color: var(--text-muted);
  min-width: 50px;
}

.password-value {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  color: var(--primary);
  letter-spacing: 1px;
}

/* 菜单权限勾选组：两列排列，避免单列过长 */
.menu-checkbox-group {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 16px;
}

.menu-dialog-header {
  margin-bottom: 16px;
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.6;
}
</style>
