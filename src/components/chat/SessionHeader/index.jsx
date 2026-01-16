import React from 'react';
import { Bot, Settings, MoreVertical, RefreshCw, Trash2 } from 'lucide-react';

/**
 * 会话头部组件
 */
export default function SessionHeader({
  projectName,
  sessionId,
  agentType = 'claude',
  model,
  isConnected = true,
  onNewSession,
  onClearSession,
  onOpenSettings,
}) {
  const agentConfig = getAgentConfig(agentType);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {/* 左侧：项目和会话信息 */}
      <div className="flex items-center gap-3">
        {/* Agent 图标 */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${agentConfig.bgClass}`}>
          {agentConfig.icon}
        </div>

        {/* 项目信息 */}
        <div>
          <h1 className="font-medium text-gray-900 dark:text-gray-100">
            {projectName || '新对话'}
          </h1>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className={agentConfig.textClass}>{agentConfig.name}</span>
            {model && (
              <>
                <span>•</span>
                <span>{model}</span>
              </>
            )}
            {/* 连接状态 */}
            <span className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span>{isConnected ? '已连接' : '未连接'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* 右侧：操作按钮 */}
      <div className="flex items-center gap-2">
        {/* 新会话 */}
        <button
          onClick={onNewSession}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title="新建会话"
        >
          <RefreshCw size={18} className="text-gray-500" />
        </button>

        {/* 清空会话 */}
        <button
          onClick={onClearSession}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title="清空会话"
        >
          <Trash2 size={18} className="text-gray-500" />
        </button>

        {/* 设置 */}
        <button
          onClick={onOpenSettings}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title="设置"
        >
          <Settings size={18} className="text-gray-500" />
        </button>
      </div>
    </div>
  );
}

/**
 * 获取 Agent 配置
 */
function getAgentConfig(agentType) {
  switch (agentType) {
    case 'claude':
      return {
        name: 'Claude',
        bgClass: 'bg-purple-100 dark:bg-purple-900',
        textClass: 'text-purple-600 dark:text-purple-400',
        icon: <Bot size={20} className="text-purple-500" />,
      };

    case 'codex':
      return {
        name: 'Codex',
        bgClass: 'bg-green-100 dark:bg-green-900',
        textClass: 'text-green-600 dark:text-green-400',
        icon: <Bot size={20} className="text-green-500" />,
      };

    case 'cursor':
      return {
        name: 'Cursor',
        bgClass: 'bg-blue-100 dark:bg-blue-900',
        textClass: 'text-blue-600 dark:text-blue-400',
        icon: <Bot size={20} className="text-blue-500" />,
      };

    default:
      return {
        name: 'AI',
        bgClass: 'bg-gray-100 dark:bg-gray-800',
        textClass: 'text-gray-600 dark:text-gray-400',
        icon: <Bot size={20} className="text-gray-500" />,
      };
  }
}
