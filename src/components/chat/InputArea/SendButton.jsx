import React from 'react';
import { Send, Square } from 'lucide-react';

/**
 * 发送/停止按钮组件
 */
export default function SendButton({
  onClick,
  isStreaming = false,
  disabled = false,
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled && !isStreaming}
      className={`
        p-2 rounded-lg transition-all
        ${isStreaming
          ? 'bg-red-500 hover:bg-red-600 text-white'
          : disabled
            ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
            : 'bg-blue-500 hover:bg-blue-600 text-white'
        }
      `}
      title={isStreaming ? '停止生成' : '发送消息'}
    >
      {isStreaming ? (
        <Square size={20} fill="currentColor" />
      ) : (
        <Send size={20} />
      )}
    </button>
  );
}
