/**
 * SDK 模块统一导出
 */

const BaseAdapter = require('./BaseAdapter');
const ClaudeAdapter = require('./ClaudeAdapter');
const CodexAdapter = require('./CodexAdapter');
const sdkManager = require('./SDKManager');
const { SDKManager } = require('./SDKManager');

module.exports = {
  // 适配器类
  BaseAdapter,
  ClaudeAdapter,
  CodexAdapter,

  // 管理器
  sdkManager,
  SDKManager,

  // 便捷方法
  getAdapter: (type, config) => sdkManager.getAdapter(type, config),
  cleanupAll: () => sdkManager.cleanupAll(),
};
