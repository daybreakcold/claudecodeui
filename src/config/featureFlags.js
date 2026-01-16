/**
 * 功能开关配置
 * 用于渐进式启用新功能
 */

export const FEATURE_FLAGS = {
  // Phase 2: 新状态管理
  USE_NEW_CHAT_CONTEXT: true,

  // Phase 3: 新组件
  USE_NEW_MESSAGE_LIST: true,
  USE_NEW_INPUT_AREA: true,
  USE_NEW_TOOL_PANEL: true,

  // Phase 4: 存储优化
  USE_INDEXED_DB: true,
  MIGRATE_LOCALSTORAGE: false, // 需要手动启用

  // Phase 6: 性能优化
  USE_VIRTUAL_SCROLL: false, // 需要安装 react-window
  USE_MESSAGE_WINDOW_LIMIT: true,
  USE_DEBOUNCED_INPUT: true,

  // 调试模式
  DEBUG_RENDERS: false,
  LOG_STATE_CHANGES: false,
};

/**
 * 检查功能是否启用
 * @param {string} flag - 功能标志名称
 * @returns {boolean}
 */
export function isEnabled(flag) {
  return FEATURE_FLAGS[flag] === true;
}

/**
 * 在开发模式下启用额外功能
 */
if (import.meta.env?.DEV) {
  FEATURE_FLAGS.DEBUG_RENDERS = true;
  FEATURE_FLAGS.LOG_STATE_CHANGES = true;
}

export default FEATURE_FLAGS;
