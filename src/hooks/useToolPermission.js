import { useState, useCallback, useEffect, useRef } from 'react';

/**
 * 工具权限管理 Hook
 * @param {Object} options - 配置选项
 * @param {WebSocket} options.ws - WebSocket 连接
 * @param {function} options.onPermissionRequest - 权限请求回调
 * @param {number} options.timeout - 超时时间(毫秒)，默认55秒
 */
export function useToolPermission({
  ws,
  onPermissionRequest,
  timeout = 55000
} = {}) {
  const [pendingRequests, setPendingRequests] = useState(new Map());
  const timeoutRefs = useRef(new Map());
  const resolvers = useRef(new Map());

  /**
   * 处理权限请求
   */
  const handlePermissionRequest = useCallback((request) => {
    const { requestId, toolName, input, context } = request;

    // 存储请求信息
    setPendingRequests(prev => {
      const next = new Map(prev);
      next.set(requestId, {
        requestId,
        toolName,
        input,
        context,
        timestamp: Date.now(),
      });
      return next;
    });

    // 触发回调
    onPermissionRequest?.(request);

    // 设置超时
    const timeoutId = setTimeout(() => {
      respondToPermission(requestId, false, 'Timeout - no response within time limit');
    }, timeout);

    timeoutRefs.current.set(requestId, timeoutId);

    // 返回 Promise 以支持异步等待
    return new Promise((resolve) => {
      resolvers.current.set(requestId, resolve);
    });
  }, [onPermissionRequest, timeout]);

  /**
   * 响应权限请求
   */
  const respondToPermission = useCallback((requestId, approved, reason = '') => {
    // 清除超时
    const timeoutId = timeoutRefs.current.get(requestId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutRefs.current.delete(requestId);
    }

    // 获取请求信息
    const request = pendingRequests.get?.(requestId);

    // 移除待处理请求
    setPendingRequests(prev => {
      const next = new Map(prev);
      next.delete(requestId);
      return next;
    });

    // 发送响应到服务器
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'tool-permission-response',
        requestId,
        approved,
        reason,
      }));
    }

    // 解析 Promise
    const resolver = resolvers.current.get(requestId);
    if (resolver) {
      resolver({ approved, reason, request });
      resolvers.current.delete(requestId);
    }

    return { approved, reason, request };
  }, [ws, pendingRequests]);

  /**
   * 批准权限请求
   */
  const approvePermission = useCallback((requestId, reason = 'User approved') => {
    return respondToPermission(requestId, true, reason);
  }, [respondToPermission]);

  /**
   * 拒绝权限请求
   */
  const denyPermission = useCallback((requestId, reason = 'User denied') => {
    return respondToPermission(requestId, false, reason);
  }, [respondToPermission]);

  /**
   * 批准所有待处理请求
   */
  const approveAll = useCallback(() => {
    const requests = Array.from(pendingRequests.keys());
    requests.forEach(requestId => approvePermission(requestId, 'Batch approved'));
  }, [pendingRequests, approvePermission]);

  /**
   * 拒绝所有待处理请求
   */
  const denyAll = useCallback(() => {
    const requests = Array.from(pendingRequests.keys());
    requests.forEach(requestId => denyPermission(requestId, 'Batch denied'));
  }, [pendingRequests, denyPermission]);

  /**
   * 获取待处理请求列表
   */
  const getPendingRequestsList = useCallback(() => {
    return Array.from(pendingRequests.values());
  }, [pendingRequests]);

  /**
   * 清理
   */
  useEffect(() => {
    return () => {
      // 清除所有超时
      timeoutRefs.current.forEach(clearTimeout);
      timeoutRefs.current.clear();

      // 拒绝所有未处理的请求
      resolvers.current.forEach((resolve) => {
        resolve({ approved: false, reason: 'Component unmounted' });
      });
      resolvers.current.clear();
    };
  }, []);

  return {
    pendingRequests,
    handlePermissionRequest,
    respondToPermission,
    approvePermission,
    denyPermission,
    approveAll,
    denyAll,
    getPendingRequestsList,
    hasPendingRequests: pendingRequests.size > 0,
    pendingCount: pendingRequests.size,
  };
}

export default useToolPermission;
