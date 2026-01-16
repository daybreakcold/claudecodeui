import React, { useState } from 'react';
import { Shield, Check, X, Terminal, FileCode, AlertTriangle } from 'lucide-react';

/**
 * 权限请求组件
 * 显示工具权限请求并允许用户批准或拒绝
 */
export default function PermissionRequest({
  request,
  onApprove,
  onDeny,
  isLoading = false,
}) {
  const [showDetails, setShowDetails] = useState(false);
  const { requestId, toolName, input, context } = request;

  // 获取工具图标
  const ToolIcon = getToolIcon(toolName);

  // 判断是否为危险操作
  const isDangerous = checkDangerousOperation(toolName, input);

  return (
    <div className={`border rounded-lg overflow-hidden ${
      isDangerous
        ? 'border-red-300 dark:border-red-700'
        : 'border-yellow-300 dark:border-yellow-700'
    }`}>
      {/* 头部 */}
      <div className={`flex items-center justify-between px-4 py-3 ${
        isDangerous
          ? 'bg-red-50 dark:bg-red-900/20'
          : 'bg-yellow-50 dark:bg-yellow-900/20'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${
            isDangerous
              ? 'bg-red-100 dark:bg-red-800'
              : 'bg-yellow-100 dark:bg-yellow-800'
          }`}>
            <Shield size={20} className={isDangerous ? 'text-red-500' : 'text-yellow-500'} />
          </div>
          <div>
            <h3 className="font-medium text-gray-900 dark:text-gray-100">
              权限请求
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              请求使用 <strong>{toolName}</strong> 工具
            </p>
          </div>
        </div>

        {isDangerous && (
          <div className="flex items-center gap-1 text-red-500 text-sm">
            <AlertTriangle size={16} />
            <span>危险操作</span>
          </div>
        )}
      </div>

      {/* 操作详情 */}
      <div className="px-4 py-3 bg-white dark:bg-gray-800">
        <div className="flex items-start gap-3">
          <ToolIcon size={20} className="text-gray-500 mt-0.5" />
          <div className="flex-1 min-w-0">
            <ToolInputDisplay toolName={toolName} input={input} />
          </div>
        </div>

        {/* 展开详情 */}
        {showDetails && context && (
          <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded text-xs">
            <pre className="whitespace-pre-wrap break-all text-gray-600 dark:text-gray-400">
              {JSON.stringify(context, null, 2)}
            </pre>
          </div>
        )}

        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-xs text-blue-500 mt-2 hover:underline"
        >
          {showDetails ? '隐藏详情' : '查看详情'}
        </button>
      </div>

      {/* 操作按钮 */}
      <div className="flex border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={() => onDeny?.(requestId)}
          disabled={isLoading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
        >
          <X size={18} />
          <span>拒绝</span>
        </button>
        <div className="w-px bg-gray-200 dark:bg-gray-700" />
        <button
          onClick={() => onApprove?.(requestId)}
          disabled={isLoading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors disabled:opacity-50"
        >
          <Check size={18} />
          <span>批准</span>
        </button>
      </div>
    </div>
  );
}

/**
 * 工具输入显示组件
 */
function ToolInputDisplay({ toolName, input }) {
  if (!input) return <span className="text-gray-400">无输入参数</span>;

  // Bash 命令
  if (toolName?.toLowerCase() === 'bash' && input.command) {
    return (
      <div className="bg-gray-900 text-green-400 px-3 py-2 rounded font-mono text-sm overflow-x-auto">
        $ {input.command}
      </div>
    );
  }

  // 文件操作
  if (['read', 'write', 'edit'].includes(toolName?.toLowerCase())) {
    return (
      <div className="space-y-1">
        {input.file_path && (
          <div className="text-sm">
            <span className="text-gray-500">文件: </span>
            <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">{input.file_path}</code>
          </div>
        )}
        {input.content && (
          <div className="mt-2 text-sm text-gray-500">
            内容: {input.content.length} 字符
          </div>
        )}
      </div>
    );
  }

  // 默认 JSON 显示
  return (
    <pre className="text-xs bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">
      {JSON.stringify(input, null, 2)}
    </pre>
  );
}

/**
 * 获取工具图标
 */
function getToolIcon(toolName) {
  switch (toolName?.toLowerCase()) {
    case 'bash':
    case 'terminal':
      return Terminal;
    case 'read':
    case 'write':
    case 'edit':
      return FileCode;
    default:
      return Terminal;
  }
}

/**
 * 检查是否为危险操作
 */
function checkDangerousOperation(toolName, input) {
  if (toolName?.toLowerCase() !== 'bash') return false;

  const command = input?.command || '';
  const dangerousPatterns = [
    /rm\s+(-rf?|--force|--recursive)/i,
    /sudo\s+/i,
    /chmod\s+777/i,
    /mkfs/i,
    /dd\s+if=/i,
    />\s*\/dev\//i,
    /curl.*\|\s*(ba)?sh/i,
    /wget.*\|\s*(ba)?sh/i,
  ];

  return dangerousPatterns.some(pattern => pattern.test(command));
}
