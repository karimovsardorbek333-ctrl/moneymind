export type TransactionType = 'income' | 'expense';
export type Theme = 'light' | 'dark';
export type CategoryIconName =
  | 'Utensils'
  | 'Car'
  | 'Gamepad2'
  | 'ShoppingBag'
  | 'Home'
  | 'HeartPulse'
  | 'Briefcase'
  | 'Laptop';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconName;
  color: string;
  type: TransactionType;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: string;
  note?: string;
  paymentCardId?: string;
}

export interface PaymentCard {
  id: string;
  bankName: string;
  network: 'Humo' | 'Uzcard';
  last4: string;
}

export interface BudgetLimit {
  monthlyLimit: number;
}

export interface TransactionFilters {
  search: string;
  type: 'all' | TransactionType;
  categoryId: string;
  dateFrom: string;
  dateTo: string;
}
