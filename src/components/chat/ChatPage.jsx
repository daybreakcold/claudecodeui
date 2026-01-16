import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChatProvider, useChatState, useChatActions } from '../../contexts/ChatContext';
import { useWebSocket } from '../../contexts/WebSocketContext';
import MessageList from './MessageList';
import InputArea from './InputArea';
import SessionHeader from './SessionHeader';
import ToolPanel from './ToolPanel';
import { useWebSocketChat } from '../../hooks/useWebSocketChat';

/**
 * 聊天页面内容组件
 */
function ChatPageContent() {
  const { projectId, sessionId } = useParams();
  const navigate = useNavigate();
  const [showToolPanel, setShowToolPanel] = useState(false);

  // 获取 Context 状态和 actions
  const state = useChatState();
  const actions = useChatActions();
  const { messages, streaming, ui, permissions, session } = state;

  // 获取 WebSocket 连接
  const { ws, isConnected } = useWebSocket() || {};

  // WebSocket 消息处理
  useWebSocketChat({
    ws,
    onMessage: (data) => {
      if (data.message) {
        actions.addMessage(data.message);
      }
    },
    onStreamStart: (data) => {
      const messageId = data.messageId || crypto.randomUUID?.() || Date.now().toString();
      actions.addMessage({
        id: messageId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      });
      actions.startStreaming(messageId);
    },
    onStreamChunk: (data) => {
      if (streaming.currentMessageId && data.text) {
        actions.appendToMessage(streaming.currentMessageId, data.text);
      }
    },
    onStreamEnd: () => {
      actions.stopStreaming();
    },
    onToolUse: (data) => {
      actions.addToolUse(data);
      actions.addMessage({
        type: 'tool_use',
        role: 'assistant',
        toolName: data.toolName,
        input: data.input,
        toolUseId: data.toolUseId,
        timestamp: Date.now(),
      });
    },
    onToolResult: (data) => {
      actions.updateToolResult(data.toolUseId, data.result);
      actions.addMessage({
        type: 'tool_result',
        toolName: data.toolName,
        toolUseId: data.toolUseId,
        result: data.result,
        isError: data.isError,
        timestamp: Date.now(),
      });
    },
    onPermissionRequest: (data) => {
      actions.addPermissionRequest(data);
      setShowToolPanel(true);
    },
    onThinking: (data) => {
      actions.addMessage({
        type: 'thinking',
        content: data.content || data.thinking,
        timestamp: Date.now(),
      });
    },
    onError: (data) => {
      actions.setError(data.error || data.message);
      actions.stopStreaming();
    },
  });

  // 加载历史消息
  useEffect(() => {
    if (sessionId) {
      loadHistory(sessionId).then(messages => {
        if (messages.length > 0) {
          actions.setMessages(messages);
        }
      });
    }
  }, [sessionId, actions]);

  // 发送消息
  const handleSend = useCallback(({ content, attachments }) => {
    // 添加用户消息
    actions.addMessage({
      role: 'user',
      content,
      attachments,
    });

    // 清空输入
    actions.setInputValue('');
    actions.clearAttachments();

    // 发送到服务器
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'chat',
        content,
        attachments,
        sessionId,
        projectId,
      }));
    }
  }, [ws, sessionId, projectId, actions]);

  // 中止
  const handleAbort = useCallback(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'abort', sessionId }));
    }
    actions.stopStreaming();
  }, [ws, sessionId, actions]);

  // 重试
  const handleRetry = useCallback((message) => {
    // 找到这条消息之前的最后一条用户消息
    const messageIndex = messages.items.findIndex(m => m.id === message.id);
    if (messageIndex > 0) {
      const prevUserMessage = messages.items
        .slice(0, messageIndex)
        .reverse()
        .find(m => m.role === 'user');

      if (prevUserMessage) {
        handleSend({ content: prevUserMessage.content, attachments: [] });
      }
    }
  }, [messages.items, handleSend]);

  // 新建会话
  const handleNewSession = useCallback(() => {
    actions.clearMessages();
    actions.clearSession();
    navigate(`/chat/${projectId}`);
  }, [actions, navigate, projectId]);

  // 清空会话
  const handleClearSession = useCallback(() => {
    if (window.confirm('确定要清空当前会话吗？')) {
      actions.clearMessages();
    }
  }, [actions]);

  // 权限操作
  const handleApprovePermission = useCallback((requestId) => {
    actions.resolvePermissionRequest(requestId, true, 'User approved');
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'tool-permission-response',
        requestId,
        approved: true,
      }));
    }
  }, [actions, ws]);

  const handleDenyPermission = useCallback((requestId) => {
    actions.resolvePermissionRequest(requestId, false, 'User denied');
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'tool-permission-response',
        requestId,
        approved: false,
      }));
    }
  }, [actions, ws]);

  const handleApproveAll = useCallback(() => {
    const pending = Array.from(permissions.pending.keys());
    pending.forEach(requestId => handleApprovePermission(requestId));
  }, [permissions.pending, handleApprovePermission]);

  const handleDenyAll = useCallback(() => {
    const pending = Array.from(permissions.pending.keys());
    pending.forEach(requestId => handleDenyPermission(requestId));
  }, [permissions.pending, handleDenyPermission]);

  // 获取待处理权限列表
  const pendingRequestsList = Array.from(permissions.pending.values());

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-950">
      {/* 头部 */}
      <SessionHeader
        projectName={session.projectPath?.split('/').pop()}
        sessionId={sessionId}
        agentType={session.agentType}
        model={session.model}
        isConnected={isConnected}
        onNewSession={handleNewSession}
        onClearSession={handleClearSession}
        onOpenSettings={() => navigate('/settings')}
      />

      {/* 主内容区 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 消息区域 */}
        <div className="flex-1 flex flex-col">
          <MessageList
            messages={messages.items}
            isStreaming={streaming.isStreaming}
            showThinking={ui.showThinking}
            onRetry={handleRetry}
          />

          <InputArea
            value={ui.inputValue}
            onChange={actions.setInputValue}
            onSend={handleSend}
            onAbort={handleAbort}
            attachments={ui.attachments}
            onAddAttachment={actions.addAttachment}
            onRemoveAttachment={actions.removeAttachment}
            isStreaming={streaming.isStreaming}
            disabled={!isConnected}
          />
        </div>

        {/* 工具面板 */}
        <ToolPanel
          isOpen={showToolPanel}
          onClose={() => setShowToolPanel(false)}
          pendingRequests={pendingRequestsList}
          permissionHistory={permissions.history}
          onApprove={handleApprovePermission}
          onDeny={handleDenyPermission}
          onApproveAll={handleApproveAll}
          onDenyAll={handleDenyAll}
        />
      </div>

      {/* 权限请求浮动提示 */}
      {pendingRequestsList.length > 0 && !showToolPanel && (
        <button
          onClick={() => setShowToolPanel(true)}
          className="fixed bottom-24 right-4 px-4 py-2 bg-yellow-500 text-white rounded-full shadow-lg flex items-center gap-2 hover:bg-yellow-600 transition-colors"
        >
          <span className="w-6 h-6 bg-white text-yellow-500 rounded-full flex items-center justify-center font-bold text-sm">
            {pendingRequestsList.length}
          </span>
          <span>待处理权限请求</span>
        </button>
      )}
    </div>
  );
}

/**
 * 聊天页面 - 带 Provider 的包装
 */
export default function ChatPage() {
  const { projectId, sessionId } = useParams();

  return (
    <ChatProvider initialSession={{ projectId, sessionId }}>
      <ChatPageContent />
    </ChatProvider>
  );
}

/**
 * 加载历史消息
 */
async function loadHistory(sessionId) {
  try {
    const response = await fetch(`/api/sessions/${sessionId}/messages`);
    if (!response.ok) {
      throw new Error('Failed to load history');
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to load history:', error);
    return [];
  }
}
