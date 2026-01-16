import React, { memo } from 'react';
import { Info, AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';

/**
 * 系统消息组件
 */
const SystemMessage = memo(function SystemMessage({ message }) {
  const { content, subType = 'info' } = message;

  const config = getMessageConfig(subType);
  const Icon = config.icon;

  return (
    <div className={`flex items-start gap-2 mb-4 mx-auto max-w-[80%] ${config.containerClass}`}>
      <div className={`p-1 rounded-full ${config.iconBgClass}`}>
        <Icon size={14} className={config.iconClass} />
      </div>

      <div className={`text-sm ${config.textClass}`}>
        {content}
      </div>
    </div>
  );
});

/**
 * 获取消息配置
 */
function getMessageConfig(subType) {
  switch (subType) {
    case 'error':
      return {
        icon: AlertCircle,
        containerClass: 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3',
        iconBgClass: 'bg-red-100 dark:bg-red-800',
        iconClass: 'text-red-500',
        textClass: 'text-red-700 dark:text-red-300',
      };

    case 'warning':
      return {
        icon: AlertTriangle,
        containerClass: 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3',
        iconBgClass: 'bg-yellow-100 dark:bg-yellow-800',
        iconClass: 'text-yellow-500',
        textClass: 'text-yellow-700 dark:text-yellow-300',
      };

    case 'success':
      return {
        icon: CheckCircle,
        containerClass: 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3',
        iconBgClass: 'bg-green-100 dark:bg-green-800',
        iconClass: 'text-green-500',
        textClass: 'text-green-700 dark:text-green-300',
      };

    case 'info':
    default:
      return {
        icon: Info,
        containerClass: 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3',
        iconBgClass: 'bg-blue-100 dark:bg-blue-800',
        iconClass: 'text-blue-500',
        textClass: 'text-blue-700 dark:text-blue-300',
      };
  }
}

export default SystemMessage;
