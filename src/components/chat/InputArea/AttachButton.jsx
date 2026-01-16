import React, { useRef } from 'react';
import { Paperclip } from 'lucide-react';

/**
 * 附件按钮组件
 */
export default function AttachButton({
  onFilesSelected,
  disabled = false,
  accept = 'image/*,text/*,application/pdf',
  multiple = true,
}) {
  const inputRef = useRef(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onFilesSelected?.(files);
    }
    // 重置 input 以允许选择相同文件
    e.target.value = '';
  };

  return (
    <>
      <button
        onClick={handleClick}
        disabled={disabled}
        className={`
          p-2 rounded-lg transition-colors
          ${disabled
            ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
          }
        `}
        title="添加附件"
      >
        <Paperclip size={20} />
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />
    </>
  );
}
