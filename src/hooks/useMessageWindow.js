import { useCallback, useRef } from 'react';

const MAX_MESSAGES = 1000;
const CLEANUP_THRESHOLD = 1200;

/**
 * 消息窗口限制 Hook
 * 防止消息数量过多导致性能问题
 */
export function useMessageWindow() {
  const cleanupInProgress = useRef(false);

  /**
   * 清理旧消息
   * 当消息数量超过阈值时，只保留最新的 MAX_MESSAGES 条
   */
  const cleanupOldMessages = useCallback(async (messages, setMessages, archiveCallback) => {
    if (cleanupInProgress.current) return { cleaned: false };
    if (messages.length <= CLEANUP_THRESHOLD) return { cleaned: false };

    cleanupInProgress.current = true;

    try {
      // 保留最新的 MAX_MESSAGES 条
      const toKeep = messages.slice(-MAX_MESSAGES);
      const toArchive = messages.slice(0, -MAX_MESSAGES);

      setMessages(toKeep);

      // 可选：将被移除的消息归档
      if (toArchive.length > 0 && archiveCallback) {
        await archiveCallback(toArchive);
      }

      return {
        cleaned: true,
        removed: toArchive.length,
        remaining: toKeep.length,
      };
    } finally {
      cleanupInProgress.current = false;
    }
  }, []);

  /**
   * 检查是否需要清理
   */
  const shouldCleanup = useCallback((messageCount) => {
    return messageCount > CLEANUP_THRESHOLD;
  }, []);

  /**
   * 获取配置
   */
  const getConfig = useCallback(() => ({
    maxMessages: MAX_MESSAGES,
    cleanupThreshold: CLEANUP_THRESHOLD,
  }), []);

  return {
    cleanupOldMessages,
    shouldCleanup,
    getConfig,
    isCleanupInProgress: () => cleanupInProgress.current,
  };
}

export default useMessageWindow;
