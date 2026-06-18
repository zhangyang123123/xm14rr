import type { LanguageInfo, LanguageType, Snippet } from '../types';

export const LANGUAGES: LanguageInfo[] = [
  { value: 'javascript', label: 'JavaScript', icon: 'JS', color: '#f7df1e' },
  { value: 'typescript', label: 'TypeScript', icon: 'TS', color: '#3178c6' },
  { value: 'python', label: 'Python', icon: 'PY', color: '#3776ab' },
  { value: 'css', label: 'CSS', icon: 'CSS', color: '#1572b6' },
  { value: 'html', label: 'HTML', icon: 'HTML', color: '#e34f26' },
  { value: 'sql', label: 'SQL', icon: 'SQL', color: '#00758f' },
  { value: 'shell', label: 'Shell', icon: 'SH', color: '#4eaa25' },
  { value: 'other', label: '其他', icon: '??', color: '#6b7280' },
];

export const getLanguageInfo = (lang: LanguageType): LanguageInfo => {
  return LANGUAGES.find((l) => l.value === lang) || LANGUAGES[LANGUAGES.length - 1];
};

export const STORAGE_KEY = 'code-snippets-manager';

export const DEFAULT_SNIPPETS: Snippet[] = [
  {
    id: '1',
    title: '防抖函数',
    description: 'JavaScript 防抖函数实现，用于减少事件触发频率',
    language: 'javascript',
    code: `function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}`,
    tags: ['工具函数', '性能优化'],
    favorite: true,
    createdAt: Date.now() - 86400000,
  },
  {
    id: '2',
    title: 'React Hook: useLocalStorage',
    description: '将 state 同步到 localStorage 的自定义 Hook',
    language: 'typescript',
    code: `import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue] as const;
}`,
    tags: ['React', 'Hook', '工具'],
    favorite: true,
    createdAt: Date.now() - 43200000,
  },
  {
    id: '3',
    title: 'Python 快速排序',
    description: '经典的快速排序算法实现',
    language: 'python',
    code: `def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)

print(quicksort([3, 6, 8, 10, 1, 2, 1]))`,
    tags: ['算法', '排序'],
    favorite: false,
    createdAt: Date.now() - 21600000,
  },
];
