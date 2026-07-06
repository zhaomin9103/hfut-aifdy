/**
 * 菜单单一数据源
 * ---------------------------------------------------------------
 * 侧边栏渲染、路由守卫权限校验、用户菜单权限勾选三处共用此定义，
 * 避免菜单在多处硬编码导致不一致。
 *
 * key:   菜单唯一标识，也是用户 menuKeys 中存储的值、路由 meta.menuKey 的值
 * title: 菜单显示名称（与路由 meta.title 对应）
 * path:  路由路径
 * icon:  Element Plus 图标组件名（在 Layout 中按名解析）
 */

export const MENU_ITEMS = [
  { key: 'agents', title: '智能体管理', path: '/agents', icon: 'Cpu' },
  { key: 'categories', title: '分类管理', path: '/categories', icon: 'Grid' },
  { key: 'quick-questions', title: '快捷问题配置', path: '/quick-questions', icon: 'ChatDotRound' },
  { key: 'feedback', title: '用户反馈', path: '/feedback', icon: 'ChatLineSquare' },
  { key: 'psychological-warnings', title: '心理风险预警', path: '/psychological-warnings', icon: 'Warning' },
  { key: 'risk-interception', title: '风险拦截记录', path: '/risk-interception', icon: 'Document' },
  { key: 'user-management', title: '用户管理', path: '/user-management', icon: 'User' }
]

// 所有菜单 key 列表（新增用户默认全选、admin 拥有全部权限时使用）
export const ALL_MENU_KEYS = MENU_ITEMS.map(m => m.key)
