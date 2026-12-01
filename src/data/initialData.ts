import type { BudgetLimit, Category, Transaction } from '../types/finance';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Продукты', icon: 'Utensils', color: '#f59e0b', type: 'expense' },
  { id: 'transport', name: 'Транспорт', icon: 'Car', color: '#3b82f6', type: 'expense' },
  { id: 'entertainment', name: 'Развлечения', icon: 'Gamepad2', color: '#8b5cf6', type: 'expense' },
  { id: 'shopping', name: 'Покупки', icon: 'ShoppingBag', color: '#ec4899', type: 'expense' },
  { id: 'housing', name: 'Жильё', icon: 'Home', color: '#14b8a6', type: 'expense' },
  { id: 'health', name: 'Здоровье', icon: 'HeartPulse', color: '#ef4444', type: 'expense' },
  { id: 'salary', name: 'Зарплата', icon: 'Briefcase', color: '#10b981', type: 'income' },
  { id: 'other-income', name: 'Прочее', icon: 'Laptop', color: '#6366f1', type: 'income' },
];

export const INITIAL_BUDGET_LIMIT: BudgetLimit = { monthlyLimit: 0 };

export function createInitialTransactions(): Transaction[] {
  return [];
}
