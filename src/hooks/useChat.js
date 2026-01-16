import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * 聊天核心 Hook - 管理聊天会话的生命周期
 * @param {Object} options - 配置选项
 * @param {string} options.projectPath - 项目路径
 * @param {string} options.sessionId - 会话ID
 * @param {function} options.onError - 错误回调
 * @param {function} options.onMessage - 消息回调
 * @param {function} options.onStreamStart - 流开始回调
 * @param {function} options.onStreamEnd - 流结束回调
 */
export function useChat({
  projectPath,
  sessionId,
  onError,
  onMessage,
  onStreamStart,
  onStreamEnd
} = {}) {
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);
  const wsRef = useRef(null);

  /**
   * 设置 WebSocket 引用
   */
  const setWebSocket = useCallback((ws) => {
    wsRef.current = ws;
  }, []);

  /**
   * 开始新对话
   */
  const startChat = useCallback(async (message, options = {}) => {
    const { attachments = [] } = options;

    // 中止之前的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setIsLoading(true);
    setIsStreaming(true);
    setError(null);

    try {
      onStreamStart?.();

      // 通过 WebSocket 发送消息
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'chat',
          content: message,
          attachments,
          sessionId,
          projectPath,
        }));
      } else {
        throw new Error('WebSocket not connected');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err);
        onError?.(err);
      }
      setIsStreaming(false);
    } finally {
      setIsLoading(false);
    }
  }, [projectPath, sessionId, onError, onStreamStart]);

  /**
   * 中止当前对话
   */
  const abortChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // 发送中止信号到服务器
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'abort',
        sessionId,
      }));
    }

    setIsStreaming(false);
    onStreamEnd?.();
  }, [sessionId, onStreamEnd]);

  /**
   * 标记流结束
   */
  const endStream = useCallback(() => {
    setIsStreaming(false);
    onStreamEnd?.();
  }, [onStreamEnd]);

  /**
   * 清理
   */
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    isLoading,
    isStreaming,
    error,
    startChat,
    abortChat,
    endStream,
    setWebSocket,
  };
}

export default useChat;
