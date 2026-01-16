import React from 'react';
import { X, Shield, CheckCircle, XCircle } from 'lucide-react';
import PermissionRequest from './PermissionRequest';

/**
 * 工具面板组件
 * 显示待处理的权限请求和工具执行状态
 */
export default function ToolPanel({
  isOpen = false,
  onClose,
  pendingRequests = [],
  permissionHistory = [],
  onApprove,
  onDeny,
  onApproveAll,
  onDenyAll,
}) {
  if (!isOpen) return null;

  const hasPending = pendingRequests.length > 0;

  return (
    <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex flex-col h-full">
      {/* 头部 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Shield size={20} className="text-blue-500" />
          <h2 className="font-medium">工具权限</h2>
          {hasPending && (
            <span className="px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 rounded-full">
              {pendingRequests.length}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
        >
          <X size={18} className="text-gray-500" />
        </button>
      </div>

      {/* 内容 */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* 待处理请求 */}
        {hasPending && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                待处理请求
              </h3>
              {pendingRequests.length > 1 && (
                <div className="flex gap-2">
                  <button
                    onClick={onDenyAll}
                    className="text-xs text-red-500 hover:underline"
                  >
                    全部拒绝
                  </button>
                  <button
                    onClick={onApproveAll}
                    className="text-xs text-green-500 hover:underline"
                  >
                    全部批准
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <PermissionRequest
                  key={request.requestId}
                  request={request}
                  onApprove={onApprove}
                  onDeny={onDeny}
                />
              ))}
            </div>
          </div>
        )}

        {/* 历史记录 */}
        {permissionHistory.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              历史记录
            </h3>
            <div className="space-y-2">
              {permissionHistory.slice(-10).reverse().map((record, index) => (
                <HistoryItem key={record.requestId || index} record={record} />
              ))}
            </div>
          </div>
        )}

        {/* 空状态 */}
        {!hasPending && permissionHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Shield size={48} className="mb-4 opacity-30" />
            <p className="text-sm">暂无权限请求</p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 历史记录项组件
 */
function HistoryItem({ record }) {
  const { toolName, approved, timestamp, reason } = record;

  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-800 rounded">
      {approved ? (
        <CheckCircle size={16} className="text-green-500" />
      ) : (
        <XCircle size={16} className="text-red-500" />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{toolName}</p>
        {reason && (
          <p className="text-xs text-gray-500 truncate">{reason}</p>
        )}
      </div>
      <span className="text-xs text-gray-400">{formattedTime}</span>
    </div>
  );
}

// 导出子组件
export { default as PermissionRequest } from './PermissionRequest';
