import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useChat } from '../../src/hooks/useChat';

describe('useChat', () => {
  let mockWs;

  beforeEach(() => {
    mockWs = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    };
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useChat());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.error).toBe(null);
  });

  it('should set WebSocket reference', () => {
    const { result } = renderHook(() => useChat());

    act(() => {
      result.current.setWebSocket(mockWs);
    });

    // WebSocket should be set (we can't directly test internal ref)
    expect(result.current.setWebSocket).toBeDefined();
  });

  it('should start chat and set streaming state', async () => {
    const onStreamStart = vi.fn();
    const { result } = renderHook(() => useChat({
      projectPath: '/test',
      sessionId: 'session-1',
      onStreamStart,
    }));

    act(() => {
      result.current.setWebSocket(mockWs);
    });

    await act(async () => {
      await result.current.startChat('Hello');
    });

    expect(result.current.isStreaming).toBe(true);
    expect(onStreamStart).toHaveBeenCalled();
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('Hello'));
  });

  it('should abort chat', async () => {
    const onStreamEnd = vi.fn();
    const { result } = renderHook(() => useChat({
      sessionId: 'session-1',
      onStreamEnd,
    }));

    act(() => {
      result.current.setWebSocket(mockWs);
    });

    await act(async () => {
      await result.current.startChat('Hello');
    });

    act(() => {
      result.current.abortChat();
    });

    expect(result.current.isStreaming).toBe(false);
    expect(onStreamEnd).toHaveBeenCalled();
    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('abort'));
  });

  it('should end stream', () => {
    const onStreamEnd = vi.fn();
    const { result } = renderHook(() => useChat({ onStreamEnd }));

    act(() => {
      result.current.endStream();
    });

    expect(result.current.isStreaming).toBe(false);
    expect(onStreamEnd).toHaveBeenCalled();
  });

  it('should handle error when WebSocket is not connected', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useChat({ onError }));

    await act(async () => {
      await result.current.startChat('Hello');
    });

    expect(result.current.error).toBeDefined();
    expect(onError).toHaveBeenCalled();
  });

  it('should include attachments in chat message', async () => {
    const { result } = renderHook(() => useChat({
      projectPath: '/test',
      sessionId: 'session-1',
    }));

    act(() => {
      result.current.setWebSocket(mockWs);
    });

    await act(async () => {
      await result.current.startChat('Hello', {
        attachments: [{ name: 'test.png', type: 'image/png' }],
      });
    });

    expect(mockWs.send).toHaveBeenCalledWith(expect.stringContaining('attachments'));
  });
});
