import React, { forwardRef, useCallback, useRef, useEffect } from 'react';

/**
 * 文本输入组件
 * 支持自动调整高度的多行输入
 */
const TextInput = forwardRef(function TextInput({
  value,
  onChange,
  onKeyDown,
  onPaste,
  onFocus,
  onBlur,
  placeholder = '输入消息...',
  disabled = false,
  maxRows = 10,
  minRows = 1,
}, ref) {
  const textareaRef = useRef(null);
  const combinedRef = ref || textareaRef;

  // 自动调整高度
  const adjustHeight = useCallback(() => {
    const textarea = combinedRef.current;
    if (!textarea) return;

    // 重置高度以获取正确的 scrollHeight
    textarea.style.height = 'auto';

    // 计算行高
    const lineHeight = parseInt(getComputedStyle(textarea).lineHeight) || 24;
    const minHeight = lineHeight * minRows;
    const maxHeight = lineHeight * maxRows;

    // 设置新高度
    const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight);
    textarea.style.height = `${newHeight}px`;

    // 如果超过最大高度，显示滚动条
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [combinedRef, maxRows, minRows]);

  // 值变化时调整高度
  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  // 处理输入变化
  const handleChange = useCallback((e) => {
    onChange?.(e.target.value);
  }, [onChange]);

  // 处理键盘事件
  const handleKeyDown = useCallback((e) => {
    onKeyDown?.(e);
  }, [onKeyDown]);

  // 处理粘贴事件
  const handlePaste = useCallback((e) => {
    onPaste?.(e);
  }, [onPaste]);

  return (
    <textarea
      ref={combinedRef}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      disabled={disabled}
      rows={minRows}
      className={`
        w-full resize-none rounded-lg border border-gray-300 dark:border-gray-600
        bg-white dark:bg-gray-800 px-4 py-2
        text-gray-900 dark:text-gray-100
        placeholder-gray-400 dark:placeholder-gray-500
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
        disabled:opacity-50 disabled:cursor-not-allowed
        transition-colors
      `}
      style={{
        minHeight: `${24 * minRows + 16}px`, // lineHeight * rows + padding
      }}
    />
  );
});

export default TextInput;
