import { useState, useCallback, useEffect } from 'react';

/**
 * 生成唯一ID
 */
function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 附件管理 Hook
 * @param {Object} options - 配置选项
 * @param {number} options.maxSize - 最大文件大小(字节)，默认10MB
 * @param {number} options.maxCount - 最大附件数量，默认10
 * @param {Array} options.allowedTypes - 允许的文件类型
 * @param {function} options.onError - 错误回调
 */
export function useAttachments({
  maxSize = 10 * 1024 * 1024, // 10MB
  maxCount = 10,
  allowedTypes = ['image/*', 'text/*', 'application/pdf'],
  onError
} = {}) {
  const [attachments, setAttachments] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * 验证文件
   */
  const validateFile = useCallback((file) => {
    // 检查大小
    if (file.size > maxSize) {
      const sizeMB = (maxSize / (1024 * 1024)).toFixed(1);
      throw new Error(`File size exceeds ${sizeMB}MB limit`);
    }

    // 检查类型
    if (allowedTypes.length > 0) {
      const isAllowed = allowedTypes.some(type => {
        if (type.endsWith('/*')) {
          const category = type.replace('/*', '');
          return file.type.startsWith(category);
        }
        return file.type === type;
      });

      if (!isAllowed) {
        throw new Error(`File type ${file.type} is not allowed`);
      }
    }

    return true;
  }, [maxSize, allowedTypes]);

  /**
   * 添加附件
   */
  const addAttachment = useCallback(async (file) => {
    if (attachments.length >= maxCount) {
      const err = new Error(`Maximum ${maxCount} attachments allowed`);
      setError(err);
      onError?.(err);
      return null;
    }

    try {
      validateFile(file);
      setError(null);

      // 创建预览URL
      const preview = file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : null;

      const attachment = {
        id: generateId(),
        file,
        name: file.name,
        type: file.type,
        size: file.size,
        preview,
        addedAt: Date.now(),
      };

      setAttachments(prev => [...prev, attachment]);
      return attachment;
    } catch (err) {
      setError(err);
      onError?.(err);
      return null;
    }
  }, [attachments.length, maxCount, validateFile, onError]);

  /**
   * 批量添加附件
   */
  const addAttachments = useCallback(async (files) => {
    const results = [];
    for (const file of files) {
      const result = await addAttachment(file);
      if (result) {
        results.push(result);
      }
    }
    return results;
  }, [addAttachment]);

  /**
   * 移除附件
   */
  const removeAttachment = useCallback((id) => {
    setAttachments(prev => {
      const attachment = prev.find(a => a.id === id);

      // 释放预览URL
      if (attachment?.preview) {
        URL.revokeObjectURL(attachment.preview);
      }

      return prev.filter(a => a.id !== id);
    });
  }, []);

  /**
   * 按索引移除附件
   */
  const removeAttachmentByIndex = useCallback((index) => {
    setAttachments(prev => {
      const attachment = prev[index];

      // 释放预览URL
      if (attachment?.preview) {
        URL.revokeObjectURL(attachment.preview);
      }

      return prev.filter((_, i) => i !== index);
    });
  }, []);

  /**
   * 清空所有附件
   */
  const clearAttachments = useCallback(() => {
    // 释放所有预览URL
    attachments.forEach(attachment => {
      if (attachment.preview) {
        URL.revokeObjectURL(attachment.preview);
      }
    });

    setAttachments([]);
  }, [attachments]);

  /**
   * 从剪贴板添加
   */
  const addFromClipboard = useCallback(async (clipboardData) => {
    if (!clipboardData?.items) return [];

    const files = [];
    for (const item of clipboardData.items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }

    return addAttachments(files);
  }, [addAttachments]);

  /**
   * 从拖放添加
   */
  const addFromDrop = useCallback(async (dataTransfer) => {
    if (!dataTransfer?.files) return [];

    const files = Array.from(dataTransfer.files);
    return addAttachments(files);
  }, [addAttachments]);

  /**
   * 获取用于发送的附件数据
   */
  const getAttachmentsForSend = useCallback(async () => {
    const results = [];

    for (const attachment of attachments) {
      try {
        // 将文件转换为 base64
        const base64 = await fileToBase64(attachment.file);
        results.push({
          name: attachment.name,
          type: attachment.type,
          size: attachment.size,
          data: base64,
        });
      } catch (err) {
        console.error('Failed to convert attachment:', err);
      }
    }

    return results;
  }, [attachments]);

  /**
   * 清理 - 组件卸载时释放资源
   */
  useEffect(() => {
    return () => {
      attachments.forEach(attachment => {
        if (attachment.preview) {
          URL.revokeObjectURL(attachment.preview);
        }
      });
    };
  }, []);

  return {
    attachments,
    isUploading,
    error,
    addAttachment,
    addAttachments,
    removeAttachment,
    removeAttachmentByIndex,
    clearAttachments,
    addFromClipboard,
    addFromDrop,
    getAttachmentsForSend,
    hasAttachments: attachments.length > 0,
    count: attachments.length,
    canAddMore: attachments.length < maxCount,
  };
}

/**
 * 将文件转换为 base64
 */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default useAttachments;
