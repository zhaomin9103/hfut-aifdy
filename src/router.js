import { createRouter, createWebHistory } from 'vue-router'
import Layout from './layout/Layout.vue'
import { isLoggedIn, hasMenuAccess, getFirstAccessiblePath } from './utils/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('./views/Login.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/agents',
    children: [
      {
        path: '/agents',
        name: 'Agents',
        component: () => import('./views/AgentManagement.vue'),
        meta: { title: '智能体管理', menuKey: 'agents' }
      },
      {
        path: '/categories',
        name: 'Categories',
        component: () => import('./views/CategoryManagement.vue'),
        meta: { title: '分类管理', menuKey: 'categories' }
      },
      {
        path: '/quick-questions',
        name: 'QuickQuestions',
        component: () => import('./views/QuickQuestionConfig.vue'),
        meta: { title: '快捷问题配置', menuKey: 'quick-questions' }
      },
      {
        path: '/feedback',
        name: 'Feedback',
        component: () => import('./views/FeedbackRecords.vue'),
        meta: { title: '用户反馈', menuKey: 'feedback' }
      },
      {
        path: '/psychological-warnings',
        name: 'PsychologicalWarnings',
        component: () => import('./views/PsychologicalWarnings.vue'),
        meta: { title: '心理风险预警', menuKey: 'psychological-warnings' }
      },
      {
        path: '/risk-interception',
        name: 'RiskInterception',
        component: () => import('./views/RiskInterceptionRecords.vue'),
        meta: { title: '风险拦截记录', menuKey: 'risk-interception' }
      },
      {
        path: '/user-management',
        name: 'UserManagement',
        component: () => import('./views/UserManagement.vue'),
        meta: { title: '用户管理', menuKey: 'user-management' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫：未登录访问受保护页面 → 跳转登录；已登录访问登录页 → 跳转首页
router.beforeEach((to, from, next) => {
  const loggedIn = isLoggedIn()
  if (to.meta.public) {
    if (loggedIn && to.path === '/login') {
      // 登录页已登录 → 跳到首个可访问菜单（而非写死首页，避免落在无权限页）
      next(getFirstAccessiblePath() || '/agents')
    } else {
      next()
    }
    return
  }
  if (!loggedIn) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }
  // 菜单权限校验：目标路由带 menuKey 且当前用户无权访问 → 重定向到首个可访问菜单
  if (to.meta.menuKey && !hasMenuAccess(to.meta.menuKey)) {
    const fallback = getFirstAccessiblePath()
    // 无任何可访问菜单（异常配置）→ 退回登录页，避免死循环
    if (!fallback) {
      next({ path: '/login' })
    } else if (fallback !== to.path) {
      next(fallback)
    } else {
      // 理论不会发生（fallback 无权限），兜底放行避免循环
      next()
    }
    return
  }
  next()
})

export default router
