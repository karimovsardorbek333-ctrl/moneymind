import { useEffect, useMemo, useState } from 'react';
import { Sprout } from 'lucide-react';
import { BudgetProgress } from './components/BudgetProgress';
import { ChartsSection } from './components/ChartsSection';
import { DashboardStats } from './components/DashboardStats';
import { Header } from './components/Header';
import { PaymentCardsSection } from './components/PaymentCardsSection';
import { TransactionList } from './components/TransactionList';
import { TransactionModal } from './components/TransactionModal';
import {
  DEFAULT_CATEGORIES,
  INITIAL_BUDGET_LIMIT,
  createInitialTransactions,
} from './data/initialData';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { BudgetLimit, PaymentCard, Theme, Transaction, TransactionFilters } from './types/finance';
import { getCurrentMonthKey } from './utils/financeHelpers';

const INITIAL_FILTERS: TransactionFilters = {
  search: '',
  type: 'all',
  categoryId: 'all',
  dateFrom: '',
  dateTo: '',
};

const ZERO_BALANCE_RESET_KEY = 'moneymind_zero_balance_reset_v1';

export function App() {
  const [theme, setTheme] = useLocalStorage<Theme>('moneymind_theme', 'light');
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(
    'moneymind_transactions',
    createInitialTransactions,
  );
  const [budget, setBudget] = useLocalStorage<BudgetLimit>(
    'moneymind_budget',
    INITIAL_BUDGET_LIMIT,
  );
  const [paymentCards, setPaymentCards] = useLocalStorage<PaymentCard[]>(
    'moneymind_payment_cards',
    [],
  );

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey);
  const [filters, setFilters] = useState<TransactionFilters>(INITIAL_FILTERS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Синхронизируем класс dark на корневом элементе html
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(ZERO_BALANCE_RESET_KEY) === 'done') return;

      setTransactions([]);
      setBudget({ monthlyLimit: 0 });
      window.localStorage.setItem(ZERO_BALANCE_RESET_KEY, 'done');
    } catch (error) {
      console.error('Не удалось сбросить сохранённые финансовые данные.', error);
    }
  }, [setTransactions, setBudget]);

  const categories = DEFAULT_CATEGORIES;
  const expenseCategories = useMemo(
    () => categories.filter((cat) => cat.type === 'expense'),
    [categories],
  );

  // Транзакции за выбранный месяц
  const monthTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(selectedMonth)),
    [transactions, selectedMonth],
  );

  // Агрегированные KPI
  const stats = useMemo(() => {
    let totalBalance = 0;
    for (const tx of transactions) {
      totalBalance += tx.type === 'income' ? tx.amount : -tx.amount;
    }

    let monthlyIncome = 0;
    let monthlyExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const spentByCategory: Record<string, number> = {};

    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        monthlyIncome += tx.amount;
        incomeCount += 1;
      } else {
        monthlyExpense += tx.amount;
        expenseCount += 1;
        spentByCategory[tx.categoryId] = (spentByCategory[tx.categoryId] ?? 0) + tx.amount;
      }
    }

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      incomeCount,
      expenseCount,
      spentByCategory,
    };
  }, [transactions, monthTransactions]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenAddModal = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsModalOpen(true);
  };

  const handleSaveTransaction = (data: Omit<Transaction, 'id'>, editingId?: string) => {
    if (editingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === editingId ? { ...data, id: editingId } : tx)),
      );
    } else {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setTransactions((prev) => [{ ...data, id }, ...prev]);
    }

    // Если операция добавлена за другой месяц, переключаем фильтр на него для наглядности
    const txMonth = data.date.slice(0, 7);
    if (txMonth && txMonth !== selectedMonth && !filters.dateFrom && !filters.dateTo) {
      setSelectedMonth(txMonth);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  return (
    <div className="mm-app min-h-screen text-slate-900 transition-colors dark:text-slate-100">
      <Header
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenAddModal={handleOpenAddModal}
      />

      <main className="mm-main">
        <div id="overview" className="mm-content">
          <div className="mm-page-heading">
            <div><p className="mm-eyebrow">ВАША ФИНАНСОВАЯ КАРТИНА</p><h1>Деньги любят <em>ясность.</em></h1><p className="mm-page-subtitle">Спокойный взгляд на то, что происходит с вашими деньгами.</p></div>
            <span className="mm-date-stamp">{new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</span>
          </div>
          <DashboardStats
            totalBalance={stats.totalBalance}
            monthlyIncome={stats.monthlyIncome}
            monthlyExpense={stats.monthlyExpense}
            monthlyLimit={budget.monthlyLimit}
            incomeCount={stats.incomeCount}
            expenseCount={stats.expenseCount}
          />

          <div className="mm-section-heading" id="statistics"><div><p className="mm-eyebrow">ЦИФРЫ В ДВИЖЕНИИ</p><h2>Привычки в перспективе</h2></div><span className="mm-section-index">01 / АНАЛИТИКА</span></div>
          <ChartsSection
            transactions={transactions}
            monthTransactions={monthTransactions}
            categories={categories}
            selectedMonth={selectedMonth}
            theme={theme}
            onEditTransaction={handleEditTransaction}
          />

          <div className="mm-section-heading mm-budget-heading" id="budget"><div><p className="mm-eyebrow">ПЛАН НА МЕСЯЦ</p><h2>Бюджет без стресса</h2></div><span className="mm-section-index">02 / ПЛАНИРОВАНИЕ</span></div>
          <BudgetProgress
            budget={budget}
            onUpdateBudget={setBudget}
            monthlyExpense={stats.monthlyExpense}
            expenseCategories={expenseCategories}
            spentByCategory={stats.spentByCategory}
          />

          <div className="mm-section-heading mm-transactions-heading" id="transactions"><div><p className="mm-eyebrow">КАЖДАЯ ПОКУПКА — ЧАСТЬ ИСТОРИИ</p><h2>Последние операции</h2></div><span className="mm-section-index">03 / ИСТОРИЯ</span></div>
          <TransactionList
            transactions={transactions}
            paymentCards={paymentCards}
            categories={categories}
            filters={filters}
            selectedMonth={selectedMonth}
            onFiltersChange={setFilters}
            onResetFilters={() => setFilters(INITIAL_FILTERS)}
            onEdit={handleEditTransaction}
            onDelete={handleDeleteTransaction}
          />
          <PaymentCardsSection
            paymentCards={paymentCards}
            transactions={transactions}
            categories={categories}
            selectedMonth={selectedMonth}
            onAddPaymentCard={(card) => setPaymentCards((previous) => [...previous, card])}
            onOpenAddModal={handleOpenAddModal}
            onEditTransaction={handleEditTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
          <footer className="mm-footer"><span><Sprout size={15} /> Финансы в гармонии.</span><span>MoneyMind · ваш личный ритм</span></footer>
        </div>
      </main>

      {isModalOpen && (
        <TransactionModal
          key={editingTransaction?.id ?? 'new'}
          onClose={() => {
            setIsModalOpen(false);
            setEditingTransaction(null);
          }}
          onSave={handleSaveTransaction}
          categories={categories}
          paymentCards={paymentCards}
          onAddPaymentCard={(card) => setPaymentCards((previous) => [...previous, card])}
          editingTransaction={editingTransaction}
          defaultMonth={selectedMonth}
        />
      )}
    </div>
  );
}

export default App;
