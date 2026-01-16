import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * 流式消息处理 Hook
 * @param {Object} options - 配置选项
 * @param {function} options.onChunk - 收到数据块时的回调
 * @param {function} options.onComplete - 流完成时的回调
 * @param {function} options.onError - 错误回调
 * @param {number} options.bufferFlushInterval - 缓冲区刷新间隔(毫秒)
 */
export function useStreamingMessage({
  onChunk,
  onComplete,
  onError,
  bufferFlushInterval = 50
} = {}) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentMessageId, setCurrentMessageId] = useState(null);
  const [buffer, setBuffer] = useState('');
  const [totalContent, setTotalContent] = useState('');

  const bufferRef = useRef('');
  const flushIntervalRef = useRef(null);
  const messageIdRef = useRef(null);

  /**
   * 开始流式处理
   */
  const startStream = useCallback((messageId) => {
    setIsStreaming(true);
    setCurrentMessageId(messageId);
    setBuffer('');
    setTotalContent('');
    bufferRef.current = '';
    messageIdRef.current = messageId;

    // 设置缓冲区定时刷新
    flushIntervalRef.current = setInterval(() => {
      if (bufferRef.current) {
        const chunk = bufferRef.current;
        bufferRef.current = '';
        setBuffer('');
        setTotalContent(prev => prev + chunk);
        onChunk?.(chunk, messageIdRef.current);
      }
    }, bufferFlushInterval);
  }, [bufferFlushInterval, onChunk]);

  /**
   * 追加流数据
   */
  const appendChunk = useCallback((chunk) => {
    if (!isStreaming) return;

    bufferRef.current += chunk;
    setBuffer(prev => prev + chunk);
  }, [isStreaming]);

  /**
   * 完成流式处理
   */
  const endStream = useCallback(() => {
    // 清除定时器
    if (flushIntervalRef.current) {
      clearInterval(flushIntervalRef.current);
      flushIntervalRef.current = null;
    }

    // 刷新剩余缓冲区
    if (bufferRef.current) {
      const chunk = bufferRef.current;
      bufferRef.current = '';
      setTotalContent(prev => prev + chunk);
      onChunk?.(chunk, messageIdRef.current);
    }

    const finalContent = totalContent + bufferRef.current;

    setIsStreaming(false);
    setCurrentMessageId(null);
    setBuffer('');

    onComplete?.(finalContent, messageIdRef.current);
    messageIdRef.current = null;

    return finalContent;
  }, [totalContent, onChunk, onComplete]);

  /**
   * 中止流式处理
   */
  const abortStream = useCallback(() => {
    // 清除定时器
    if (flushIntervalRef.current) {
      clearInterval(flushIntervalRef.current);
      flushIntervalRef.current = null;
    }

    bufferRef.current = '';
    setIsStreaming(false);
    setCurrentMessageId(null);
    setBuffer('');
    setTotalContent('');
    messageIdRef.current = null;
  }, []);

  /**
   * 处理流式事件
   */
  const handleStreamEvent = useCallback((event) => {
    if (!event) return;

    switch (event.type) {
      case 'stream_start':
        startStream(event.messageId);
        break;

      case 'text_delta':
      case 'content_block_delta':
        if (event.text || event.delta?.text) {
          appendChunk(event.text || event.delta.text);
        }
        break;

      case 'stream_end':
      case 'message_stop':
        endStream();
        break;

      case 'error':
        abortStream();
        onError?.(event.error);
        break;

      default:
        // 其他事件类型可以扩展处理
        break;
    }
  }, [startStream, appendChunk, endStream, abortStream, onError]);

  /**
   * 清理
   */
  useEffect(() => {
    return () => {
      if (flushIntervalRef.current) {
        clearInterval(flushIntervalRef.current);
      }
    };
  }, []);

  return {
    isStreaming,
    currentMessageId,
    buffer,
    totalContent,
    startStream,
    appendChunk,
    endStream,
    abortStream,
    handleStreamEvent,
  };
}

export default useStreamingMessage;
