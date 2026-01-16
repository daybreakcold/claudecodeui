const ClaudeAdapter = require('./ClaudeAdapter');
const CodexAdapter = require('./CodexAdapter');

/**
 * SDK 管理器
 * 管理多个 SDK 适配器的生命周期
 */
class SDKManager {
  constructor() {
    this.adapters = new Map();
    this.configs = new Map();
  }

  /**
   * 注册适配器类型
   */
  static adapterTypes = {
    claude: ClaudeAdapter,
    codex: CodexAdapter,
  };

  /**
   * 获取或创建适配器实例
   * @param {string} type - 适配器类型 ('claude' | 'codex')
   * @param {Object} config - 配置选项
   * @returns {Promise<BaseAdapter>}
   */
  async getAdapter(type, config = {}) {
    const key = this._generateKey(type, config.sessionId);

    // 如果已存在，返回现有适配器
    if (this.adapters.has(key)) {
      const adapter = this.adapters.get(key);
      // 检查配置是否变化
      const existingConfig = this.configs.get(key);
      if (this._configsEqual(existingConfig, config)) {
        return adapter;
      }
      // 配置变化，需要重新创建
      await this.cleanup(key);
    }

    // 创建新适配器
    const AdapterClass = SDKManager.adapterTypes[type];
    if (!AdapterClass) {
      throw new Error(`Unknown adapter type: ${type}`);
    }

    const adapter = new AdapterClass(config.options || {});
    await adapter.initialize(config);

    this.adapters.set(key, adapter);
    this.configs.set(key, config);

    return adapter;
  }

  /**
   * 获取已存在的适配器
   * @param {string} type - 适配器类型
   * @param {string} sessionId - 会话 ID
   * @returns {BaseAdapter|null}
   */
  getExistingAdapter(type, sessionId) {
    const key = this._generateKey(type, sessionId);
    return this.adapters.get(key) || null;
  }

  /**
   * 清理特定适配器
   * @param {string} key - 适配器键
   */
  async cleanup(key) {
    const adapter = this.adapters.get(key);
    if (adapter) {
      await adapter.cleanup();
      this.adapters.delete(key);
      this.configs.delete(key);
    }
  }

  /**
   * 通过类型和会话 ID 清理适配器
   * @param {string} type - 适配器类型
   * @param {string} sessionId - 会话 ID
   */
  async cleanupBySession(type, sessionId) {
    const key = this._generateKey(type, sessionId);
    await this.cleanup(key);
  }

  /**
   * 清理所有适配器
   */
  async cleanupAll() {
    const cleanupPromises = [];
    for (const [key, adapter] of this.adapters) {
      cleanupPromises.push(adapter.cleanup());
    }
    await Promise.all(cleanupPromises);
    this.adapters.clear();
    this.configs.clear();
  }

  /**
   * 获取所有活动适配器
   * @returns {Array<{key: string, adapter: BaseAdapter, config: Object}>}
   */
  getActiveAdapters() {
    const result = [];
    for (const [key, adapter] of this.adapters) {
      result.push({
        key,
        adapter,
        config: this.configs.get(key),
      });
    }
    return result;
  }

  /**
   * 获取适配器数量
   * @returns {number}
   */
  getAdapterCount() {
    return this.adapters.size;
  }

  /**
   * 检查适配器是否存在
   * @param {string} type - 适配器类型
   * @param {string} sessionId - 会话 ID
   * @returns {boolean}
   */
  hasAdapter(type, sessionId) {
    const key = this._generateKey(type, sessionId);
    return this.adapters.has(key);
  }

  /**
   * 中止特定会话的请求
   * @param {string} type - 适配器类型
   * @param {string} sessionId - 会话 ID
   */
  abortSession(type, sessionId) {
    const adapter = this.getExistingAdapter(type, sessionId);
    if (adapter) {
      adapter.abort();
    }
  }

  /**
   * 中止所有请求
   */
  abortAll() {
    for (const adapter of this.adapters.values()) {
      adapter.abort();
    }
  }

  /**
   * 注册新的适配器类型
   * @param {string} type - 类型名称
   * @param {Class} AdapterClass - 适配器类
   */
  registerAdapterType(type, AdapterClass) {
    SDKManager.adapterTypes[type] = AdapterClass;
  }

  /**
   * 生成适配器键
   */
  _generateKey(type, sessionId) {
    return `${type}_${sessionId || 'default'}`;
  }

  /**
   * 比较配置是否相等
   */
  _configsEqual(config1, config2) {
    if (!config1 || !config2) return false;
    return (
      config1.apiKey === config2.apiKey &&
      config1.model === config2.model
    );
  }
}

// 导出单例实例
const sdkManager = new SDKManager();
module.exports = sdkManager;
module.exports.SDKManager = SDKManager;
