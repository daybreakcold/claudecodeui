import React from 'react';
import { X, FileText, Image, File } from 'lucide-react';

/**
 * 附件预览组件
 */
export default function AttachmentPreview({
  attachments = [],
  onRemove,
}) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mb-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
      {attachments.map((attachment, index) => (
        <AttachmentItem
          key={attachment.id || index}
          attachment={attachment}
          onRemove={() => onRemove?.(index)}
        />
      ))}
    </div>
  );
}

/**
 * 单个附件项
 */
function AttachmentItem({ attachment, onRemove }) {
  const { type, name, preview, size } = attachment;
  const isImage = type?.startsWith('image/');

  // 格式化文件大小
  const formattedSize = formatFileSize(size);

  return (
    <div className="relative group">
      {isImage && preview ? (
        // 图片预览
        <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700">
          <img
            src={preview}
            alt={name}
            className="w-full h-full object-cover"
          />
          {/* 删除按钮 */}
          <button
            onClick={onRemove}
            className="absolute top-1 right-1 p-1 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X size={12} className="text-white" />
          </button>
        </div>
      ) : (
        // 文件预览
        <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg max-w-[200px]">
          <FileIcon type={type} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-gray-700 dark:text-gray-300">
              {name}
            </p>
            {size && (
              <p className="text-xs text-gray-500">{formattedSize}</p>
            )}
          </div>
          <button
            onClick={onRemove}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
          >
            <X size={14} className="text-gray-500" />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * 文件图标
 */
function FileIcon({ type }) {
  if (type?.startsWith('image/')) {
    return <Image size={20} className="text-blue-500" />;
  }
  if (type?.startsWith('text/') || type === 'application/json') {
    return <FileText size={20} className="text-green-500" />;
  }
  return <File size={20} className="text-gray-500" />;
}

/**
 * 格式化文件大小
 */
function formatFileSize(bytes) {
  if (!bytes) return '';

  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}
