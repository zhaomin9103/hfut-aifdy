<template>
  <div class="card-compact">
    <!-- 工具栏 -->
    <app-toolbar>
      <template #search>
        <slot name="search" />
      </template>
      <template #actions>
        <!-- 工具栏动作插槽（无 row，用于查询/筛选等按钮）；与表格行操作插槽区分，避免命名冲突 -->
        <slot name="toolbar-actions" />
        <el-button
          v-if="showCreate"
          type="primary"
          :icon="Plus"
          @click="emit('create')"
        >
          {{ createText }}
        </el-button>
      </template>
    </app-toolbar>

    <!-- 表格 -->
    <app-table
      ref="tableEl"
      :data="data"
      :loading="loading"
      :row-key="rowKey"
      :show-actions="showActions"
      :show-edit="showEdit"
      :show-delete="showDelete"
      :action-width="actionWidth"
      :delete-confirm-text="deleteConfirmText"
      @edit="emit('edit', $event)"
      @delete="emit('delete', $event)"
    >
      <template #default>
        <slot />
      </template>
      <template v-if="$slots.actions" #actions="scope">
        <slot name="actions" :row="scope.row" :$index="scope.$index" />
      </template>
    </app-table>

    <!-- 分页 -->
    <app-pagination
      v-if="showPagination"
      :total="total"
      :page-size="pageSize"
      :current-page="currentPage"
      @size-change="emit('size-change', $event)"
      @current-change="emit('current-change', $event)"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import AppToolbar from '../base/AppToolbar.vue'
import AppTable from '../base/AppTable.vue'
import AppPagination from '../base/AppPagination.vue'

const tableEl = ref(null)

defineExpose({ $el: tableEl })

defineProps({
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  rowKey: {
    type: [String, Function],
    default: undefined
  },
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
  showPagination: {
    type: Boolean,
    default: true
  },
  showActions: {
    type: Boolean,
    default: true
  },
  showEdit: {
    type: Boolean,
    default: true
  },
  showDelete: {
    type: Boolean,
    default: true
  },
  actionWidth: {
    type: String,
    default: '140'
  },
  deleteConfirmText: {
    type: String,
    default: '该项'
  },
  showCreate: {
    type: Boolean,
    default: true
  },
  createText: {
    type: String,
    default: '新增'
  }
})

const emit = defineEmits([
  'create',
  'edit',
  'delete',
  'size-change',
  'current-change'
])
</script>
