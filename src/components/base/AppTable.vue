<template>
  <el-table
    :data="data"
    v-loading="loading"
    :border="border"
    :stripe="stripe"
    style="width: 100%"
    v-bind="$attrs"
  >
    <!-- 主体列插槽 -->
    <slot />

    <!-- 操作列(可通过 showActions 控制) -->
    <el-table-column
      v-if="showActions"
      label="操作"
      :width="actionWidth"
      fixed="right"
      align="center"
    >
      <template #default="scope">
        <slot name="actions" :row="scope.row" :$index="scope.$index">
          <!-- 默认操作按钮 -->
          <el-button
            v-if="showEdit"
            link
            type="primary"
            @click="emit('edit', scope.row)"
          >
            编辑
          </el-button>
          <el-popconfirm
            v-if="showDelete"
            :title="`确定删除${deleteConfirmText}？`"
            @confirm="emit('delete', scope.row)"
          >
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </slot>
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup>
defineProps({
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  border: {
    type: Boolean,
    default: false
  },
  stripe: {
    type: Boolean,
    default: false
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
  }
})

const emit = defineEmits(['edit', 'delete'])
</script>
