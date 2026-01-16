import React, { memo, useState } from 'react';
import { Brain, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * 思考块组件
 * 显示 AI 的思考过程
 */
const ThinkingBlock = memo(function ThinkingBlock({
  content,
  isStreaming = false,
}) {
  const [expanded, setExpanded] = useState(false);

  // 内容预览（折叠时显示前100字符）
  const preview = content?.length > 100
    ? content.substring(0, 100) + '...'
    : content;

  return (
    <div className="mb-4 ml-10">
      <div className="border border-purple-200 dark:border-purple-800 rounded-lg overflow-hidden bg-purple-50 dark:bg-purple-900/20">
        {/* 头部 */}
        <div
          className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-purple-500" />
            <span className="text-sm font-medium text-purple-700 dark:text-purple-300">
              思考中
            </span>
            {isStreaming && (
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
            )}
          </div>

          <button className="text-purple-500 hover:text-purple-700">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {/* 内容 */}
        <div className="px-3 pb-3">
          <div className={`text-sm text-purple-700 dark:text-purple-300 whitespace-pre-wrap ${
            !expanded ? 'line-clamp-2' : ''
          }`}>
            {expanded ? content : preview}
          </div>

          {/* 流式指示器 */}
          {isStreaming && expanded && (
            <span className="inline-block w-2 h-4 bg-purple-500 animate-pulse ml-1" />
          )}
        </div>
      </div>
    </div>
  );
});

export default ThinkingBlock;
