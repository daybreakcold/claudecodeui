const BaseAdapter = require('./BaseAdapter');

/**
 * Claude SDK 适配器
 */
class ClaudeAdapter extends BaseAdapter {
  constructor(options = {}) {
    super(options);
    this.client = null;
    this.currentSession = null;
  }

  /**
   * 初始化 Claude SDK
   */
  async initialize(config) {
    const { apiKey, model = 'claude-sonnet-4-20250514' } = config;

    try {
      // 动态导入 Claude SDK
      const { getClient } = await import('@anthropic-ai/claude-agent-sdk');

      this.client = getClient({
        apiKey,
        model,
        ...this.options,
      });

      this.isInitialized = true;
      this.emit('initialized', { model });

      return this;
    } catch (error) {
      this.emit('error', { type: 'initialization', error: error.message });
      throw error;
    }
  }

  /**
   * 发送消息
   */
  async *sendMessage(content, options = {}) {
    if (!this.isInitialized || !this.client) {
      throw new Error('ClaudeAdapter not initialized');
    }

    const { attachments = [], sessionId, signal } = options;

    // 创建 abort controller
    this.abortController = new AbortController();
    const combinedSignal = signal
      ? this._combineSignals(signal, this.abortController.signal)
      : this.abortController.signal;

    try {
      this.emit('message-start', { content, sessionId });

      const stream = await this.client.chat({
        message: content,
        attachments,
        signal: combinedSignal,
        canUseTool: (toolName, input, context) =>
          this.canUseTool(toolName, input, context),
      });

      for await (const event of stream) {
        const normalized = this.normalizeMessage(event);
        this.emit('message-chunk', normalized);
        yield normalized;
      }

      this.emit('message-end', { sessionId });
    } catch (error) {
      if (error.name === 'AbortError') {
        this.emit('aborted', { sessionId });
        yield { type: 'aborted' };
      } else {
        this.emit('error', { type: 'message', error: error.message });
        throw error;
      }
    } finally {
      this.abortController = null;
    }
  }

  /**
   * 请求用户权限
   */
  async requestUserPermission(toolName, input, context) {
    return new Promise((resolve) => {
      const requestId = this._generateRequestId();
      const timeout = this.options.permissionTimeout || 55000;

      // 发出权限请求事件
      this.emit('permission-request', {
        requestId,
        toolName,
        input,
        context,
        resolve,
      });

      // 设置超时
      setTimeout(() => {
        resolve(false);
        this.emit('permission-timeout', { requestId, toolName });
      }, timeout);
    });
  }

  /**
   * 转换为统一消息格式
   */
  normalizeMessage(event) {
    switch (event.type) {
      case 'text':
        return {
          type: 'text',
          role: 'assistant',
          content: event.text,
          timestamp: Date.now(),
        };

      case 'tool_use':
        return {
          type: 'tool_use',
          role: 'assistant',
          toolName: event.name,
          input: event.input,
          toolUseId: event.id,
          timestamp: Date.now(),
        };

      case 'tool_result':
        return {
          type: 'tool_result',
          toolUseId: event.toolUseId,
          result: event.result,
          isError: event.isError,
          timestamp: Date.now(),
        };

      case 'thinking':
        return {
          type: 'thinking',
          content: event.thinking,
          timestamp: Date.now(),
        };

      case 'message_start':
        return {
          type: 'stream_start',
          messageId: event.message?.id,
          timestamp: Date.now(),
        };

      case 'message_stop':
        return {
          type: 'stream_end',
          timestamp: Date.now(),
        };

      case 'content_block_delta':
        return {
          type: 'text_delta',
          text: event.delta?.text || '',
          timestamp: Date.now(),
        };

      default:
        return {
          type: event.type,
          ...event,
          timestamp: Date.now(),
        };
    }
  }

  /**
   * 获取适配器类型
   */
  getType() {
    return 'claude';
  }

  /**
   * 组合多个 AbortSignal
   */
  _combineSignals(signal1, signal2) {
    const controller = new AbortController();

    const abort = () => controller.abort();
    signal1.addEventListener('abort', abort);
    signal2.addEventListener('abort', abort);

    return controller.signal;
  }

  /**
   * 生成请求 ID
   */
  _generateRequestId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = ClaudeAdapter;
