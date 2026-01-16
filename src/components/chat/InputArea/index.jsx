import React, { useCallback, useRef, useEffect } from 'react';
import TextInput from './TextInput';
import AttachmentPreview from './AttachmentPreview';
import SendButton from './SendButton';
import AttachButton from './AttachButton';

/**
 * 输入区域组件
 * 包含文本输入、附件预览和发送按钮
 */
export default function InputArea({
  value = '',
  onChange,
  onSend,
  onAbort,
  attachments = [],
  onAddAttachment,
  onRemoveAttachment,
  isStreaming = false,
  disabled = false,
  placeholder = '输入消息... (Cmd+Enter 发送)',
}) {
  const inputRef = useRef(null);

  // 发送消息
  const handleSend = useCallback(() => {
    if (!value.trim() && attachments.length === 0) return;
    if (isStreaming) return;

    onSend?.({
      content: value,
      attachments: [...attachments],
    });
  }, [value, attachments, isStreaming, onSend]);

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
          onAddAttachment?.({
            id: crypto.randomUUID?.() || Date.now().toString(),
            type: file.type,
            name: file.name || 'pasted-image.png',
            size: file.size,
            file,
            preview: URL.createObjectURL(file),
          });
        }
      }
    }
  }, [onAddAttachment]);

  // 文件选择处理
  const handleFilesSelected = useCallback((files) => {
    files.forEach(file => {
      const attachment = {
        id: crypto.randomUUID?.() || Date.now().toString(),
        type: file.type,
        name: file.name,
        size: file.size,
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      };
      onAddAttachment?.(attachment);
    });
  }, [onAddAttachment]);

  // 自动聚焦
  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  // 判断是否可发送
  const canSend = (value.trim() || attachments.length > 0) && !disabled;

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
      {/* 附件预览 */}
      <AttachmentPreview
        attachments={attachments}
        onRemove={onRemoveAttachment}
      />

      {/* 输入区域 */}
      <div className="flex items-end gap-2">
        {/* 附件按钮 */}
        <AttachButton
          onFilesSelected={handleFilesSelected}
          disabled={disabled || isStreaming}
        />

        {/* 文本输入 */}
        <div className="flex-1">
          <TextInput
            ref={inputRef}
            value={value}
            onChange={onChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled}
            maxRows={6}
          />
        </div>

        {/* 发送/停止按钮 */}
        <SendButton
          onClick={isStreaming ? onAbort : handleSend}
          isStreaming={isStreaming}
          disabled={!canSend}
        />
      </div>

      {/* 快捷键提示 */}
      <div className="flex justify-end mt-1">
        <span className="text-xs text-gray-400">
          {isStreaming ? 'Esc 停止' : 'Cmd+Enter 发送'}
        </span>
      </div>
    </div>
  );
}

// 导出子组件
export { default as TextInput } from './TextInput';
export { default as AttachmentPreview } from './AttachmentPreview';
export { default as SendButton } from './SendButton';
export { default as AttachButton } from './AttachButton';
