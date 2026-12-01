import { useState } from 'react';

export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T),
): [T, (value: T | ((previous: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved) as T;
    } catch (error) {
      console.error(`Не удалось загрузить данные "${key}" из localStorage.`, error);
    }
    return typeof initialValue === 'function'
      ? (initialValue as () => T)()
      : initialValue;
  });

  const updateValue = (nextValue: T | ((previous: T) => T)) => {
    setValue((previous) => {
      const resolved = typeof nextValue === 'function'
        ? (nextValue as (previous: T) => T)(previous)
        : nextValue;
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch (error) {
        console.error(`Не удалось сохранить данные "${key}" в localStorage.`, error);
      }
      return resolved;
    });
  };

  return [value, updateValue];
}
