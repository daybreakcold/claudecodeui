const BaseAdapter = require('./BaseAdapter');

/**
 * OpenAI Codex SDK 适配器
 */
class CodexAdapter extends BaseAdapter {
  constructor(options = {}) {
    super(options);
    this.client = null;
  }

  /**
   * 初始化 Codex SDK
   */
  async initialize(config) {
    const { apiKey, model = 'codex' } = config;

    try {
      // 动态导入 Codex SDK
      const codexSDK = await import('@openai/codex-sdk');
      const CodexClient = codexSDK.default || codexSDK.CodexClient;

      this.client = new CodexClient({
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
      throw new Error('CodexAdapter not initialized');
    }

    const { attachments = [], sessionId, signal } = options;

    this.abortController = new AbortController();
    const effectiveSignal = signal || this.abortController.signal;

    try {
      this.emit('message-start', { content, sessionId });

      // Codex SDK 接口调用
      const response = await this.client.chat({
        message: content,
        attachments,
        stream: true,
        signal: effectiveSignal,
      });

      // 处理流式响应
      if (response[Symbol.asyncIterator]) {
        for await (const event of response) {
          const normalized = this.normalizeMessage(event);
          this.emit('message-chunk', normalized);
          yield normalized;
        }
      } else {
        // 非流式响应
        const normalized = this.normalizeMessage({
          type: 'text',
          text: response.content || response.message,
        });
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

      this.emit('permission-request', {
        requestId,
        toolName,
        input,
        context,
        resolve,
      });

      setTimeout(() => resolve(false), timeout);
    });
  }

  /**
   * 转换为统一消息格式
   */
  normalizeMessage(event) {
    switch (event.type) {
      case 'text':
      case 'content':
        return {
          type: 'text',
          role: 'assistant',
          content: event.text || event.content,
          timestamp: Date.now(),
        };

      case 'tool_call':
        return {
          type: 'tool_use',
          role: 'assistant',
          toolName: event.function?.name || event.name,
          input: event.function?.arguments || event.arguments,
          toolUseId: event.id,
          timestamp: Date.now(),
        };

      case 'tool_result':
        return {
          type: 'tool_result',
          toolUseId: event.toolUseId || event.id,
          result: event.result || event.output,
          isError: event.isError || false,
          timestamp: Date.now(),
        };

      case 'delta':
        return {
          type: 'text_delta',
          text: event.delta?.content || event.content || '',
          timestamp: Date.now(),
        };

      default:
        return {
          type: event.type || 'unknown',
          ...event,
          timestamp: Date.now(),
        };
    }
  }

  /**
   * 获取适配器类型
   */
  getType() {
    return 'codex';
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

module.exports = CodexAdapter;
