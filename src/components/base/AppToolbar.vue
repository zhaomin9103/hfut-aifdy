<template>
  <div class="card-toolbar">
    <div class="toolbar-left">
      <slot name="search" />
    </div>
    <div class="toolbar-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.card-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--line);
  gap: 14px;
  flex-wrap: wrap;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
