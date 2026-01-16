import { renderHook, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useMessages } from '../../src/hooks/useMessages';

describe('useMessages', () => {
  it('should initialize with empty messages', () => {
    const { result } = renderHook(() => useMessages());

    expect(result.current.messages).toHaveLength(0);
    expect(result.current.stats.total).toBe(0);
  });

  it('should initialize with provided messages', () => {
    const initialMessages = [
      { id: '1', role: 'user', content: 'Hello' },
      { id: '2', role: 'assistant', content: 'Hi there' },
    ];

    const { result } = renderHook(() => useMessages(initialMessages));

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.stats.total).toBe(2);
    expect(result.current.stats.userMessages).toBe(1);
    expect(result.current.stats.assistantMessages).toBe(1);
  });

  it('should add message correctly', () => {
    const { result } = renderHook(() => useMessages());

    act(() => {
      result.current.addMessage({ role: 'user', content: 'Hello' });
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].content).toBe('Hello');
    expect(result.current.messages[0].role).toBe('user');
    expect(result.current.messages[0].id).toBeDefined();
    expect(result.current.messages[0].timestamp).toBeDefined();
  });

  it('should add multiple messages correctly', () => {
    const { result } = renderHook(() => useMessages());

    act(() => {
      result.current.addMessages([
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi' },
      ]);
    });

    expect(result.current.messages).toHaveLength(2);
  });

  it('should update message correctly', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'Hello', role: 'user' }
    ]));

    act(() => {
      result.current.updateMessage('1', { content: 'Updated' });
    });

    expect(result.current.messages[0].content).toBe('Updated');
    expect(result.current.messages[0].id).toBe('1');
  });

  it('should append to message correctly', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'Hello', role: 'assistant' }
    ]));

    act(() => {
      result.current.appendToMessage('1', ' World');
    });

    expect(result.current.messages[0].content).toBe('Hello World');
  });

  it('should remove message correctly', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'First', role: 'user' },
      { id: '2', content: 'Second', role: 'user' },
    ]));

    act(() => {
      result.current.removeMessage('1');
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].id).toBe('2');
  });

  it('should clear all messages', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'First', role: 'user' },
      { id: '2', content: 'Second', role: 'user' },
    ]));

    act(() => {
      result.current.clearMessages();
    });

    expect(result.current.messages).toHaveLength(0);
  });

  it('should get message by id', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'First', role: 'user' },
      { id: '2', content: 'Second', role: 'assistant' },
    ]));

    const message = result.current.getMessageById('2');

    expect(message).toBeDefined();
    expect(message.content).toBe('Second');
  });

  it('should get last message', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'First', role: 'user' },
      { id: '2', content: 'Last', role: 'assistant' },
    ]));

    const lastMessage = result.current.getLastMessage();

    expect(lastMessage).toBeDefined();
    expect(lastMessage.content).toBe('Last');
  });

  it('should replace all messages', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', content: 'Old', role: 'user' },
    ]));

    act(() => {
      result.current.replaceMessages([
        { id: 'new1', content: 'New 1', role: 'user' },
        { id: 'new2', content: 'New 2', role: 'assistant' },
      ]);
    });

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[0].content).toBe('New 1');
  });

  it('should calculate stats correctly', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', role: 'user', content: '1' },
      { id: '2', role: 'assistant', content: '2' },
      { id: '3', role: 'user', content: '3' },
      { id: '4', type: 'tool_result', content: '4' },
    ]));

    expect(result.current.stats).toEqual({
      total: 4,
      userMessages: 2,
      assistantMessages: 1,
      toolResults: 1,
    });
  });

  it('should group messages by role', () => {
    const { result } = renderHook(() => useMessages([
      { id: '1', role: 'user', content: '1' },
      { id: '2', role: 'assistant', content: '2' },
      { id: '3', role: 'user', content: '3' },
    ]));

    expect(result.current.messagesByRole.user).toHaveLength(2);
    expect(result.current.messagesByRole.assistant).toHaveLength(1);
  });
});
