import { useState, useCallback, useMemo } from 'react';

/**
 * 生成唯一ID
 */
function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 消息管理 Hook - 处理消息的增删改查
 * @param {Array} initialMessages - 初始消息列表
 */
export function useMessages(initialMessages = []) {
  const [messages, setMessages] = useState(initialMessages);

  /**
   * 添加消息
   */
  const addMessage = useCallback((message) => {
    const newMessage = {
      ...message,
      id: message.id || generateId(),
      timestamp: message.timestamp || Date.now(),
    };

    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  }, []);

  /**
   * 批量添加消息
   */
  const addMessages = useCallback((newMessages) => {
    const messagesWithIds = newMessages.map(msg => ({
      ...msg,
      id: msg.id || generateId(),
      timestamp: msg.timestamp || Date.now(),
    }));

    setMessages(prev => [...prev, ...messagesWithIds]);
    return messagesWithIds;
  }, []);

  /**
   * 更新消息（用于流式更新）
   */
  const updateMessage = useCallback((id, updates) => {
    setMessages(prev => prev.map(msg =>
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  }, []);

  /**
   * 追加内容到消息（流式）
   */
  const appendToMessage = useCallback((id, content) => {
    setMessages(prev => prev.map(msg =>
      msg.id === id
        ? { ...msg, content: (msg.content || '') + content }
        : msg
    ));
  }, []);

  /**
   * 根据ID获取消息
   */
  const getMessageById = useCallback((id) => {
    return messages.find(msg => msg.id === id);
  }, [messages]);

  /**
   * 获取最后一条消息
   */
  const getLastMessage = useCallback(() => {
    return messages.length > 0 ? messages[messages.length - 1] : null;
  }, [messages]);

  /**
   * 删除消息
   */
  const removeMessage = useCallback((id) => {
    setMessages(prev => prev.filter(msg => msg.id !== id));
  }, []);

  /**
   * 清空消息
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  /**
   * 替换所有消息
   */
  const replaceMessages = useCallback((newMessages) => {
    setMessages(newMessages.map(msg => ({
      ...msg,
      id: msg.id || generateId(),
      timestamp: msg.timestamp || Date.now(),
    })));
  }, []);

  /**
   * 统计信息
   */
  const stats = useMemo(() => ({
    total: messages.length,
    userMessages: messages.filter(m => m.role === 'user').length,
    assistantMessages: messages.filter(m => m.role === 'assistant').length,
    toolResults: messages.filter(m => m.type === 'tool_result').length,
  }), [messages]);

  /**
   * 获取按角色分组的消息
   */
  const messagesByRole = useMemo(() => {
    return messages.reduce((acc, msg) => {
      const role = msg.role || 'system';
      if (!acc[role]) acc[role] = [];
      acc[role].push(msg);
      return acc;
    }, {});
  }, [messages]);

  return {
    messages,
    setMessages,
    addMessage,
    addMessages,
    updateMessage,
    appendToMessage,
    getMessageById,
    getLastMessage,
    removeMessage,
    clearMessages,
    replaceMessages,
    stats,
    messagesByRole,
  };
}

export default useMessages;
