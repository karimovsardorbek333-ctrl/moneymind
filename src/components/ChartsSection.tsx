import { useMemo } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import type { ChartOptions } from 'chart.js';
import type { Category, Theme, Transaction } from '../types/finance';
import { formatCurrency, formatMonthLabel, shiftMonthKey } from '../utils/financeHelpers';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const axisNumberFormatter = new Intl.NumberFormat('ru-RU', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

interface ChartsSectionProps {
  transactions: Transaction[];
  monthTransactions: Transaction[];
  categories: Category[];
  selectedMonth: string;
  theme: Theme;
  onEditTransaction: (transaction: Transaction) => void;
}

export function ChartsSection({ transactions, monthTransactions, categories, selectedMonth, theme }: ChartsSectionProps) {
  const isDark = theme === 'dark';
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148,163,184,.12)' : 'rgba(148,163,184,.18)';

  const monthlyData = useMemo(() => {
    const labels = Array.from({ length: 6 }, (_, index) => shiftMonthKey(selectedMonth, index - 5));
    const sums = labels.map((month) => {
      const monthTx = transactions.filter((tx) => tx.date.startsWith(month));
      return {
        income: monthTx.filter((tx) => tx.type === 'income').reduce((total, tx) => total + tx.amount, 0),
        expense: monthTx.filter((tx) => tx.type === 'expense').reduce((total, tx) => total + tx.amount, 0),
      };
    });
    return {
      labels: labels.map((month) => new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1))),
      datasets: [
        { label: 'Доходы', data: sums.map((item) => item.income), backgroundColor: '#10b981', borderRadius: 6, maxBarThickness: 26 },
        { label: 'Расходы', data: sums.map((item) => item.expense), backgroundColor: '#818cf8', borderRadius: 6, maxBarThickness: 26 },
      ],
    };
  }, [transactions, selectedMonth]);

  const expenseByCategory = useMemo(() => {
    const totals = categories
      .filter((category) => category.type === 'expense')
      .map((category) => ({
        category,
        amount: monthTransactions.filter((tx) => tx.type === 'expense' && tx.categoryId === category.id).reduce((sum, tx) => sum + tx.amount, 0),
      }))
      .filter((item) => item.amount > 0);
    return {
      labels: totals.map((item) => item.category.name),
      datasets: [{
        data: totals.map((item) => item.amount),
        backgroundColor: totals.map((item) => item.category.color),
        borderColor: isDark ? '#0f172a' : '#ffffff',
        borderWidth: 3,
        hoverOffset: 5,
      }],
    };
  }, [categories, monthTransactions, isDark]);

  const barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: textColor, usePointStyle: true, boxWidth: 8, padding: 18 } },
      tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${formatCurrency(Number(context.raw))}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: textColor } },
      y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, callback: (value) => axisNumberFormatter.format(Number(value)) } },
    },
  };
  const doughnutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { position: 'bottom', labels: { color: textColor, usePointStyle: true, boxWidth: 8, padding: 16 } },
      tooltip: { callbacks: { label: (context) => `${context.label}: ${formatCurrency(Number(context.raw))}` } },
    },
  };
  const expenseTotal = monthTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0);
  const hasMonthlyActivity = monthlyData.datasets.some((dataset) => dataset.data.some((amount) => amount > 0));

  return (
    <section className="grid gap-5 lg:grid-cols-[1.55fr_1fr]" aria-label="Финансовая статистика">
      <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:shadow-soft-dark sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold">Доходы и расходы</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Динамика за последние 6 месяцев</p>
        </div>
        {hasMonthlyActivity ? (
          <div className="h-64"><Bar data={monthlyData} options={barOptions} /></div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Добавьте доходы или расходы, чтобы увидеть динамику
          </div>
        )}
      </article>
      <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:shadow-soft-dark sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold">Расходы по категориям</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 capitalize">{formatMonthLabel(selectedMonth)}</p>
        </div>
        {expenseTotal > 0 ? (
          <div className="relative mx-auto h-64 max-w-sm">
            <Doughnut data={expenseByCategory} options={doughnutOptions} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-6">
              <span className="text-xs text-slate-500 dark:text-slate-400">Всего расходов</span>
              <span className="mt-1 max-w-[65%] truncate text-center text-sm font-bold">{formatCurrency(expenseTotal)}</span>
            </div>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">Нет расходов за этот месяц</div>
        )}
      </article>
    </section>
  );
}
