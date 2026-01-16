# Claude Code UI 重构计划

> 版本: v1.13.6 → v2.0.0
> 创建日期: 2026-01-16
> 预计范围: 前端架构重构 + 后端优化 + 性能提升

---

## 目录

1. [项目现状分析](#1-项目现状分析)
2. [重构目标](#2-重构目标)
3. [重构原则](#3-重构原则)
4. [分阶段实施计划](#4-分阶段实施计划)
5. [详细任务清单](#5-详细任务清单)
6. [风险评估与缓解](#6-风险评估与缓解)
7. [测试策略](#7-测试策略)
8. [回滚方案](#8-回滚方案)

---

## 1. 项目现状分析

### 1.1 代码规模统计

| 文件 | 行数 | 问题级别 |
|------|------|----------|
| `src/components/ChatInterface.jsx` | 5,494 | 🔴 严重 |
| `src/components/Settings.jsx` | 1,966 | 🟡 中等 |
| `server/projects.js` | 1,604 | 🟡 中等 |
| `server/claude-sdk.js` | 721 | 🟢 良好 |
| `server/openai-codex.js` | 389 | 🟢 良好 |

### 1.2 核心问题识别

#### 🔴 P0 - 严重问题（必须修复）

1. **ChatInterface.jsx 巨型组件**
   - 66+ useState 变量
   - 25+ useEffect hooks
   - 内嵌 MessageComponent (1,240行)
   - 所有聊天逻辑混合在一起

2. **内存泄漏风险**
   - WebSocket 连接未正确清理
   - PTY 终端进程可能成为僵尸进程
   - 事件监听器未在 unmount 时移除
   - AbortController 未正确管理

3. **React 渲染性能**
   - 使用 index 作为列表 key
   - 缺少 React.memo 优化
   - 状态变化导致全组件重渲染

#### 🟡 P1 - 中等问题（应该修复）

4. **localStorage 冗余存储**
   - 消息同时存储在 JSONL 和 localStorage
   - 可能触及 5MB 限制
   - 数据不一致风险

5. **JSONL 查询性能 O(n)**
   - 每次加载需扫描整个文件
   - 无分页机制
   - 长对话性能退化

6. **SDK 代码重复**
   - claude-sdk.js 和 openai-codex.js 模式相似
   - 缺少统一抽象层

#### 🟢 P2 - 可优化项（建议修复）

7. **缺少类型安全**
   - 纯 JavaScript，无 TypeScript
   - PropTypes 使用不完整

8. **测试覆盖率低**
   - 缺少单元测试
   - 无集成测试
   - 无 E2E 测试

---

## 2. 重构目标

### 2.1 量化目标

| 指标 | 当前值 | 目标值 |
|------|--------|--------|
| ChatInterface.jsx 行数 | 5,494 | < 500 |
| 最大组件行数 | 5,494 | < 400 |
| useState 变量数/组件 | 66 | < 10 |
| 首屏加载时间 | ~3s | < 1.5s |
| 内存泄漏 | 存在 | 0 |
| 测试覆盖率 | 0% | > 60% |

### 2.2 架构目标

```
Before (v1.13.6):
┌─────────────────────────────────────────┐
│          ChatInterface.jsx              │
│  ┌─────────────────────────────────┐   │
│  │  66 useState + 25 useEffect     │   │
│  │  MessageComponent (1,240行)      │   │
│  │  ToolPermissionUI               │   │
│  │  InputArea                      │   │
│  │  AttachmentHandler              │   │
│  │  ...所有逻辑混合...              │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘

After (v2.0.0):
┌─────────────────────────────────────────┐
│              ChatPage.jsx               │
│  ┌──────────┐ ┌──────────┐ ┌─────────┐ │
│  │MessageList│ │InputArea │ │ToolPanel│ │
│  └──────────┘ └──────────┘ └─────────┘ │
└─────────────────────────────────────────┘
         ↓              ↓           ↓
┌─────────────────────────────────────────┐
│           ChatContext (状态管理)         │
│  - messages      - session              │
│  - streaming     - permissions          │
└─────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────┐
│           Custom Hooks Layer            │
│  useChat │ useMessages │ useWebSocket   │
└─────────────────────────────────────────┘
```

---

## 3. 重构原则

### 3.1 代码原则

1. **单一职责**: 每个组件/函数只做一件事
2. **关注点分离**: UI、状态、业务逻辑分离
3. **向后兼容**: 保持 API 接口不变
4. **渐进式重构**: 小步迭代，每步可验证

### 3.2 技术选型

| 领域 | 当前方案 | 重构方案 | 原因 |
|------|----------|----------|------|
| 状态管理 | useState | Context + useReducer | 减少 prop drilling |
| 数据缓存 | localStorage | IndexedDB (Dexie.js) | 支持大数据量 |
| 类型检查 | PropTypes | TypeScript (可选) | 更强类型安全 |
| 测试框架 | 无 | Vitest + Testing Library | Vite 原生支持 |

---

## 4. 分阶段实施计划

### 阶段概览

```
Phase 1 (基础设施)     Phase 2 (状态分离)     Phase 3 (组件拆分)
    ↓                      ↓                      ↓
┌─────────┐           ┌─────────┐           ┌─────────┐
│ Hooks   │    →      │ Context │    →      │ UI组件  │
│ 测试框架 │           │ Reducer │           │ 拆分    │
└─────────┘           └─────────┘           └─────────┘
    ↓                      ↓                      ↓
Phase 4 (存储优化)     Phase 5 (后端重构)     Phase 6 (性能调优)
    ↓                      ↓                      ↓
┌─────────┐           ┌─────────┐           ┌─────────┐
│IndexedDB│    →      │ SDK抽象 │    →      │ 虚拟列表│
│ 分页加载 │           │ 统一API │           │ 懒加载  │
└─────────┘           └─────────┘           └─────────┘
```

---

### Phase 1: 基础设施搭建 (P0)

**目标**: 建立重构所需的基础设施，不改变现有功能

**时间点**: 第一阶段

#### 任务清单

```
□ 1.1 创建自定义 Hooks
    ├── src/hooks/useChat.js           # 聊天核心逻辑
    ├── src/hooks/useMessages.js       # 消息管理
    ├── src/hooks/useWebSocketChat.js  # WebSocket 聊天专用
    ├── src/hooks/useToolPermission.js # 工具权限管理
    ├── src/hooks/useAttachments.js    # 附件处理
    └── src/hooks/useStreamingMessage.js # 流式消息处理

□ 1.2 设置测试框架
    ├── 安装 Vitest + @testing-library/react
    ├── 配置 vitest.config.js
    ├── 创建测试工具函数 test/utils.js
    └── 为新 hooks 编写测试

□ 1.3 添加 ESLint 规则
    ├── eslint-plugin-react-hooks (exhaustive-deps)
    ├── 配置 max-lines 规则 (400行警告)
    └── 配置 complexity 规则
```

#### 详细实现

##### 1.1.1 useChat.js

```javascript
// src/hooks/useChat.js
import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * 聊天核心 Hook - 管理聊天会话的生命周期
 */
export function useChat({ projectPath, sessionId, onError }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  // 开始新对话
  const startChat = useCallback(async (message, options = {}) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setIsLoading(true);
    setError(null);

    try {
      // 实现聊天逻辑
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err);
        onError?.(err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [projectPath, sessionId, onError]);

  // 中止当前对话
  const abortChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  // 清理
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
  };
}
```

##### 1.1.2 useMessages.js

```javascript
// src/hooks/useMessages.js
import { useState, useCallback, useMemo } from 'react';

/**
 * 消息管理 Hook - 处理消息的增删改查
 */
export function useMessages(initialMessages = []) {
  const [messages, setMessages] = useState(initialMessages);

  // 添加消息
  const addMessage = useCallback((message) => {
    setMessages(prev => [...prev, {
      ...message,
      id: message.id || crypto.randomUUID(),
      timestamp: message.timestamp || Date.now(),
    }]);
  }, []);

  // 更新消息（用于流式更新）
  const updateMessage = useCallback((id, updates) => {
    setMessages(prev => prev.map(msg =>
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  }, []);

  // 追加内容到消息（流式）
  const appendToMessage = useCallback((id, content) => {
    setMessages(prev => prev.map(msg =>
      msg.id === id
        ? { ...msg, content: (msg.content || '') + content }
        : msg
    ));
  }, []);

  // 删除消息
  const removeMessage = useCallback((id) => {
    setMessages(prev => prev.filter(msg => msg.id !== id));
  }, []);

  // 清空消息
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // 统计信息
  const stats = useMemo(() => ({
    total: messages.length,
    userMessages: messages.filter(m => m.role === 'user').length,
    assistantMessages: messages.filter(m => m.role === 'assistant').length,
  }), [messages]);

  return {
    messages,
    setMessages,
    addMessage,
    updateMessage,
    appendToMessage,
    removeMessage,
    clearMessages,
    stats,
  };
}
```

##### 1.1.3 useToolPermission.js

```javascript
// src/hooks/useToolPermission.js
import { useState, useCallback, useEffect, useRef } from 'react';

/**
 * 工具权限管理 Hook
 */
export function useToolPermission({ ws, onPermissionRequest }) {
  const [pendingRequests, setPendingRequests] = useState(new Map());
  const timeoutRefs = useRef(new Map());

  // 处理权限请求
  const handlePermissionRequest = useCallback((request) => {
    const { requestId, toolName, input } = request;

    setPendingRequests(prev => new Map(prev).set(requestId, {
      toolName,
      input,
      timestamp: Date.now(),
    }));

    onPermissionRequest?.(request);

    // 设置超时（55秒）
    const timeoutId = setTimeout(() => {
      respondToPermission(requestId, false, 'Timeout');
    }, 55000);

    timeoutRefs.current.set(requestId, timeoutId);
  }, [onPermissionRequest]);

  // 响应权限请求
  const respondToPermission = useCallback((requestId, approved, reason = '') => {
    // 清除超时
    const timeoutId = timeoutRefs.current.get(requestId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutRefs.current.delete(requestId);
    }

    // 移除待处理请求
    setPendingRequests(prev => {
      const next = new Map(prev);
      next.delete(requestId);
      return next;
    });

    // 发送响应
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'tool-permission-response',
        requestId,
        approved,
        reason,
      }));
    }
  }, [ws]);

  // 清理
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(clearTimeout);
      timeoutRefs.current.clear();
    };
  }, []);

  return {
    pendingRequests,
    handlePermissionRequest,
    respondToPermission,
    hasPendingRequests: pendingRequests.size > 0,
  };
}
```

##### 1.2 测试框架配置

```javascript
// vitest.config.js
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'test/'],
    },
  },
});

// test/setup.js
import '@testing-library/jest-dom';

// test/hooks/useMessages.test.js
import { renderHook, act } from '@testing-library/react';
import { useMessages } from '../../src/hooks/useMessages';

describe('useMessages', () => {
  it('should add message correctly', () => {
    const { result } = renderHook(() => useMessages());

    act(() => {
      result.current.addMessage({ role: 'user', content: 'Hello' });
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].content).toBe('Hello');
  });

  it('should update message correctly', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'Hello' }
    ]));

    act(() => {
      result.current.updateMessage('1', { content: 'Updated' });
    });

    expect(result.current.messages[0].content).toBe('Updated');
  });
});
```

---

### Phase 2: 状态管理分离 (P0)

**目标**: 将 ChatInterface 的 66 个 useState 迁移到 Context + Reducer

#### 任务清单

```
□ 2.1 创建 ChatContext
    ├── src/contexts/ChatContext.jsx
    ├── 定义 ChatState 接口
    ├── 定义 ChatActions
    └── 实现 chatReducer

□ 2.2 分离状态类别
    ├── SessionState: 会话相关状态
    ├── MessagesState: 消息相关状态
    ├── UIState: UI 相关状态
    ├── StreamingState: 流式传输状态
    └── PermissionState: 权限相关状态

□ 2.3 迁移现有状态
    ├── 逐个迁移 useState 到 Context
    ├── 保持向后兼容
    └── 编写迁移测试
```

#### 详细实现

##### 2.1 ChatContext.jsx

```javascript
// src/contexts/ChatContext.jsx
import React, { createContext, useContext, useReducer, useMemo } from 'react';

// ============ State 定义 ============

const initialState = {
  // 会话状态
  session: {
    id: null,
    projectPath: null,
    agentType: 'claude',
    isActive: false,
  },

  // 消息状态
  messages: {
    items: [],
    isLoading: false,
    error: null,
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
  },

  // 权限状态
  permissions: {
    pending: new Map(),
    history: [],
  },
};

// ============ Action Types ============

const ActionTypes = {
  // Session actions
  SET_SESSION: 'SET_SESSION',
  CLEAR_SESSION: 'CLEAR_SESSION',

  // Message actions
  SET_MESSAGES: 'SET_MESSAGES',
  ADD_MESSAGE: 'ADD_MESSAGE',
  UPDATE_MESSAGE: 'UPDATE_MESSAGE',
  APPEND_TO_MESSAGE: 'APPEND_TO_MESSAGE',
  REMOVE_MESSAGE: 'REMOVE_MESSAGE',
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

  // Permission actions
  ADD_PERMISSION_REQUEST: 'ADD_PERMISSION_REQUEST',
  RESOLVE_PERMISSION_REQUEST: 'RESOLVE_PERMISSION_REQUEST',
};

// ============ Reducer ============

function chatReducer(state, action) {
  switch (action.type) {
    // Session reducers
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
      };

    // Message reducers
    case ActionTypes.SET_MESSAGES:
      return {
        ...state,
        messages: { ...state.messages, items: action.payload },
      };

    case ActionTypes.ADD_MESSAGE:
      return {
        ...state,
        messages: {
          ...state.messages,
          items: [...state.messages.items, action.payload],
        },
      };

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

    // Streaming reducers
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

    // UI reducers
    case ActionTypes.SET_INPUT_VALUE:
      return {
        ...state,
        ui: { ...state.ui, inputValue: action.payload },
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

    // Permission reducers
    case ActionTypes.ADD_PERMISSION_REQUEST:
      const newPending = new Map(state.permissions.pending);
      newPending.set(action.payload.requestId, action.payload);
      return {
        ...state,
        permissions: { ...state.permissions, pending: newPending },
      };

    case ActionTypes.RESOLVE_PERMISSION_REQUEST:
      const updatedPending = new Map(state.permissions.pending);
      const resolved = updatedPending.get(action.payload.requestId);
      updatedPending.delete(action.payload.requestId);
      return {
        ...state,
        permissions: {
          pending: updatedPending,
          history: resolved
            ? [...state.permissions.history, { ...resolved, ...action.payload }]
            : state.permissions.history,
        },
      };

    default:
      return state;
  }
}

// ============ Context ============

const ChatContext = createContext(null);
const ChatDispatchContext = createContext(null);

// ============ Provider ============

export function ChatProvider({ children, initialSession = {} }) {
  const [state, dispatch] = useReducer(chatReducer, {
    ...initialState,
    session: { ...initialState.session, ...initialSession },
  });

  // Memoized action creators
  const actions = useMemo(() => ({
    // Session actions
    setSession: (session) => dispatch({
      type: ActionTypes.SET_SESSION,
      payload: session
    }),
    clearSession: () => dispatch({ type: ActionTypes.CLEAR_SESSION }),

    // Message actions
    setMessages: (messages) => dispatch({
      type: ActionTypes.SET_MESSAGES,
      payload: messages
    }),
    addMessage: (message) => dispatch({
      type: ActionTypes.ADD_MESSAGE,
      payload: { id: crypto.randomUUID(), timestamp: Date.now(), ...message }
    }),
    updateMessage: (id, updates) => dispatch({
      type: ActionTypes.UPDATE_MESSAGE,
      payload: { id, updates }
    }),
    appendToMessage: (id, content) => dispatch({
      type: ActionTypes.APPEND_TO_MESSAGE,
      payload: { id, content }
    }),

    // Streaming actions
    startStreaming: (messageId) => dispatch({
      type: ActionTypes.START_STREAMING,
      payload: { messageId }
    }),
    stopStreaming: () => dispatch({ type: ActionTypes.STOP_STREAMING }),

    // UI actions
    setInputValue: (value) => dispatch({
      type: ActionTypes.SET_INPUT_VALUE,
      payload: value
    }),
    addAttachment: (attachment) => dispatch({
      type: ActionTypes.ADD_ATTACHMENT,
      payload: attachment
    }),
    removeAttachment: (index) => dispatch({
      type: ActionTypes.REMOVE_ATTACHMENT,
      payload: index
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
  }), []);

  return (
    <ChatContext.Provider value={state}>
      <ChatDispatchContext.Provider value={actions}>
        {children}
      </ChatDispatchContext.Provider>
    </ChatContext.Provider>
  );
}

// ============ Hooks ============

export function useChatState() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatState must be used within ChatProvider');
  }
  return context;
}

export function useChatActions() {
  const context = useContext(ChatDispatchContext);
  if (!context) {
    throw new Error('useChatActions must be used within ChatProvider');
  }
  return context;
}

// 便捷 hook - 同时获取 state 和 actions
export function useChat() {
  return {
    ...useChatState(),
    ...useChatActions(),
  };
}

// Selector hooks for performance
export function useMessages() {
  const { messages } = useChatState();
  const { addMessage, updateMessage, appendToMessage } = useChatActions();
  return { ...messages, addMessage, updateMessage, appendToMessage };
}

export function useStreaming() {
  const { streaming } = useChatState();
  const { startStreaming, stopStreaming } = useChatActions();
  return { ...streaming, startStreaming, stopStreaming };
}

export function usePermissions() {
  const { permissions } = useChatState();
  const { addPermissionRequest, resolvePermissionRequest } = useChatActions();
  return { ...permissions, addPermissionRequest, resolvePermissionRequest };
}
```

---

### Phase 3: 组件拆分 (P0)

**目标**: 将 ChatInterface.jsx (5,494行) 拆分为可维护的小组件

#### 目标结构

```
src/components/chat/
├── ChatPage.jsx              # 主容器 (~150行)
├── MessageList/
│   ├── index.jsx             # 消息列表容器 (~100行)
│   ├── MessageItem.jsx       # 单条消息 (~200行)
│   ├── UserMessage.jsx       # 用户消息 (~80行)
│   ├── AssistantMessage.jsx  # AI消息 (~150行)
│   ├── ToolResultMessage.jsx # 工具结果 (~120行)
│   └── ThinkingBlock.jsx     # 思考块 (~60行)
├── InputArea/
│   ├── index.jsx             # 输入区容器 (~150行)
│   ├── TextInput.jsx         # 文本输入 (~100行)
│   ├── AttachmentPreview.jsx # 附件预览 (~80行)
│   ├── SendButton.jsx        # 发送按钮 (~40行)
│   └── VoiceInput.jsx        # 语音输入 (~60行)
├── ToolPanel/
│   ├── index.jsx             # 工具面板 (~100行)
│   ├── PermissionRequest.jsx # 权限请求 (~120行)
│   ├── ToolResult.jsx        # 工具结果展示 (~100行)
│   └── CodeBlock.jsx         # 代码块 (~80行)
├── SessionHeader/
│   ├── index.jsx             # 会话头部 (~80行)
│   ├── ModelSelector.jsx     # 模型选择 (~60行)
│   └── SessionControls.jsx   # 会话控制 (~50行)
└── hooks/
    ├── useChatWebSocket.js   # WebSocket逻辑
    ├── useMessageScroll.js   # 滚动逻辑
    └── useInputHandler.js    # 输入处理
```

#### 任务清单

```
□ 3.1 创建目录结构
    └── 创建 src/components/chat/ 目录

□ 3.2 提取 MessageList 组件
    ├── 提取 MessageItem 基础组件
    ├── 提取 UserMessage 组件
    ├── 提取 AssistantMessage 组件
    ├── 提取 ToolResultMessage 组件
    ├── 提取 ThinkingBlock 组件
    ├── 实现虚拟滚动 (react-window)
    └── 添加 React.memo 优化

□ 3.3 提取 InputArea 组件
    ├── 提取 TextInput 组件
    ├── 提取 AttachmentPreview 组件
    ├── 提取 VoiceInput 组件
    └── 处理快捷键逻辑

□ 3.4 提取 ToolPanel 组件
    ├── 提取 PermissionRequest 组件
    ├── 提取 ToolResult 组件
    └── 提取 CodeBlock 组件

□ 3.5 创建 ChatPage 容器
    ├── 组合所有子组件
    ├── 集成 ChatProvider
    └── 处理布局逻辑

□ 3.6 更新路由和导入
    ├── 更新 App.jsx 路由
    ├── 保持旧 ChatInterface 作为别名 (向后兼容)
    └── 添加废弃警告
```

#### 详细实现

##### 3.2.1 MessageItem.jsx

```javascript
// src/components/chat/MessageList/MessageItem.jsx
import React, { memo } from 'react';
import UserMessage from './UserMessage';
import AssistantMessage from './AssistantMessage';
import ToolResultMessage from './ToolResultMessage';
import ThinkingBlock from './ThinkingBlock';

const MessageItem = memo(function MessageItem({
  message,
  isStreaming,
  onRetry,
  onCopy,
}) {
  const { type, role, content } = message;

  // 思考块
  if (type === 'thinking') {
    return <ThinkingBlock content={content} />;
  }

  // 工具结果
  if (type === 'tool_result') {
    return <ToolResultMessage message={message} />;
  }

  // 用户消息
  if (role === 'user') {
    return <UserMessage message={message} />;
  }

  // AI消息
  if (role === 'assistant') {
    return (
      <AssistantMessage
        message={message}
        isStreaming={isStreaming}
        onRetry={onRetry}
        onCopy={onCopy}
      />
    );
  }

  return null;
}, (prevProps, nextProps) => {
  // 自定义比较函数，优化重渲染
  return (
    prevProps.message.id === nextProps.message.id &&
    prevProps.message.content === nextProps.message.content &&
    prevProps.isStreaming === nextProps.isStreaming
  );
});

export default MessageItem;
```

##### 3.2.2 MessageList/index.jsx (带虚拟滚动)

```javascript
// src/components/chat/MessageList/index.jsx
import React, { useRef, useEffect, useCallback } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import MessageItem from './MessageItem';
import { useMessages, useStreaming } from '../../../contexts/ChatContext';

// 消息高度缓存
const messageHeights = new Map();

export default function MessageList({ onRetry, onCopy }) {
  const { items: messages } = useMessages();
  const { isStreaming, currentMessageId } = useStreaming();
  const listRef = useRef(null);
  const rowHeights = useRef({});

  // 获取行高度
  const getItemSize = useCallback((index) => {
    return rowHeights.current[index] || 100; // 默认高度
  }, []);

  // 设置行高度
  const setItemSize = useCallback((index, size) => {
    if (rowHeights.current[index] !== size) {
      rowHeights.current[index] = size;
      listRef.current?.resetAfterIndex(index);
    }
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToItem(messages.length - 1, 'end');
    }
  }, [messages.length, isStreaming]);

  // 渲染行
  const Row = useCallback(({ index, style }) => {
    const message = messages[index];
    const isCurrentStreaming = isStreaming && message.id === currentMessageId;

    return (
      <div style={style}>
        <MessageMeasurer
          index={index}
          onSize={setItemSize}
        >
          <MessageItem
            message={message}
            isStreaming={isCurrentStreaming}
            onRetry={onRetry}
            onCopy={onCopy}
          />
        </MessageMeasurer>
      </div>
    );
  }, [messages, isStreaming, currentMessageId, onRetry, onCopy, setItemSize]);

  if (messages.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex-1 overflow-hidden">
      <AutoSizer>
        {({ height, width }) => (
          <List
            ref={listRef}
            height={height}
            width={width}
            itemCount={messages.length}
            itemSize={getItemSize}
            overscanCount={5}
          >
            {Row}
          </List>
        )}
      </AutoSizer>
    </div>
  );
}

// 测量组件高度的包装器
function MessageMeasurer({ index, onSize, children }) {
  const measureRef = useRef(null);

  useEffect(() => {
    if (measureRef.current) {
      const height = measureRef.current.getBoundingClientRect().height;
      onSize(index, height);
    }
  }, [children, index, onSize]);

  return <div ref={measureRef}>{children}</div>;
}

function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center text-gray-500">
      <p>开始新对话...</p>
    </div>
  );
}
```

##### 3.3.1 InputArea/index.jsx

```javascript
// src/components/chat/InputArea/index.jsx
import React, { useCallback, useRef, useEffect } from 'react';
import TextInput from './TextInput';
import AttachmentPreview from './AttachmentPreview';
import SendButton from './SendButton';
import VoiceInput from './VoiceInput';
import { useChatState, useChatActions } from '../../../contexts/ChatContext';

export default function InputArea({
  onSend,
  onAbort,
  disabled,
  placeholder = "输入消息...",
}) {
  const { ui, streaming } = useChatState();
  const { setInputValue, addAttachment, removeAttachment, clearAttachments } = useChatActions();
  const inputRef = useRef(null);

  const { inputValue, attachments } = ui;
  const { isStreaming } = streaming;

  // 发送消息
  const handleSend = useCallback(() => {
    if (!inputValue.trim() && attachments.length === 0) return;
    if (isStreaming) return;

    onSend({
      content: inputValue,
      attachments: [...attachments],
    });

    setInputValue('');
    clearAttachments();
    inputRef.current?.focus();
  }, [inputValue, attachments, isStreaming, onSend, setInputValue, clearAttachments]);

  // 键盘快捷键
  const handleKeyDown = useCallback((e) => {
    // Cmd/Ctrl + Enter 发送
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
      return;
    }

    // Escape 中止
    if (e.key === 'Escape' && isStreaming) {
      e.preventDefault();
      onAbort?.();
    }
  }, [handleSend, isStreaming, onAbort]);

  // 粘贴处理
  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          addAttachment({
            type: 'image',
            file,
            preview: URL.createObjectURL(file),
          });
        }
      }
    }
  }, [addAttachment]);

  // 自动聚焦
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="border-t bg-white dark:bg-gray-900 p-4">
      {/* 附件预览 */}
      {attachments.length > 0 && (
        <AttachmentPreview
          attachments={attachments}
          onRemove={removeAttachment}
        />
      )}

      {/* 输入区域 */}
      <div className="flex items-end gap-2">
        <TextInput
          ref={inputRef}
          value={inputValue}
          onChange={setInputValue}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          disabled={disabled}
        />

        <div className="flex items-center gap-1">
          <VoiceInput
            onTranscript={(text) => setInputValue(inputValue + text)}
            disabled={disabled || isStreaming}
          />

          <SendButton
            onClick={isStreaming ? onAbort : handleSend}
            isStreaming={isStreaming}
            disabled={disabled || (!inputValue.trim() && attachments.length === 0)}
          />
        </div>
      </div>
    </div>
  );
}
```

##### 3.5 ChatPage.jsx

```javascript
// src/components/chat/ChatPage.jsx
import React, { useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ChatProvider, useChatActions, useStreaming } from '../../contexts/ChatContext';
import { useWebSocket } from '../../contexts/WebSocketContext';
import MessageList from './MessageList';
import InputArea from './InputArea';
import SessionHeader from './SessionHeader';
import ToolPanel from './ToolPanel';
import useChatWebSocket from './hooks/useChatWebSocket';

function ChatPageContent() {
  const { projectId, sessionId } = useParams();
  const { addMessage, setMessages, startStreaming, stopStreaming } = useChatActions();
  const { isStreaming } = useStreaming();
  const { ws, isConnected } = useWebSocket();

  // WebSocket 消息处理
  useChatWebSocket({
    ws,
    onMessage: addMessage,
    onStreamStart: startStreaming,
    onStreamEnd: stopStreaming,
  });

  // 加载历史消息
  useEffect(() => {
    if (sessionId) {
      loadHistory(sessionId).then(setMessages);
    }
  }, [sessionId, setMessages]);

  // 发送消息
  const handleSend = useCallback(async ({ content, attachments }) => {
    // 添加用户消息
    addMessage({
      role: 'user',
      content,
      attachments,
    });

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
  }, [ws, sessionId, projectId, addMessage]);

  // 中止
  const handleAbort = useCallback(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'abort', sessionId }));
    }
    stopStreaming();
  }, [ws, sessionId, stopStreaming]);

  return (
    <div className="flex flex-col h-full">
      <SessionHeader />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col">
          <MessageList />
          <InputArea
            onSend={handleSend}
            onAbort={handleAbort}
            disabled={!isConnected}
          />
        </div>

        <ToolPanel />
      </div>
    </div>
  );
}

// 带 Provider 的包装
export default function ChatPage() {
  const { projectId, sessionId } = useParams();

  return (
    <ChatProvider initialSession={{ projectId, sessionId }}>
      <ChatPageContent />
    </ChatProvider>
  );
}

// 加载历史消息
async function loadHistory(sessionId) {
  try {
    const response = await fetch(`/api/sessions/${sessionId}/messages`);
    if (!response.ok) throw new Error('Failed to load history');
    return await response.json();
  } catch (error) {
    console.error('Failed to load history:', error);
    return [];
  }
}
```

---

### Phase 4: 存储层优化 (P1)

**目标**: 解决 localStorage 限制和 JSONL 性能问题

#### 任务清单

```
□ 4.1 引入 IndexedDB (Dexie.js)
    ├── 安装 dexie 依赖
    ├── 创建 src/db/index.js
    ├── 定义数据库 Schema
    └── 实现 CRUD 操作

□ 4.2 实现消息分页加载
    ├── 修改 /api/sessions/:id/messages 支持分页
    ├── 前端实现无限滚动
    └── 缓存已加载的消息

□ 4.3 移除 localStorage 冗余
    ├── 删除 chat_messages_{project} 存储
    ├── 仅保留必要的 UI 状态
    └── 迁移现有数据到 IndexedDB

□ 4.4 添加消息索引
    ├── 按 sessionId 索引
    ├── 按 timestamp 索引
    └── 支持全文搜索 (可选)
```

#### 详细实现

##### 4.1 IndexedDB 封装

```javascript
// src/db/index.js
import Dexie from 'dexie';

// 创建数据库实例
const db = new Dexie('ClaudeCodeUI');

// 定义 Schema
db.version(1).stores({
  // 消息表 - 按 sessionId 和 timestamp 索引
  messages: '++id, sessionId, timestamp, role, [sessionId+timestamp]',

  // 会话表
  sessions: 'id, projectPath, agentType, createdAt, updatedAt',

  // 草稿表 - 保存未发送的消息
  drafts: 'sessionId, content, attachments, updatedAt',

  // 缓存表 - 存储其他临时数据
  cache: 'key, value, expiresAt',
});

// ============ 消息操作 ============

export const messagesDB = {
  // 批量添加消息
  async addMessages(sessionId, messages) {
    const items = messages.map(msg => ({
      ...msg,
      sessionId,
      timestamp: msg.timestamp || Date.now(),
    }));
    return db.messages.bulkAdd(items);
  },

  // 获取会话消息（分页）
  async getMessages(sessionId, { limit = 50, before = null } = {}) {
    let query = db.messages
      .where('sessionId')
      .equals(sessionId)
      .reverse(); // 最新的在前

    if (before) {
      query = query.and(msg => msg.timestamp < before);
    }

    return query.limit(limit).toArray();
  },

  // 获取最新消息
  async getLatestMessages(sessionId, limit = 50) {
    const messages = await db.messages
      .where('sessionId')
      .equals(sessionId)
      .reverse()
      .limit(limit)
      .toArray();

    return messages.reverse(); // 恢复正序
  },

  // 添加单条消息
  async addMessage(sessionId, message) {
    return db.messages.add({
      ...message,
      sessionId,
      timestamp: message.timestamp || Date.now(),
    });
  },

  // 更新消息
  async updateMessage(id, updates) {
    return db.messages.update(id, updates);
  },

  // 删除会话所有消息
  async deleteSessionMessages(sessionId) {
    return db.messages.where('sessionId').equals(sessionId).delete();
  },

  // 获取消息数量
  async getMessageCount(sessionId) {
    return db.messages.where('sessionId').equals(sessionId).count();
  },

  // 搜索消息
  async searchMessages(sessionId, keyword) {
    const messages = await db.messages
      .where('sessionId')
      .equals(sessionId)
      .toArray();

    const lowerKeyword = keyword.toLowerCase();
    return messages.filter(msg =>
      msg.content?.toLowerCase().includes(lowerKeyword)
    );
  },
};

// ============ 会话操作 ============

export const sessionsDB = {
  async save(session) {
    return db.sessions.put({
      ...session,
      updatedAt: Date.now(),
    });
  },

  async get(id) {
    return db.sessions.get(id);
  },

  async getByProject(projectPath) {
    return db.sessions.where('projectPath').equals(projectPath).toArray();
  },

  async delete(id) {
    await messagesDB.deleteSessionMessages(id);
    return db.sessions.delete(id);
  },
};

// ============ 草稿操作 ============

export const draftsDB = {
  async save(sessionId, content, attachments = []) {
    return db.drafts.put({
      sessionId,
      content,
      attachments,
      updatedAt: Date.now(),
    });
  },

  async get(sessionId) {
    return db.drafts.get(sessionId);
  },

  async delete(sessionId) {
    return db.drafts.delete(sessionId);
  },
};

// ============ 缓存操作 ============

export const cacheDB = {
  async set(key, value, ttlMs = 3600000) { // 默认1小时
    return db.cache.put({
      key,
      value,
      expiresAt: Date.now() + ttlMs,
    });
  },

  async get(key) {
    const item = await db.cache.get(key);
    if (!item) return null;

    if (item.expiresAt < Date.now()) {
      await db.cache.delete(key);
      return null;
    }

    return item.value;
  },

  async delete(key) {
    return db.cache.delete(key);
  },

  // 清理过期缓存
  async cleanup() {
    const now = Date.now();
    return db.cache.where('expiresAt').below(now).delete();
  },
};

// ============ 数据迁移 ============

export async function migrateFromLocalStorage() {
  // 迁移 localStorage 中的消息数据
  const keys = Object.keys(localStorage);

  for (const key of keys) {
    if (key.startsWith('chat_messages_')) {
      try {
        const projectPath = key.replace('chat_messages_', '');
        const messages = JSON.parse(localStorage.getItem(key));

        if (Array.isArray(messages) && messages.length > 0) {
          // 生成一个临时 sessionId
          const sessionId = `migrated_${projectPath}_${Date.now()}`;
          await messagesDB.addMessages(sessionId, messages);

          // 删除旧数据
          localStorage.removeItem(key);
          console.log(`Migrated ${messages.length} messages from ${key}`);
        }
      } catch (error) {
        console.error(`Failed to migrate ${key}:`, error);
      }
    }
  }
}

// 导出数据库实例
export default db;
```

##### 4.2 分页加载 Hook

```javascript
// src/hooks/usePaginatedMessages.js
import { useState, useCallback, useRef, useEffect } from 'react';
import { messagesDB } from '../db';

const PAGE_SIZE = 50;

export function usePaginatedMessages(sessionId) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const oldestTimestamp = useRef(null);

  // 加载初始消息
  const loadInitial = useCallback(async () => {
    if (!sessionId) return;

    setIsLoading(true);
    setError(null);

    try {
      // 先尝试从 IndexedDB 加载
      let cachedMessages = await messagesDB.getLatestMessages(sessionId, PAGE_SIZE);

      if (cachedMessages.length > 0) {
        setMessages(cachedMessages);
        oldestTimestamp.current = cachedMessages[0]?.timestamp;
        setHasMore(cachedMessages.length >= PAGE_SIZE);
      }

      // 然后从服务器获取最新数据
      const response = await fetch(`/api/sessions/${sessionId}/messages?limit=${PAGE_SIZE}`);
      if (!response.ok) throw new Error('Failed to fetch messages');

      const serverMessages = await response.json();

      // 更新 IndexedDB
      await messagesDB.deleteSessionMessages(sessionId);
      await messagesDB.addMessages(sessionId, serverMessages);

      setMessages(serverMessages);
      oldestTimestamp.current = serverMessages[0]?.timestamp;
      setHasMore(serverMessages.length >= PAGE_SIZE);
    } catch (err) {
      setError(err);
      // 如果服务器失败，使用缓存数据
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // 加载更多（向上滚动）
  const loadMore = useCallback(async () => {
    if (!sessionId || isLoading || !hasMore) return;

    setIsLoading(true);

    try {
      const response = await fetch(
        `/api/sessions/${sessionId}/messages?limit=${PAGE_SIZE}&before=${oldestTimestamp.current}`
      );
      if (!response.ok) throw new Error('Failed to fetch more messages');

      const olderMessages = await response.json();

      if (olderMessages.length < PAGE_SIZE) {
        setHasMore(false);
      }

      if (olderMessages.length > 0) {
        // 缓存到 IndexedDB
        await messagesDB.addMessages(sessionId, olderMessages);

        // 更新状态
        setMessages(prev => [...olderMessages, ...prev]);
        oldestTimestamp.current = olderMessages[0]?.timestamp;
      }
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, isLoading, hasMore]);

  // 添加新消息
  const addMessage = useCallback(async (message) => {
    const newMessage = {
      ...message,
      timestamp: message.timestamp || Date.now(),
    };

    setMessages(prev => [...prev, newMessage]);

    // 保存到 IndexedDB
    await messagesDB.addMessage(sessionId, newMessage);
  }, [sessionId]);

  // 初始加载
  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  return {
    messages,
    isLoading,
    hasMore,
    error,
    loadMore,
    addMessage,
    refresh: loadInitial,
  };
}
```

##### 4.3 后端分页 API

```javascript
// server/routes/messages.js (新增)

// GET /api/sessions/:sessionId/messages
router.get('/sessions/:sessionId/messages', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50, before } = req.query;

    const parsedLimit = Math.min(parseInt(limit), 100); // 最大100条
    const beforeTimestamp = before ? parseInt(before) : null;

    // 获取 session 信息找到 JSONL 文件路径
    const session = await getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const jsonlPath = session.jsonlPath;
    if (!fs.existsSync(jsonlPath)) {
      return res.json([]);
    }

    // 读取并解析 JSONL
    const messages = await parseJsonlWithPagination(jsonlPath, {
      limit: parsedLimit,
      before: beforeTimestamp,
    });

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// 优化的 JSONL 解析（支持分页）
async function parseJsonlWithPagination(filePath, { limit, before }) {
  const messages = [];
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream });

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const msg = JSON.parse(line);
      const timestamp = msg.timestamp || 0;

      // 如果指定了 before，只取该时间戳之前的消息
      if (before && timestamp >= before) continue;

      messages.push(msg);
    } catch (e) {
      // 跳过解析错误的行
    }
  }

  // 按时间戳排序并取最后 limit 条
  messages.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

  if (messages.length > limit) {
    return messages.slice(-limit);
  }

  return messages;
}
```

---

### Phase 5: 后端重构 (P2)

**目标**: 统一 SDK 接口，减少代码重复

#### 任务清单

```
□ 5.1 创建 SDK 适配器抽象
    ├── server/sdk/BaseAdapter.js
    ├── server/sdk/ClaudeAdapter.js
    ├── server/sdk/CodexAdapter.js
    └── server/sdk/CursorAdapter.js

□ 5.2 统一消息格式
    ├── 定义通用消息接口
    ├── 实现各 SDK 的转换器
    └── 统一流式输出格式

□ 5.3 统一权限系统
    ├── 抽象 canUseTool 接口
    ├── 统一权限请求格式
    └── 共享权限配置
```

#### 详细实现

##### 5.1 SDK 适配器

```javascript
// server/sdk/BaseAdapter.js

/**
 * SDK 适配器基类
 * 定义所有 SDK 适配器必须实现的接口
 */
class BaseAdapter {
  constructor(options = {}) {
    this.options = options;
    this.eventHandlers = new Map();
  }

  /**
   * 初始化 SDK
   * @param {Object} config - SDK 配置
   */
  async initialize(config) {
    throw new Error('initialize() must be implemented');
  }

  /**
   * 发送消息
   * @param {string} content - 消息内容
   * @param {Object} options - 发送选项
   * @returns {AsyncGenerator} 流式响应
   */
  async *sendMessage(content, options = {}) {
    throw new Error('sendMessage() must be implemented');
  }

  /**
   * 中止当前请求
   */
  abort() {
    throw new Error('abort() must be implemented');
  }

  /**
   * 处理工具调用权限
   * @param {string} toolName - 工具名称
   * @param {Object} input - 工具输入
   * @param {Object} context - 上下文信息
   * @returns {Promise<boolean>} 是否允许
   */
  async canUseTool(toolName, input, context) {
    // 默认实现：检查配置的权限规则
    const { allowedTools = [], disallowedTools = [] } = this.options;

    // 检查禁止列表
    if (this.matchesPattern(toolName, input, disallowedTools)) {
      return false;
    }

    // 检查允许列表
    if (allowedTools.length > 0) {
      return this.matchesPattern(toolName, input, allowedTools);
    }

    // 默认请求用户确认
    return this.requestUserPermission(toolName, input, context);
  }

  /**
   * 模式匹配
   */
  matchesPattern(toolName, input, patterns) {
    for (const pattern of patterns) {
      if (typeof pattern === 'string') {
        if (pattern === toolName || pattern === '*') return true;
      } else if (pattern.tool === toolName) {
        if (pattern.command && input.command) {
          const regex = new RegExp(pattern.command.replace('*', '.*'));
          if (regex.test(input.command)) return true;
        } else {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 请求用户权限（由子类实现具体的 UI 交互）
   */
  async requestUserPermission(toolName, input, context) {
    throw new Error('requestUserPermission() must be implemented');
  }

  /**
   * 注册事件处理器
   */
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  /**
   * 触发事件
   */
  emit(event, data) {
    const handlers = this.eventHandlers.get(event) || [];
    handlers.forEach(handler => handler(data));
  }

  /**
   * 转换为统一消息格式
   */
  normalizeMessage(rawMessage) {
    throw new Error('normalizeMessage() must be implemented');
  }
}

module.exports = BaseAdapter;
```

##### 5.1.2 ClaudeAdapter.js

```javascript
// server/sdk/ClaudeAdapter.js
const BaseAdapter = require('./BaseAdapter');
const { getClient } = require('@anthropic-ai/claude-agent-sdk');

class ClaudeAdapter extends BaseAdapter {
  constructor(options) {
    super(options);
    this.client = null;
    this.currentConversation = null;
    this.abortController = null;
  }

  async initialize(config) {
    const { apiKey, model = 'claude-sonnet-4-20250514' } = config;

    this.client = getClient({
      apiKey,
      model,
      ...this.options,
    });

    return this;
  }

  async *sendMessage(content, options = {}) {
    const { attachments = [], sessionId } = options;

    this.abortController = new AbortController();

    try {
      const stream = await this.client.chat({
        message: content,
        attachments,
        signal: this.abortController.signal,
        canUseTool: (toolName, input, context) =>
          this.canUseTool(toolName, input, context),
      });

      for await (const event of stream) {
        yield this.normalizeMessage(event);
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        yield { type: 'aborted' };
      } else {
        throw error;
      }
    } finally {
      this.abortController = null;
    }
  }

  abort() {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  async requestUserPermission(toolName, input, context) {
    return new Promise((resolve) => {
      const requestId = crypto.randomUUID();

      this.emit('permission-request', {
        requestId,
        toolName,
        input,
        context,
        resolve,
      });

      // 55秒超时
      setTimeout(() => resolve(false), 55000);
    });
  }

  normalizeMessage(event) {
    switch (event.type) {
      case 'text':
        return {
          type: 'text',
          role: 'assistant',
          content: event.text,
          timestamp: Date.now(),
        };

      case 'tool_use':
        return {
          type: 'tool_use',
          role: 'assistant',
          toolName: event.name,
          input: event.input,
          toolUseId: event.id,
          timestamp: Date.now(),
        };

      case 'tool_result':
        return {
          type: 'tool_result',
          toolUseId: event.toolUseId,
          result: event.result,
          isError: event.isError,
          timestamp: Date.now(),
        };

      case 'thinking':
        return {
          type: 'thinking',
          content: event.thinking,
          timestamp: Date.now(),
        };

      default:
        return {
          type: event.type,
          ...event,
          timestamp: Date.now(),
        };
    }
  }
}

module.exports = ClaudeAdapter;
```

##### 5.1.3 统一的 SDK 管理器

```javascript
// server/sdk/SDKManager.js
const ClaudeAdapter = require('./ClaudeAdapter');
const CodexAdapter = require('./CodexAdapter');
const CursorAdapter = require('./CursorAdapter');

class SDKManager {
  constructor() {
    this.adapters = new Map();
  }

  /**
   * 获取或创建适配器实例
   */
  async getAdapter(type, config) {
    const key = `${type}_${config.sessionId || 'default'}`;

    if (this.adapters.has(key)) {
      return this.adapters.get(key);
    }

    let adapter;
    switch (type) {
      case 'claude':
        adapter = new ClaudeAdapter(config.options);
        break;
      case 'codex':
        adapter = new CodexAdapter(config.options);
        break;
      case 'cursor':
        adapter = new CursorAdapter(config.options);
        break;
      default:
        throw new Error(`Unknown SDK type: ${type}`);
    }

    await adapter.initialize(config);
    this.adapters.set(key, adapter);

    return adapter;
  }

  /**
   * 清理适配器
   */
  async cleanup(key) {
    const adapter = this.adapters.get(key);
    if (adapter) {
      adapter.abort();
      this.adapters.delete(key);
    }
  }

  /**
   * 清理所有适配器
   */
  async cleanupAll() {
    for (const [key, adapter] of this.adapters) {
      adapter.abort();
    }
    this.adapters.clear();
  }
}

// 单例
module.exports = new SDKManager();
```

---

### Phase 6: 性能优化 (P2)

**目标**: 提升应用整体性能

#### 任务清单

```
□ 6.1 React 渲染优化
    ├── 添加 React.memo 到所有消息组件
    ├── 使用 useMemo/useCallback 优化
    ├── 实现消息虚拟滚动 (react-window)
    └── 修复 key 使用问题（使用 message.id）

□ 6.2 代码分割
    ├── 路由级别代码分割 (React.lazy)
    ├── 大型组件动态导入
    └── 优化打包配置

□ 6.3 资源优化
    ├── 图片懒加载
    ├── 字体子集化
    └── CSS 按需加载

□ 6.4 内存管理
    ├── 实现消息窗口限制（最多保留1000条）
    ├── 定期清理过期缓存
    └── WebSocket 连接池化
```

#### 详细实现

##### 6.1 React 优化示例

```javascript
// src/components/chat/MessageList/MessageItem.jsx
import React, { memo, useMemo } from 'react';

const MessageItem = memo(function MessageItem({ message, isStreaming }) {
  // 使用 useMemo 缓存复杂计算
  const formattedContent = useMemo(() => {
    return formatMessageContent(message.content);
  }, [message.content]);

  const timestamp = useMemo(() => {
    return new Date(message.timestamp).toLocaleTimeString();
  }, [message.timestamp]);

  return (
    <div className="message-item">
      {/* 渲染内容 */}
    </div>
  );
}, (prevProps, nextProps) => {
  // 自定义比较：只在必要时重渲染
  return (
    prevProps.message.id === nextProps.message.id &&
    prevProps.message.content === nextProps.message.content &&
    prevProps.message.timestamp === nextProps.message.timestamp &&
    prevProps.isStreaming === nextProps.isStreaming
  );
});
```

##### 6.2 代码分割

```javascript
// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Loading from './components/Loading';

// 路由级别懒加载
const ChatPage = lazy(() => import('./components/chat/ChatPage'));
const Settings = lazy(() => import('./components/Settings'));
const TasksPage = lazy(() => import('./pages/TasksPage'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/chat/:projectId/:sessionId" element={<ChatPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/tasks" element={<TasksPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

##### 6.4 消息窗口限制

```javascript
// src/hooks/useMessageWindow.js
import { useCallback, useRef } from 'react';

const MAX_MESSAGES = 1000;
const CLEANUP_THRESHOLD = 1200;

export function useMessageWindow() {
  const cleanupInProgress = useRef(false);

  const cleanupOldMessages = useCallback(async (messages, setMessages) => {
    if (cleanupInProgress.current) return;
    if (messages.length <= CLEANUP_THRESHOLD) return;

    cleanupInProgress.current = true;

    try {
      // 保留最新的 MAX_MESSAGES 条
      const toKeep = messages.slice(-MAX_MESSAGES);
      setMessages(toKeep);

      // 可选：将被移除的消息归档到 IndexedDB
      const toArchive = messages.slice(0, -MAX_MESSAGES);
      if (toArchive.length > 0) {
        // await archiveMessages(toArchive);
      }
    } finally {
      cleanupInProgress.current = false;
    }
  }, []);

  return { cleanupOldMessages };
}
```

---

## 6. 风险评估与缓解

### 6.1 风险矩阵

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| 重构破坏现有功能 | 中 | 高 | 渐进式重构 + 充分测试 |
| 性能退化 | 低 | 中 | 性能基准测试 |
| 团队不熟悉新架构 | 中 | 中 | 文档 + 代码评审 |
| IndexedDB 兼容性 | 低 | 中 | 降级到 localStorage |
| 重构时间超预期 | 高 | 中 | 分阶段交付 |

### 6.2 回滚触发条件

1. 核心功能失效（聊天、工具调用）
2. 性能下降超过 20%
3. 生产环境错误率上升
4. 用户投诉增加

---

## 7. 测试策略

### 7.1 测试金字塔

```
          ╱╲
         ╱  ╲
        ╱ E2E ╲         5%  - Playwright
       ╱────────╲
      ╱ 集成测试  ╲      25% - API + 组件集成
     ╱────────────╲
    ╱   单元测试    ╲    70% - Vitest + RTL
   ╱────────────────╲
```

### 7.2 关键测试场景

```javascript
// test/integration/chat.test.js
describe('Chat Integration', () => {
  it('should send message and receive streaming response', async () => {
    // 1. 渲染 ChatPage
    // 2. 输入消息
    // 3. 点击发送
    // 4. 验证流式响应显示
    // 5. 验证最终消息状态
  });

  it('should handle tool permission request', async () => {
    // 1. 模拟服务器发送权限请求
    // 2. 验证 UI 显示权限对话框
    // 3. 点击允许
    // 4. 验证响应发送
  });

  it('should recover from WebSocket disconnect', async () => {
    // 1. 建立连接
    // 2. 模拟断开
    // 3. 验证自动重连
    // 4. 验证消息不丢失
  });
});
```

---

## 8. 回滚方案

### 8.1 快速回滚

```bash
# 如果重构出现严重问题，立即回滚到上一个稳定版本
git revert --no-commit HEAD~n..HEAD
git commit -m "Revert: 回滚重构更改"
```

### 8.2 功能开关

```javascript
// src/config/featureFlags.js
export const FEATURE_FLAGS = {
  USE_NEW_CHAT_CONTEXT: false,    // Phase 2
  USE_NEW_MESSAGE_LIST: false,    // Phase 3
  USE_INDEXED_DB: false,          // Phase 4
  USE_VIRTUAL_SCROLL: false,      // Phase 6
};

// 使用方式
if (FEATURE_FLAGS.USE_NEW_MESSAGE_LIST) {
  return <NewMessageList />;
} else {
  return <LegacyMessageList />;
}
```

---

## 附录 A: 文件变更清单

### 新增文件

```
src/
├── contexts/
│   └── ChatContext.jsx
├── hooks/
│   ├── useChat.js
│   ├── useMessages.js
│   ├── useToolPermission.js
│   ├── usePaginatedMessages.js
│   └── useMessageWindow.js
├── components/chat/
│   ├── ChatPage.jsx
│   ├── MessageList/
│   │   ├── index.jsx
│   │   ├── MessageItem.jsx
│   │   ├── UserMessage.jsx
│   │   ├── AssistantMessage.jsx
│   │   └── ...
│   ├── InputArea/
│   │   ├── index.jsx
│   │   └── ...
│   └── ToolPanel/
│       ├── index.jsx
│       └── ...
├── db/
│   └── index.js
└── config/
    └── featureFlags.js

server/
├── sdk/
│   ├── BaseAdapter.js
│   ├── ClaudeAdapter.js
│   ├── CodexAdapter.js
│   └── SDKManager.js
└── routes/
    └── messages.js

test/
├── setup.js
├── hooks/
│   └── useMessages.test.js
└── integration/
    └── chat.test.js
```

### 修改文件

```
src/components/ChatInterface.jsx  → 标记废弃，添加迁移提示
src/App.jsx                       → 添加新路由
package.json                      → 添加新依赖
vite.config.js                    → 添加测试配置
```

### 删除文件（Phase 完成后）

```
src/components/ChatInterface.jsx  → 完全移除（Phase 3 完成后）
```

---

## 附录 B: 依赖变更

### 新增依赖

```json
{
  "dependencies": {
    "dexie": "^3.2.4",
    "react-window": "^1.8.9",
    "react-virtualized-auto-sizer": "^1.0.20"
  },
  "devDependencies": {
    "vitest": "^1.2.0",
    "@testing-library/react": "^14.1.0",
    "@testing-library/jest-dom": "^6.2.0",
    "playwright": "^1.40.0"
  }
}
```

---

## 附录 C: 检查清单

### Phase 完成检查清单

- [ ] 所有新代码有单元测试
- [ ] 所有公开 API 有文档注释
- [ ] 性能基准测试通过
- [ ] 代码评审通过
- [ ] 功能验收通过
- [ ] 回滚测试验证

---

*文档版本: 1.0*
*最后更新: 2026-01-16*
