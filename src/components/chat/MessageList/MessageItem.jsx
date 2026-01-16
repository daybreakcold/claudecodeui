import React, { memo } from 'react';
import UserMessage from './UserMessage';
import AssistantMessage from './AssistantMessage';
import ToolResultMessage from './ToolResultMessage';
import ThinkingBlock from './ThinkingBlock';
import SystemMessage from './SystemMessage';

/**
 * 单条消息组件
 * 根据消息类型渲染不同的消息组件
 */
const MessageItem = memo(function MessageItem({
  message,
  isStreaming = false,
  isLastMessage = false,
  onRetry,
  onCopy,
  onEdit,
  showThinking = true,
}) {
  const { type, role } = message;

  // 思考块
  if (type === 'thinking') {
    if (!showThinking) return null;
    return <ThinkingBlock content={message.content} isStreaming={isStreaming} />;
  }

  // 工具结果
  if (type === 'tool_result' || type === 'tool-result') {
    return <ToolResultMessage message={message} />;
  }

  // 系统消息
  if (role === 'system') {
    return <SystemMessage message={message} />;
  }

  // 用户消息
  if (role === 'user') {
    return (
      <UserMessage
        message={message}
        onEdit={onEdit}
      />
    );
  }

  // AI助手消息
  if (role === 'assistant') {
    return (
      <AssistantMessage
        message={message}
        isStreaming={isStreaming && isLastMessage}
        onRetry={onRetry}
        onCopy={onCopy}
      />
    );
  }

  // 未知类型
  return null;
}, (prevProps, nextProps) => {
  // 自定义比较函数，优化重渲染
  return (
    prevProps.message.id === nextProps.message.id &&
    prevProps.message.content === nextProps.message.content &&
    prevProps.message.timestamp === nextProps.message.timestamp &&
    prevProps.isStreaming === nextProps.isStreaming &&
    prevProps.isLastMessage === nextProps.isLastMessage &&
    prevProps.showThinking === nextProps.showThinking
  );
});

export default MessageItem;
