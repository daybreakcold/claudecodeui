import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useToolPermission } from '../../src/hooks/useToolPermission';

describe('useToolPermission', () => {
  let mockWs;

  beforeEach(() => {
    mockWs = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    };
  });

  it('should initialize with empty pending requests', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    expect(result.current.pendingRequests.size).toBe(0);
    expect(result.current.hasPendingRequests).toBe(false);
    expect(result.current.pendingCount).toBe(0);
  });

  it('should handle permission request', () => {
    const onPermissionRequest = vi.fn();
    const { result } = renderHook(() => useToolPermission({
      ws: mockWs,
      onPermissionRequest,
    }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: { command: 'ls' },
        context: {},
      });
    });

    expect(result.current.pendingRequests.size).toBe(1);
    expect(result.current.hasPendingRequests).toBe(true);
    expect(onPermissionRequest).toHaveBeenCalled();
  });

  it('should approve permission request', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: { command: 'ls' },
      });
    });

    expect(result.current.pendingRequests.size).toBe(1);

    act(() => {
      result.current.approvePermission('req-1');
    });

    expect(result.current.pendingRequests.size).toBe(0);
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('"approved":true'));
  });

  it('should deny permission request', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: { command: 'rm -rf' },
      });
    });

    act(() => {
      result.current.denyPermission('req-1', 'Dangerous command');
    });

    expect(result.current.pendingRequests.size).toBe(0);
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('"approved":false'));
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('Dangerous command'));
  });

  it('should approve all pending requests', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: { command: 'ls' },
      });
      result.current.handlePermissionRequest({
        requestId: 'req-2',
        toolName: 'Read',
        input: { file: 'test.txt' },
      });
    });

    expect(result.current.pendingCount).toBe(2);

    act(() => {
      result.current.approveAll();
    });

    expect(result.current.pendingCount).toBe(0);
    expect(mockWs.send).toHaveBeenCalledTimes(2);
  });

  it('should deny all pending requests', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: {},
      });
      result.current.handlePermissionRequest({
        requestId: 'req-2',
        toolName: 'Read',
        input: {},
      });
    });

    act(() => {
      result.current.denyAll();
    });

    expect(result.current.pendingCount).toBe(0);
  });

  it('should get pending requests list', () => {
    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: { command: 'ls' },
      });
    });

    const list = result.current.getPendingRequestsList();

    expect(list).toHaveLength(1);
    expect(list[0].requestId).toBe('req-1');
    expect(list[0].toolName).toBe('Bash');
  });

  it('should not send if WebSocket is not connected', () => {
    mockWs.readyState = WebSocket.CLOSED;

    const { result } = renderHook(() => useToolPermission({ ws: mockWs }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: {},
      });
    });

    act(() => {
      result.current.approvePermission('req-1');
    });

    expect(mockWs.send).not.toHaveBeenCalled();
  });

  it('should timeout after specified duration', async () => {
    vi.useFakeTimers();

    const { result } = renderHook(() => useToolPermission({
      ws: mockWs,
      timeout: 1000, // 1 second for testing
    }));

    act(() => {
      result.current.handlePermissionRequest({
        requestId: 'req-1',
        toolName: 'Bash',
        input: {},
      });
    });

    expect(result.current.pendingCount).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1100);
    });

    expect(result.current.pendingCount).toBe(0);
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('"approved":false'));

    vi.useRealTimers();
  });
});
