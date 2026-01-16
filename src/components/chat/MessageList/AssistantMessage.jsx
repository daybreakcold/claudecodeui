import React, { memo, useState, useMemo } from 'react';
import { Bot, Copy, Check, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * AI助手消息组件
 */
const AssistantMessage = memo(function AssistantMessage({
  message,
  isStreaming = false,
  onRetry,
  onCopy,
}) {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { content, timestamp, model } = message;

  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  // 处理复制
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy?.(content);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // 处理重试
  const handleRetry = () => {
    onRetry?.(message);
  };

  // 判断内容是否较长
  const isLongContent = content?.length > 1000;

  return (
    <div className="flex mb-4 group">
      {/* AI头像 */}
      <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center mr-2 flex-shrink-0">
        <Bot size={16} className="text-white" />
      </div>

      <div className="max-w-[80%] flex flex-col">
        {/* 消息内容 */}
        <div className="relative bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-2xl rounded-bl-md">
          {/* 模型标签 */}
          {model && (
            <span className="text-xs text-gray-400 mb-1 block">{model}</span>
          )}

          {/* Markdown 渲染 */}
          <div className={`prose dark:prose-invert max-w-none ${collapsed ? 'max-h-[200px] overflow-hidden' : ''}`}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code: CodeBlock,
                pre: ({ children }) => <>{children}</>,
              }}
            >
              {content || ''}
            </ReactMarkdown>
          </div>

          {/* 折叠按钮 */}
          {isLongContent && (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="flex items-center gap-1 text-xs text-blue-500 mt-2"
            >
              {collapsed ? (
                <>展开 <ChevronDown size={14} /></>
              ) : (
                <>收起 <ChevronUp size={14} /></>
              )}
            </button>
          )}

          {/* 流式指示器 */}
          {isStreaming && (
            <span className="inline-block w-2 h-4 bg-purple-500 animate-pulse ml-1" />
          )}
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-gray-400">{formattedTime}</span>

          {!isStreaming && (
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                title="复制"
              >
                {copied ? (
                  <Check size={14} className="text-green-500" />
                ) : (
                  <Copy size={14} className="text-gray-500" />
                )}
              </button>

              {onRetry && (
                <button
                  onClick={handleRetry}
                  className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                  title="重试"
                >
                  <RotateCcw size={14} className="text-gray-500" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

/**
 * 代码块组件
 */
function CodeBlock({ node, inline, className, children, ...props }) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const code = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  if (inline) {
    return (
      <code className="bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-sm" {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="relative group/code my-2">
      {/* 语言标签和复制按钮 */}
      <div className="flex items-center justify-between bg-gray-700 px-3 py-1 rounded-t text-xs text-gray-300">
        <span>{language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-white"
        >
          {copied ? (
            <><Check size={12} /> 已复制</>
          ) : (
            <><Copy size={12} /> 复制</>
          )}
        </button>
      </div>

      {/* 代码内容 */}
      <SyntaxHighlighter
        style={oneDark}
        language={language || 'text'}
        PreTag="div"
        className="!mt-0 !rounded-t-none"
        {...props}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

export default AssistantMessage;
