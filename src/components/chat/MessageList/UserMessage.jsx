import React, { memo, useState } from 'react';
import { User, Pencil } from 'lucide-react';

/**
 * 用户消息组件
 */
const UserMessage = memo(function UserMessage({
  message,
  onEdit,
}) {
  const [showActions, setShowActions] = useState(false);
  const { content, attachments, timestamp } = message;

  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div
      className="flex justify-end mb-4 group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="max-w-[80%] flex flex-col items-end">
        {/* 附件预览 */}
        {attachments && attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2 justify-end">
            {attachments.map((attachment, index) => (
              <AttachmentPreview key={index} attachment={attachment} />
            ))}
          </div>
        )}

        {/* 消息内容 */}
        <div className="relative">
          <div className="bg-blue-500 text-white px-4 py-2 rounded-2xl rounded-br-md">
            <p className="whitespace-pre-wrap break-words">{content}</p>
          </div>

          {/* 操作按钮 */}
          {showActions && onEdit && (
            <div className="absolute -left-10 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onEdit(message)}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                title="编辑"
              >
                <Pencil size={14} className="text-gray-500" />
              </button>
            </div>
          )}
        </div>

        {/* 时间戳 */}
        {formattedTime && (
          <span className="text-xs text-gray-400 mt-1">{formattedTime}</span>
        )}
      </div>

      {/* 用户头像 */}
      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center ml-2 flex-shrink-0">
        <User size={16} className="text-white" />
      </div>
    </div>
  );
});

/**
 * 附件预览组件
 */
function AttachmentPreview({ attachment }) {
  const { type, name, preview } = attachment;

  if (type?.startsWith('image/') && preview) {
    return (
      <img
        src={preview}
        alt={name}
        className="max-w-[200px] max-h-[150px] rounded-lg object-cover"
      />
    );
  }

  return (
    <div className="bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-lg text-sm">
      {name}
    </div>
  );
}

export default UserMessage;
