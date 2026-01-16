import { useRef, useEffect } from 'react';

/**
 * 获取上一次渲染的值
 * @param {*} value - 当前值
 * @returns {*} 上一次的值
 */
export function usePrevious(value) {
  const ref = useRef();

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
}

/**
 * 获取上一次渲染的多个值
 * @param {Object} values - 当前值对象
 * @returns {Object} 上一次的值对象
 */
export function usePreviousValues(values) {
  const ref = useRef({});

  useEffect(() => {
    ref.current = { ...values };
  }, [values]);

  return ref.current;
}

/**
 * 检查值是否发生变化
 * @param {*} value - 当前值
 * @returns {{ value: *, changed: boolean, previousValue: * }}
 */
export function useValueChanged(value) {
  const previousValue = usePrevious(value);
  const changed = previousValue !== value;

  return {
    value,
    changed,
    previousValue,
  };
}

export default usePrevious;
