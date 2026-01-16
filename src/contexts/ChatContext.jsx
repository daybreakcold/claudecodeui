import React, { createContext, useContext, useReducer, useMemo, useCallback } from 'react';

// ============ Action Types ============

export const ActionTypes = {
  // Session actions
  SET_SESSION: 'SET_SESSION',
  CLEAR_SESSION: 'CLEAR_SESSION',
  SET_AGENT_TYPE: 'SET_AGENT_TYPE',

  // Message actions
  SET_MESSAGES: 'SET_MESSAGES',
  ADD_MESSAGE: 'ADD_MESSAGE',
  ADD_MESSAGES: 'ADD_MESSAGES',
  UPDATE_MESSAGE: 'UPDATE_MESSAGE',
  APPEND_TO_MESSAGE: 'APPEND_TO_MESSAGE',
  REMOVE_MESSAGE: 'REMOVE_MESSAGE',
  CLEAR_MESSAGES: 'CLEAR_MESSAGES',
  SET_MESSAGES_LOADING: 'SET_MESSAGES_LOADING',
  SET_MESSAGES_ERROR: 'SET_MESSAGES_ERROR',

  // Streaming actions
  START_STREAMING: 'START_STREAMING',
  STOP_STREAMING: 'STOP_STREAMING',
  UPDATE_STREAM_BUFFER: 'UPDATE_STREAM_BUFFER',

  // UI actions
  SET_INPUT_VALUE: 'SET_INPUT_VALUE',
  SET_COMPOSING: 'SET_COMPOSING',
  TOGGLE_TOOL_PANEL: 'TOGGLE_TOOL_PANEL',
  SET_SIDEBAR_WIDTH: 'SET_SIDEBAR_WIDTH',
  ADD_ATTACHMENT: 'ADD_ATTACHMENT',
  REMOVE_ATTACHMENT: 'REMOVE_ATTACHMENT',
  CLEAR_ATTACHMENTS: 'CLEAR_ATTACHMENTS',
  SET_SHOW_THINKING: 'SET_SHOW_THINKING',

  // Permission actions
  ADD_PERMISSION_REQUEST: 'ADD_PERMISSION_REQUEST',
  RESOLVE_PERMISSION_REQUEST: 'RESOLVE_PERMISSION_REQUEST',
  CLEAR_PERMISSION_HISTORY: 'CLEAR_PERMISSION_HISTORY',

  // Tool actions
  ADD_TOOL_USE: 'ADD_TOOL_USE',
  UPDATE_TOOL_RESULT: 'UPDATE_TOOL_RESULT',

  // Error actions
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
};

// ============ Initial State ============

const initialState = {
  // 会话状态
  session: {
    id: null,
    projectPath: null,
    agentType: 'claude', // 'claude' | 'codex' | 'cursor'
    isActive: false,
    model: null,
  },

  // 消息状态
  messages: {
    items: [],
    isLoading: false,
    error: null,
    hasMore: true,
  },

  // 流式状态
  streaming: {
    isStreaming: false,
    currentMessageId: null,
    buffer: '',
  },

  // UI 状态
  ui: {
    inputValue: '',
    isComposing: false,
    showToolPanel: false,
    sidebarWidth: 300,
    attachments: [],
    showThinking: true,
  },

  // 权限状态
  permissions: {
    pending: new Map(),
    history: [],
  },

  // 工具状态
  tools: {
    activeTools: new Map(), // toolUseId -> tool info
    results: new Map(), // toolUseId -> result
  },

  // 错误状态
  error: null,
};

// ============ Helper Functions ============

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============ Reducer ============

function chatReducer(state, action) {
  switch (action.type) {
    // ======== Session Reducers ========
    case ActionTypes.SET_SESSION:
      return {
        ...state,
        session: { ...state.session, ...action.payload },
      };

    case ActionTypes.CLEAR_SESSION:
      return {
        ...state,
        session: initialState.session,
        messages: initialState.messages,
        streaming: initialState.streaming,
      };

    case ActionTypes.SET_AGENT_TYPE:
      return {
        ...state,
        session: { ...state.session, agentType: action.payload },
      };

    // ======== Message Reducers ========
    case ActionTypes.SET_MESSAGES:
      return {
        ...state,
        messages: { ...state.messages, items: action.payload, isLoading: false },
      };

    case ActionTypes.ADD_MESSAGE: {
      const newMessage = {
        ...action.payload,
        id: action.payload.id || generateId(),
        timestamp: action.payload.timestamp || Date.now(),
      };
      return {
        ...state,
        messages: {
          ...state.messages,
          items: [...state.messages.items, newMessage],
        },
      };
    }

    case ActionTypes.ADD_MESSAGES: {
      const newMessages = action.payload.map(msg => ({
        ...msg,
        id: msg.id || generateId(),
        timestamp: msg.timestamp || Date.now(),
      }));
      return {
        ...state,
        messages: {
          ...state.messages,
          items: [...state.messages.items, ...newMessages],
        },
      };
    }

    case ActionTypes.UPDATE_MESSAGE:
      return {
        ...state,
        messages: {
          ...state.messages,
          items: state.messages.items.map(msg =>
            msg.id === action.payload.id
              ? { ...msg, ...action.payload.updates }
              : msg
          ),
        },
      };

    case ActionTypes.APPEND_TO_MESSAGE:
      return {
        ...state,
        messages: {
          ...state.messages,
          items: state.messages.items.map(msg =>
            msg.id === action.payload.id
              ? { ...msg, content: (msg.content || '') + action.payload.content }
              : msg
          ),
        },
      };

    case ActionTypes.REMOVE_MESSAGE:
      return {
        ...state,
        messages: {
          ...state.messages,
          items: state.messages.items.filter(msg => msg.id !== action.payload),
        },
      };

    case ActionTypes.CLEAR_MESSAGES:
      return {
        ...state,
        messages: { ...initialState.messages },
      };

    case ActionTypes.SET_MESSAGES_LOADING:
      return {
        ...state,
        messages: { ...state.messages, isLoading: action.payload },
      };

    case ActionTypes.SET_MESSAGES_ERROR:
      return {
        ...state,
        messages: { ...state.messages, error: action.payload, isLoading: false },
      };

    // ======== Streaming Reducers ========
    case ActionTypes.START_STREAMING:
      return {
        ...state,
        streaming: {
          isStreaming: true,
          currentMessageId: action.payload.messageId,
          buffer: '',
        },
      };

    case ActionTypes.STOP_STREAMING:
      return {
        ...state,
        streaming: initialState.streaming,
      };

    case ActionTypes.UPDATE_STREAM_BUFFER:
      return {
        ...state,
        streaming: {
          ...state.streaming,
          buffer: state.streaming.buffer + action.payload,
        },
      };

    // ======== UI Reducers ========
    case ActionTypes.SET_INPUT_VALUE:
      return {
        ...state,
        ui: { ...state.ui, inputValue: action.payload },
      };

    case ActionTypes.SET_COMPOSING:
      return {
        ...state,
        ui: { ...state.ui, isComposing: action.payload },
      };

    case ActionTypes.TOGGLE_TOOL_PANEL:
      return {
        ...state,
        ui: { ...state.ui, showToolPanel: !state.ui.showToolPanel },
      };

    case ActionTypes.SET_SIDEBAR_WIDTH:
      return {
        ...state,
        ui: { ...state.ui, sidebarWidth: action.payload },
      };

    case ActionTypes.ADD_ATTACHMENT:
      return {
        ...state,
        ui: {
          ...state.ui,
          attachments: [...state.ui.attachments, action.payload],
        },
      };

    case ActionTypes.REMOVE_ATTACHMENT:
      return {
        ...state,
        ui: {
          ...state.ui,
          attachments: state.ui.attachments.filter(
            (_, index) => index !== action.payload
          ),
        },
      };

    case ActionTypes.CLEAR_ATTACHMENTS:
      return {
        ...state,
        ui: { ...state.ui, attachments: [] },
      };

    case ActionTypes.SET_SHOW_THINKING:
      return {
        ...state,
        ui: { ...state.ui, showThinking: action.payload },
      };

    // ======== Permission Reducers ========
    case ActionTypes.ADD_PERMISSION_REQUEST: {
      const newPending = new Map(state.permissions.pending);
      newPending.set(action.payload.requestId, {
        ...action.payload,
        timestamp: Date.now(),
      });
      return {
        ...state,
        permissions: { ...state.permissions, pending: newPending },
      };
    }

    case ActionTypes.RESOLVE_PERMISSION_REQUEST: {
      const updatedPending = new Map(state.permissions.pending);
      const resolved = updatedPending.get(action.payload.requestId);
      updatedPending.delete(action.payload.requestId);
      return {
        ...state,
        permissions: {
          pending: updatedPending,
          history: resolved
            ? [...state.permissions.history, {
                ...resolved,
                approved: action.payload.approved,
                reason: action.payload.reason,
                resolvedAt: Date.now(),
              }]
            : state.permissions.history,
        },
      };
    }

    case ActionTypes.CLEAR_PERMISSION_HISTORY:
      return {
        ...state,
        permissions: { ...state.permissions, history: [] },
      };

    // ======== Tool Reducers ========
    case ActionTypes.ADD_TOOL_USE: {
      const newActiveTools = new Map(state.tools.activeTools);
      newActiveTools.set(action.payload.toolUseId, action.payload);
      return {
        ...state,
        tools: { ...state.tools, activeTools: newActiveTools },
      };
    }

    case ActionTypes.UPDATE_TOOL_RESULT: {
      const newResults = new Map(state.tools.results);
      newResults.set(action.payload.toolUseId, action.payload.result);
      const newActiveTools = new Map(state.tools.activeTools);
      newActiveTools.delete(action.payload.toolUseId);
      return {
        ...state,
        tools: {
          activeTools: newActiveTools,
          results: newResults,
        },
      };
    }

    // ======== Error Reducers ========
    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
      };

    case ActionTypes.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
}

// ============ Context ============

const ChatStateContext = createContext(null);
const ChatDispatchContext = createContext(null);

// ============ Provider ============

export function ChatProvider({ children, initialSession = {} }) {
  const [state, dispatch] = useReducer(chatReducer, {
    ...initialState,
    session: { ...initialState.session, ...initialSession },
  });

  // ======== Action Creators ========
  const actions = useMemo(() => ({
    // Session actions
    setSession: (session) => dispatch({
      type: ActionTypes.SET_SESSION,
      payload: session
    }),
    clearSession: () => dispatch({ type: ActionTypes.CLEAR_SESSION }),
    setAgentType: (agentType) => dispatch({
      type: ActionTypes.SET_AGENT_TYPE,
      payload: agentType
    }),

    // Message actions
    setMessages: (messages) => dispatch({
      type: ActionTypes.SET_MESSAGES,
      payload: messages
    }),
    addMessage: (message) => dispatch({
      type: ActionTypes.ADD_MESSAGE,
      payload: message
    }),
    addMessages: (messages) => dispatch({
      type: ActionTypes.ADD_MESSAGES,
      payload: messages
    }),
    updateMessage: (id, updates) => dispatch({
      type: ActionTypes.UPDATE_MESSAGE,
      payload: { id, updates }
    }),
    appendToMessage: (id, content) => dispatch({
      type: ActionTypes.APPEND_TO_MESSAGE,
      payload: { id, content }
    }),
    removeMessage: (id) => dispatch({
      type: ActionTypes.REMOVE_MESSAGE,
      payload: id
    }),
    clearMessages: () => dispatch({ type: ActionTypes.CLEAR_MESSAGES }),
    setMessagesLoading: (loading) => dispatch({
      type: ActionTypes.SET_MESSAGES_LOADING,
      payload: loading
    }),
    setMessagesError: (error) => dispatch({
      type: ActionTypes.SET_MESSAGES_ERROR,
      payload: error
    }),

    // Streaming actions
    startStreaming: (messageId) => dispatch({
      type: ActionTypes.START_STREAMING,
      payload: { messageId }
    }),
    stopStreaming: () => dispatch({ type: ActionTypes.STOP_STREAMING }),
    updateStreamBuffer: (content) => dispatch({
      type: ActionTypes.UPDATE_STREAM_BUFFER,
      payload: content
    }),

    // UI actions
    setInputValue: (value) => dispatch({
      type: ActionTypes.SET_INPUT_VALUE,
      payload: value
    }),
    setComposing: (composing) => dispatch({
      type: ActionTypes.SET_COMPOSING,
      payload: composing
    }),
    toggleToolPanel: () => dispatch({ type: ActionTypes.TOGGLE_TOOL_PANEL }),
    setSidebarWidth: (width) => dispatch({
      type: ActionTypes.SET_SIDEBAR_WIDTH,
      payload: width
    }),
    addAttachment: (attachment) => dispatch({
      type: ActionTypes.ADD_ATTACHMENT,
      payload: attachment
    }),
    removeAttachment: (index) => dispatch({
      type: ActionTypes.REMOVE_ATTACHMENT,
      payload: index
    }),
    clearAttachments: () => dispatch({ type: ActionTypes.CLEAR_ATTACHMENTS }),
    setShowThinking: (show) => dispatch({
      type: ActionTypes.SET_SHOW_THINKING,
      payload: show
    }),

    // Permission actions
    addPermissionRequest: (request) => dispatch({
      type: ActionTypes.ADD_PERMISSION_REQUEST,
      payload: request
    }),
    resolvePermissionRequest: (requestId, approved, reason) => dispatch({
      type: ActionTypes.RESOLVE_PERMISSION_REQUEST,
      payload: { requestId, approved, reason }
    }),
    clearPermissionHistory: () => dispatch({ type: ActionTypes.CLEAR_PERMISSION_HISTORY }),

    // Tool actions
    addToolUse: (toolUse) => dispatch({
      type: ActionTypes.ADD_TOOL_USE,
      payload: toolUse
    }),
    updateToolResult: (toolUseId, result) => dispatch({
      type: ActionTypes.UPDATE_TOOL_RESULT,
      payload: { toolUseId, result }
    }),

    // Error actions
    setError: (error) => dispatch({
      type: ActionTypes.SET_ERROR,
      payload: error
    }),
    clearError: () => dispatch({ type: ActionTypes.CLEAR_ERROR }),
  }), []);

  return (
    <ChatStateContext.Provider value={state}>
      <ChatDispatchContext.Provider value={actions}>
        {children}
      </ChatDispatchContext.Provider>
    </ChatStateContext.Provider>
  );
}

// ============ Hooks ============

/**
 * 获取完整的 Chat 状态
 */
export function useChatState() {
  const context = useContext(ChatStateContext);
  if (!context) {
    throw new Error('useChatState must be used within ChatProvider');
  }
  return context;
}

/**
 * 获取 Chat actions
 */
export function useChatActions() {
  const context = useContext(ChatDispatchContext);
  if (!context) {
    throw new Error('useChatActions must be used within ChatProvider');
  }
  return context;
}

/**
 * 便捷 hook - 同时获取 state 和 actions
 */
export function useChat() {
  const state = useChatState();
  const actions = useChatActions();
  return { ...state, ...actions };
}

// ============ Selector Hooks ============

/**
 * 获取会话状态
 */
export function useSession() {
  const { session } = useChatState();
  const { setSession, clearSession, setAgentType } = useChatActions();
  return { ...session, setSession, clearSession, setAgentType };
}

/**
 * 获取消息状态
 */
export function useMessages() {
  const { messages } = useChatState();
  const {
    setMessages,
    addMessage,
    addMessages,
    updateMessage,
    appendToMessage,
    removeMessage,
    clearMessages,
    setMessagesLoading,
    setMessagesError,
  } = useChatActions();

  return {
    ...messages,
    setMessages,
    addMessage,
    addMessages,
    updateMessage,
    appendToMessage,
    removeMessage,
    clearMessages,
    setMessagesLoading,
    setMessagesError,
  };
}

/**
 * 获取流式状态
 */
export function useStreaming() {
  const { streaming } = useChatState();
  const { startStreaming, stopStreaming, updateStreamBuffer } = useChatActions();
  return { ...streaming, startStreaming, stopStreaming, updateStreamBuffer };
}

/**
 * 获取 UI 状态
 */
export function useChatUI() {
  const { ui } = useChatState();
  const {
    setInputValue,
    setComposing,
    toggleToolPanel,
    setSidebarWidth,
    addAttachment,
    removeAttachment,
    clearAttachments,
    setShowThinking,
  } = useChatActions();

  return {
    ...ui,
    setInputValue,
    setComposing,
    toggleToolPanel,
    setSidebarWidth,
    addAttachment,
    removeAttachment,
    clearAttachments,
    setShowThinking,
  };
}

/**
 * 获取权限状态
 */
export function usePermissions() {
  const { permissions } = useChatState();
  const { addPermissionRequest, resolvePermissionRequest, clearPermissionHistory } = useChatActions();

  const pendingList = useMemo(() =>
    Array.from(permissions.pending.values()),
    [permissions.pending]
  );

  return {
    ...permissions,
    pendingList,
    hasPending: permissions.pending.size > 0,
    pendingCount: permissions.pending.size,
    addPermissionRequest,
    resolvePermissionRequest,
    clearPermissionHistory,
  };
}

/**
 * 获取工具状态
 */
export function useTools() {
  const { tools } = useChatState();
  const { addToolUse, updateToolResult } = useChatActions();

  const activeToolsList = useMemo(() =>
    Array.from(tools.activeTools.values()),
    [tools.activeTools]
  );

  return {
    ...tools,
    activeToolsList,
    hasActiveTools: tools.activeTools.size > 0,
    addToolUse,
    updateToolResult,
  };
}

/**
 * 获取错误状态
 */
export function useError() {
  const { error } = useChatState();
  const { setError, clearError } = useChatActions();
  return { error, setError, clearError };
}

export default ChatProvider;
