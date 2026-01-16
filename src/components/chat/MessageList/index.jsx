import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import MessageItem from './MessageItem';

/**
 * 消息列表组件
 * 显示所有聊天消息，支持自动滚动
 */
export default function MessageList({
  messages = [],
  isStreaming = false,
  showThinking = true,
  onRetry,
  onCopy,
  onEdit,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
}) {
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const isUserScrolling = useRef(false);
  const lastScrollTop = useRef(0);

  // 检测用户是否在手动滚动
  const handleScroll = useCallback((e) => {
    const container = e.target;
    const { scrollTop, scrollHeight, clientHeight } = container;

    // 如果用户向上滚动，标记为手动滚动
    if (scrollTop < lastScrollTop.current) {
      isUserScrolling.current = true;
    }

    // 如果滚动到底部附近，取消手动滚动标记
    if (scrollHeight - scrollTop - clientHeight < 100) {
      isUserScrolling.current = false;
    }

    // 如果滚动到顶部，加载更多
    if (scrollTop < 50 && hasMore && !isLoadingMore && onLoadMore) {
      onLoadMore();
    }

    lastScrollTop.current = scrollTop;
  }, [hasMore, isLoadingMore, onLoadMore]);

  // 自动滚动到底部
  const scrollToBottom = useCallback((smooth = true) => {
    if (bottomRef.current && !isUserScrolling.current) {
      bottomRef.current.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end',
      });
    }
  }, []);

  // 消息变化时自动滚动
  useEffect(() => {
    scrollToBottom();
  }, [messages.length, scrollToBottom]);

  // 流式输出时持续滚动
  useEffect(() => {
    if (isStreaming) {
      const interval = setInterval(() => {
        scrollToBottom(false);
      }, 100);
      return () => clearInterval(interval);
    }
  }, [isStreaming, scrollToBottom]);

  // 空状态
  if (messages.length === 0) {
    return <EmptyState />;
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto p-4 scroll-smooth"
      onScroll={handleScroll}
    >
      {/* 加载更多指示器 */}
      {isLoadingMore && (
        <div className="flex justify-center py-4">
          <LoadingSpinner />
        </div>
      )}

      {/* 消息列表 */}
      {messages.map((message, index) => (
        <MessageItem
          key={message.id || index}
          message={message}
          isStreaming={isStreaming}
          isLastMessage={index === messages.length - 1}
          showThinking={showThinking}
          onRetry={onRetry}
          onCopy={onCopy}
          onEdit={onEdit}
        />
      ))}

      {/* 底部锚点 */}
      <div ref={bottomRef} />
    </div>
  );
}

/**
 * 空状态组件
 */
function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-gray-500 dark:text-gray-400 p-8">
      <div className="w-16 h-16 mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium mb-2">开始新对话</h3>
      <p className="text-sm text-center max-w-sm">
        在下方输入框中输入您的问题或请求，我会尽力为您提供帮助。
      </p>
    </div>
  );
}

/**
 * 加载指示器
 */
function LoadingSpinner() {
  return (
    <div className="flex items-center gap-2 text-gray-500">
      <svg
        className="animate-spin h-4 w-4"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      <span className="text-sm">加载更多消息...</span>
    </div>
  );
}

// 导出子组件
export { default as MessageItem } from './MessageItem';
export { default as UserMessage } from './UserMessage';
export { default as AssistantMessage } from './AssistantMessage';
export { default as ToolResultMessage } from './ToolResultMessage';
export { default as ThinkingBlock } from './ThinkingBlock';
export { default as SystemMessage } from './SystemMessage';
