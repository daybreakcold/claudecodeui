/**
 * SDK 适配器基类
 * 定义所有 SDK 适配器必须实现的接口
 */
class BaseAdapter {
  constructor(options = {}) {
    this.options = options;
    this.eventHandlers = new Map();
    this.isInitialized = false;
    this.abortController = null;
  }

  /**
   * 初始化 SDK
   * @param {Object} config - SDK 配置
   * @returns {Promise<BaseAdapter>}
   */
  async initialize(config) {
    throw new Error('initialize() must be implemented by subclass');
  }

  /**
   * 发送消息并获取流式响应
   * @param {string} content - 消息内容
   * @param {Object} options - 发送选项
   * @returns {AsyncGenerator} 流式响应
   */
  async *sendMessage(content, options = {}) {
    throw new Error('sendMessage() must be implemented by subclass');
  }

  /**
   * 中止当前请求
   */
  abort() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  /**
   * 处理工具调用权限
   * @param {string} toolName - 工具名称
   * @param {Object} input - 工具输入
   * @param {Object} context - 上下文信息
   * @returns {Promise<boolean>} 是否允许
   */
  async canUseTool(toolName, input, context) {
    const { allowedTools = [], disallowedTools = [], bypassPermissions = false } = this.options;

    // 跳过权限检查
    if (bypassPermissions) {
      return true;
    }

    // 检查禁止列表
    if (this.matchesPattern(toolName, input, disallowedTools)) {
      return false;
    }

    // 检查允许列表（如果有配置）
    if (allowedTools.length > 0) {
      if (this.matchesPattern(toolName, input, allowedTools)) {
        return true;
      }
      // 不在允许列表中，需要请求权限
    }

    // 请求用户权限
    return this.requestUserPermission(toolName, input, context);
  }

  /**
   * 模式匹配
   * @param {string} toolName - 工具名称
   * @param {Object} input - 工具输入
   * @param {Array} patterns - 匹配模式
   * @returns {boolean}
   */
  matchesPattern(toolName, input, patterns) {
    for (const pattern of patterns) {
      // 简单字符串匹配
      if (typeof pattern === 'string') {
        if (pattern === toolName || pattern === '*') {
          return true;
        }
        // 支持 "Bash(command:*)" 格式
        const match = pattern.match(/^(\w+)\((\w+):(.+)\)$/);
        if (match) {
          const [, pTool, pKey, pValue] = match;
          if (pTool === toolName && input[pKey]) {
            if (pValue === '*') return true;
            const regex = new RegExp(pValue.replace(/\*/g, '.*'));
            if (regex.test(String(input[pKey]))) return true;
          }
        }
        continue;
      }

      // 对象格式匹配
      if (typeof pattern === 'object') {
        if (pattern.tool === toolName) {
          if (!pattern.command && !pattern.path) {
            return true;
          }
          // 命令匹配
          if (pattern.command && input.command) {
            const regex = new RegExp(pattern.command.replace(/\*/g, '.*'));
            if (regex.test(input.command)) return true;
          }
          // 路径匹配
          if (pattern.path && (input.file_path || input.path)) {
            const path = input.file_path || input.path;
            const regex = new RegExp(pattern.path.replace(/\*/g, '.*'));
            if (regex.test(path)) return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * 请求用户权限
   * 子类应该重写此方法以实现具体的 UI 交互
   * @param {string} toolName - 工具名称
   * @param {Object} input - 工具输入
   * @param {Object} context - 上下文信息
   * @returns {Promise<boolean>}
   */
  async requestUserPermission(toolName, input, context) {
    // 默认实现：拒绝所有
    // 子类应该重写此方法
    console.warn(`Permission request for ${toolName} - default deny`);
    return false;
  }

  /**
   * 注册事件处理器
   * @param {string} event - 事件名称
   * @param {Function} handler - 处理函数
   */
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
    return this;
  }

  /**
   * 移除事件处理器
   * @param {string} event - 事件名称
   * @param {Function} handler - 处理函数
   */
  off(event, handler) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
    return this;
  }

  /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    const handlers = this.eventHandlers.get(event) || [];
    handlers.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        console.error(`Error in event handler for ${event}:`, error);
      }
    });
  }

  /**
   * 转换为统一消息格式
   * 子类应该重写此方法
   * @param {Object} rawMessage - 原始消息
   * @returns {Object} 标准化消息
   */
  normalizeMessage(rawMessage) {
    return {
      type: rawMessage.type || 'unknown',
      content: rawMessage.content || rawMessage.text || '',
      timestamp: Date.now(),
      ...rawMessage,
    };
  }

  /**
   * 获取适配器名称
   * @returns {string}
   */
  getName() {
    return this.constructor.name;
  }

  /**
   * 获取适配器类型
   * @returns {string}
   */
  getType() {
    return 'base';
  }

  /**
   * 清理资源
   */
  async cleanup() {
    this.abort();
    this.eventHandlers.clear();
    this.isInitialized = false;
  }
}

module.exports = BaseAdapter;
