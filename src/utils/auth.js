/**
 * 登录态管理（基于 localStorage）
 * 真实后端应使用 httpOnly Cookie 或更安全的 token 存储策略
 */

const TOKEN_KEY = 'token'
const USER_KEY = 'currentUser'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function isLoggedIn() {
  return !!getToken()
}

export function getCurrentUser() {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch (e) {
    return null
  }
}

export function setAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

/**
 * 菜单权限判断
 * ---------------------------------------------------------------
 * 规则：admin（isAdmin: true）默认拥有所有菜单权限，不受 menuKeys 限制；
 *       普通用户仅可访问 menuKeys 中列出的菜单。
 */

import { MENU_ITEMS } from '../constants/menus'

/**
 * 当前用户是否可访问指定菜单
 * @param {string} menuKey - 菜单 key（见 constants/menus.js）
 * @returns {boolean}
 */
export function hasMenuAccess(menuKey) {
  const user = getCurrentUser()
  if (!user) return false
  // admin 全放行
  if (user.isAdmin) return true
  return Array.isArray(user.menuKeys) && user.menuKeys.includes(menuKey)
}

/**
 * 获取当前用户可访问的菜单项列表（按 MENU_ITEMS 顺序）
 * @returns {Array<{key, title, path, icon}>}
 */
export function getAccessibleMenus() {
  const user = getCurrentUser()
  if (!user) return []
  if (user.isAdmin) return MENU_ITEMS
  const keys = Array.isArray(user.menuKeys) ? user.menuKeys : []
  return MENU_ITEMS.filter(m => keys.includes(m.key))
}

/**
 * 获取当前用户首个可访问菜单的路径（用于登录后 / 无权限时的落地页）
 * @returns {string|null} 路径，无任何可访问菜单时返回 null
 */
export function getFirstAccessiblePath() {
  const menus = getAccessibleMenus()
  return menus.length > 0 ? menus[0].path : null
}
