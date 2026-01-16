/**
 * Custom Hooks - 统一导出
 */

// 聊天相关
export { useChat, default as useChatDefault } from './useChat';
export { useMessages, default as useMessagesDefault } from './useMessages';
export { useStreamingMessage, default as useStreamingMessageDefault } from './useStreamingMessage';
export { useWebSocketChat, default as useWebSocketChatDefault } from './useWebSocketChat';

// 工具与权限
export { useToolPermission, default as useToolPermissionDefault } from './useToolPermission';

// 附件处理
export { useAttachments, default as useAttachmentsDefault } from './useAttachments';

// 存储
export { default as useLocalStorage } from './useLocalStorage';

// 其他
export { default as useAudioRecorder } from './useAudioRecorder';
export { default as useVersionCheck } from './useVersionCheck';
