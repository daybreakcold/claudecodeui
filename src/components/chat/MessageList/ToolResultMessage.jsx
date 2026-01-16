import React, { memo, useState } from 'react';
import { Terminal, FileCode, Check, X, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * 工具结果消息组件
 */
const ToolResultMessage = memo(function ToolResultMessage({ message }) {
  const [expanded, setExpanded] = useState(false);
  const { toolName, input, result, isError, toolUseId } = message;

  // 获取工具图标
  const ToolIcon = getToolIcon(toolName);

  // 格式化输入
  const formattedInput = formatToolInput(toolName, input);

  // 格式化输出
  const formattedOutput = formatToolOutput(result);

  // 判断是否需要折叠
  const shouldCollapse = formattedOutput.length > 500;

  return (
    <div className="mb-4 ml-10">
      <div className={`border rounded-lg overflow-hidden ${
        isError
          ? 'border-red-300 dark:border-red-800'
          : 'border-gray-200 dark:border-gray-700'
      }`}>
        {/* 头部 */}
        <div
          className={`flex items-center justify-between px-3 py-2 cursor-pointer ${
            isError
              ? 'bg-red-50 dark:bg-red-900/20'
              : 'bg-gray-50 dark:bg-gray-800'
          }`}
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-center gap-2">
            <ToolIcon size={16} className={isError ? 'text-red-500' : 'text-blue-500'} />
            <span className="font-medium text-sm">{toolName}</span>
            {isError ? (
              <X size={14} className="text-red-500" />
            ) : (
              <Check size={14} className="text-green-500" />
            )}
          </div>

          <button className="text-gray-500 hover:text-gray-700">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {/* 输入部分 */}
        {expanded && formattedInput && (
          <div className="border-t border-gray-200 dark:border-gray-700">
            <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800/50 text-xs text-gray-500">
              输入
            </div>
            <div className="p-3">
              <ToolInput toolName={toolName} input={input} />
            </div>
          </div>
        )}

        {/* 输出部分 */}
        <div className="border-t border-gray-200 dark:border-gray-700">
          {expanded && (
            <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800/50 text-xs text-gray-500">
              输出
            </div>
          )}
          <div className={`p-3 ${!expanded && shouldCollapse ? 'max-h-[100px] overflow-hidden' : ''}`}>
            <ToolOutput
              toolName={toolName}
              output={result}
              isError={isError}
              truncated={!expanded && shouldCollapse}
            />
          </div>

          {/* 展开/折叠提示 */}
          {shouldCollapse && !expanded && (
            <div
              className="px-3 py-2 text-center text-xs text-blue-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
              onClick={() => setExpanded(true)}
            >
              <Eye size={14} className="inline mr-1" />
              点击查看完整输出
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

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
 * 格式化工具输入
 */
function formatToolInput(toolName, input) {
  if (!input) return null;
  if (typeof input === 'string') return input;
  return JSON.stringify(input, null, 2);
}

/**
 * 格式化工具输出
 */
function formatToolOutput(output) {
  if (!output) return '';
  if (typeof output === 'string') return output;
  return JSON.stringify(output, null, 2);
}

/**
 * 工具输入组件
 */
function ToolInput({ toolName, input }) {
  if (!input) return null;

  // Bash 命令
  if (toolName?.toLowerCase() === 'bash' && input.command) {
    return (
      <SyntaxHighlighter
        language="bash"
        style={oneDark}
        className="!text-sm"
      >
        {input.command}
      </SyntaxHighlighter>
    );
  }

  // 文件操作
  if (['read', 'write', 'edit'].includes(toolName?.toLowerCase())) {
    return (
      <div className="text-sm">
        {input.file_path && (
          <div className="text-gray-600 dark:text-gray-400">
            文件: <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">{input.file_path}</code>
          </div>
        )}
        {input.content && (
          <SyntaxHighlighter
            language={getLanguageFromPath(input.file_path)}
            style={oneDark}
            className="!text-sm mt-2"
          >
            {input.content}
          </SyntaxHighlighter>
        )}
      </div>
    );
  }

  // 默认 JSON 显示
  return (
    <pre className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded overflow-x-auto">
      {JSON.stringify(input, null, 2)}
    </pre>
  );
}

/**
 * 工具输出组件
 */
function ToolOutput({ toolName, output, isError, truncated }) {
  if (!output) return <span className="text-gray-400">无输出</span>;

  const content = typeof output === 'string' ? output : JSON.stringify(output, null, 2);

  return (
    <pre className={`text-xs whitespace-pre-wrap break-all ${
      isError ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'
    } ${truncated ? 'line-clamp-4' : ''}`}>
      {content}
    </pre>
  );
}

/**
 * 根据文件路径获取语言
 */
function getLanguageFromPath(filePath) {
  if (!filePath) return 'text';

  const ext = filePath.split('.').pop()?.toLowerCase();
  const languageMap = {
    js: 'javascript',
    jsx: 'jsx',
    ts: 'typescript',
    tsx: 'tsx',
    py: 'python',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    h: 'c',
    hpp: 'cpp',
    css: 'css',
    scss: 'scss',
    html: 'html',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    md: 'markdown',
    sql: 'sql',
    sh: 'bash',
    bash: 'bash',
  };

  return languageMap[ext] || 'text';
}

export default ToolResultMessage;
