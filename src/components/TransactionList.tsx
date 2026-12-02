import { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Search, Trash2 } from 'lucide-react';
import type { Category, PaymentCard, Transaction, TransactionFilters } from '../types/finance';
import { formatCurrency, formatDateRu, getCategoryIcon } from '../utils/financeHelpers';

interface TransactionListProps {
  transactions: Transaction[];
  paymentCards: PaymentCard[];
  categories: Category[];
  filters: TransactionFilters;
  selectedMonth: string;
  onFiltersChange: (filters: TransactionFilters) => void;
  onResetFilters: () => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
}

export function TransactionList({ transactions, paymentCards, categories, filters, selectedMonth, onFiltersChange, onResetFilters, onEdit, onDelete }: TransactionListProps) {
  const filtered = useMemo(() => transactions
    .filter((tx) => tx.date.startsWith(selectedMonth))
    .filter((tx) => filters.type === 'all' || tx.type === filters.type)
    .filter((tx) => filters.categoryId === 'all' || tx.categoryId === filters.categoryId)
    .filter((tx) => !filters.dateFrom || tx.date >= filters.dateFrom)
    .filter((tx) => !filters.dateTo || tx.date <= filters.dateTo)
    .filter((tx) => `${tx.title} ${tx.note ?? ''}`.toLocaleLowerCase('ru').includes(filters.search.toLocaleLowerCase('ru')))
    .sort((a, b) => b.date.localeCompare(a.date)), [transactions, selectedMonth, filters]);

  const change = (patch: Partial<TransactionFilters>) => onFiltersChange({ ...filters, ...patch });

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:shadow-soft-dark">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-6">
        <div><h2 className="font-semibold">История операций</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{filtered.length} операций за выбранный период</p></div>
        {(filters.search || filters.type !== 'all' || filters.categoryId !== 'all' || filters.dateFrom || filters.dateTo) && (
          <button type="button" onClick={onResetFilters} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">Сбросить фильтры</button>
        )}
      </div>
      <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" aria-label="Поиск операций" placeholder="Поиск операций..." value={filters.search} onChange={(event) => change({ search: event.target.value })} className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <select aria-label="Тип операции" value={filters.type} onChange={(event) => change({ type: event.target.value as TransactionFilters['type'] })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900">
          <option value="all">Все операции</option><option value="income">Доходы</option><option value="expense">Расходы</option>
        </select>
        <select aria-label="Категория" value={filters.categoryId} onChange={(event) => change({ categoryId: event.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900">
          <option value="all">Все категории</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <input aria-label="Дата от" type="date" value={filters.dateFrom} onChange={(event) => change({ dateFrom: event.target.value })} className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900" />
        <input aria-label="Дата до" type="date" value={filters.dateTo} onChange={(event) => change({ dateTo: event.target.value })} className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
            <tr><th className="px-6 py-3 font-medium">Операция</th><th className="px-4 py-3 font-medium">Категория</th><th className="px-4 py-3 font-medium">Дата</th><th className="px-4 py-3 text-right font-medium">Сумма</th><th className="px-6 py-3 text-right font-medium">Действия</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => {
              const category = categories.find((item) => item.id === tx.categoryId);
              const paymentCard = paymentCards.find((card) => card.id === tx.paymentCardId);
              const CategoryIcon = category ? getCategoryIcon(category.icon) : null;
              return (
                <tr key={tx.id} className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3.5"><div className="flex items-center gap-3"><span className={`rounded-xl p-2 ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300'}`}>{tx.type === 'income' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><div><p className="font-medium text-slate-800 dark:text-slate-100">{tx.title}</p>{tx.note && <p className="mt-0.5 max-w-48 truncate text-xs text-slate-400">{tx.note}</p>}{paymentCard && <p className="mt-0.5 text-xs text-slate-400">{paymentCard.bankName} · {paymentCard.network} ···· {paymentCard.last4}</p>}</div></div></td>
                  <td className="px-4 py-3.5"><span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">{CategoryIcon && <CategoryIcon size={15} style={{ color: category?.color }} />}{category?.name ?? 'Без категории'}</span></td>
                  <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">{formatDateRu(tx.date)}</td>
                  <td className={`px-4 py-3.5 text-right font-semibold ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100'}`}>{tx.type === 'income' ? '+' : '−'}{formatCurrency(tx.amount)}</td>
                  <td className="px-6 py-3.5"><div className="flex justify-end gap-1">
                    <button type="button" onClick={() => onEdit(tx)} aria-label={`Изменить операцию ${tx.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"><Pencil size={15} /></button>
                    <button type="button" onClick={() => { if (window.confirm(`Удалить операцию «${tx.title}»?`)) onDelete(tx.id); }} aria-label={`Удалить операцию ${tx.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"><Trash2 size={15} /></button>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="px-6 py-12 text-center"><p className="font-medium text-slate-700 dark:text-slate-200">Операции не найдены</p><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Попробуйте изменить параметры поиска или фильтры.</p></div>}
      </div>
    </section>
  );
}
