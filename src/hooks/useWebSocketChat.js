import { useEffect, useCallback, useRef } from 'react';

/**
 * WebSocket 聊天专用 Hook
 * 处理聊天相关的 WebSocket 消息
 * @param {Object} options - 配置选项
 * @param {WebSocket} options.ws - WebSocket 连接
 * @param {function} options.onMessage - 收到消息回调
 * @param {function} options.onStreamStart - 流开始回调
 * @param {function} options.onStreamChunk - 流数据块回调
 * @param {function} options.onStreamEnd - 流结束回调
 * @param {function} options.onToolUse - 工具使用回调
 * @param {function} options.onToolResult - 工具结果回调
 * @param {function} options.onPermissionRequest - 权限请求回调
 * @param {function} options.onError - 错误回调
 * @param {function} options.onThinking - 思考块回调
 */
export function useWebSocketChat({
  ws,
  onMessage,
  onStreamStart,
  onStreamChunk,
  onStreamEnd,
  onToolUse,
  onToolResult,
  onPermissionRequest,
  onError,
  onThinking
} = {}) {
  const handlersRef = useRef({
    onMessage,
    onStreamStart,
    onStreamChunk,
    onStreamEnd,
    onToolUse,
    onToolResult,
    onPermissionRequest,
    onError,
    onThinking
  });

  // 更新回调引用
  useEffect(() => {
    handlersRef.current = {
      onMessage,
      onStreamStart,
      onStreamChunk,
      onStreamEnd,
      onToolUse,
      onToolResult,
      onPermissionRequest,
      onError,
      onThinking
    };
  }, [onMessage, onStreamStart, onStreamChunk, onStreamEnd, onToolUse, onToolResult, onPermissionRequest, onError, onThinking]);

  /**
   * 处理 WebSocket 消息
   */
  const handleWebSocketMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.data);
      const handlers = handlersRef.current;

      switch (data.type) {
        // 流式文本开始
        case 'stream-start':
        case 'claude-stream-start':
          handlers.onStreamStart?.(data);
          break;

        // 流式文本块
        case 'stream-chunk':
        case 'claude-stream-chunk':
        case 'text':
          handlers.onStreamChunk?.(data);
          break;

        // 流式文本结束
        case 'stream-end':
        case 'claude-stream-end':
          handlers.onStreamEnd?.(data);
          break;

        // 完整消息
        case 'message':
        case 'claude-message':
          handlers.onMessage?.(data);
          break;

        // 工具使用
        case 'tool-use':
        case 'claude-tool-use':
          handlers.onToolUse?.(data);
          break;

        // 工具结果
        case 'tool-result':
        case 'claude-tool-result':
          handlers.onToolResult?.(data);
          break;

        // 权限请求
        case 'permission-request':
        case 'claude-permission-request':
          handlers.onPermissionRequest?.(data);
          break;

        // 思考块
        case 'thinking':
        case 'claude-thinking':
          handlers.onThinking?.(data);
          break;

        // 错误
        case 'error':
        case 'claude-error':
          handlers.onError?.(data);
          break;

        // 会话相关事件
        case 'session-created':
        case 'session-resumed':
        case 'session-ended':
          handlers.onMessage?.(data);
          break;

        default:
          // 未知类型，传递给 onMessage
          handlers.onMessage?.(data);
          break;
      }
    } catch (err) {
      console.error('Failed to parse WebSocket message:', err);
      handlersRef.current.onError?.({ type: 'parse-error', error: err.message });
    }
  }, []);

  /**
   * 设置 WebSocket 监听器
   */
  useEffect(() => {
    if (!ws) return;

    ws.addEventListener('message', handleWebSocketMessage);

    return () => {
      ws.removeEventListener('message', handleWebSocketMessage);
    };
  }, [ws, handleWebSocketMessage]);

  /**
   * 发送聊天消息
   */
  const sendMessage = useCallback((content, options = {}) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      handlersRef.current.onError?.({ type: 'connection-error', error: 'WebSocket not connected' });
      return false;
    }

    ws.send(JSON.stringify({
      type: 'chat',
      content,
      ...options
    }));

    return true;
  }, [ws]);

  /**
   * 发送中止信号
   */
  const sendAbort = useCallback((sessionId) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;

    ws.send(JSON.stringify({
      type: 'abort',
      sessionId
    }));

    return true;
  }, [ws]);

  /**
   * 发送权限响应
   */
  const sendPermissionResponse = useCallback((requestId, approved, reason = '') => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;

    ws.send(JSON.stringify({
      type: 'tool-permission-response',
      requestId,
      approved,
      reason
    }));

    return true;
  }, [ws]);

  return {
    sendMessage,
    sendAbort,
    sendPermissionResponse,
    isConnected: ws?.readyState === WebSocket.OPEN,
  };
}

export default useWebSocketChat;
