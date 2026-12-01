import { useState } from 'react';
import { Check, Pencil, Target } from 'lucide-react';
import type { BudgetLimit, Category } from '../types/finance';
import { formatCurrency } from '../utils/financeHelpers';

interface BudgetProgressProps {
  budget: BudgetLimit;
  onUpdateBudget: (budget: BudgetLimit | ((previous: BudgetLimit) => BudgetLimit)) => void;
  monthlyExpense: number;
  expenseCategories: Category[];
  spentByCategory: Record<string, number>;
}

export function BudgetProgress({ budget, onUpdateBudget, monthlyExpense, expenseCategories, spentByCategory }: BudgetProgressProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(budget.monthlyLimit));
  const progress = budget.monthlyLimit > 0 ? Math.min((monthlyExpense / budget.monthlyLimit) * 100, 100) : 0;
  const remaining = budget.monthlyLimit - monthlyExpense;

  const save = () => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onUpdateBudget({ monthlyLimit: parsed });
    setEditing(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:shadow-soft-dark sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"><Target size={20} /></span>
          <div><h2 className="font-semibold">Месячный бюджет</h2><p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Следите за расходами и сохраняйте баланс</p></div>
        </div>
        {editing ? (
          <div className="flex items-center gap-2">
            <input aria-label="Лимит бюджета" type="number" min="0" value={value} onChange={(event) => setValue(event.target.value)} className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950" />
            <button type="button" onClick={save} aria-label="Сохранить бюджет" className="rounded-lg bg-indigo-600 p-2 text-white hover:bg-indigo-700"><Check size={17} /></button>
          </div>
        ) : (
          <button type="button" onClick={() => { setValue(String(budget.monthlyLimit)); setEditing(true); }} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white">
            <Pencil size={15} /> Изменить лимит
          </button>
        )}
      </div>
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-slate-500 dark:text-slate-400">Использовано <strong className="text-slate-800 dark:text-slate-100">{formatCurrency(monthlyExpense)}</strong></span>
          <span className="font-semibold">{formatCurrency(budget.monthlyLimit)}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className={`h-full rounded-full transition-all ${progress >= 100 ? 'bg-rose-500' : progress >= 80 ? 'bg-amber-500' : 'bg-indigo-600'}`} style={{ width: `${progress}%` }} />
        </div>
        <p className={`mt-2 text-sm ${remaining < 0 ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {budget.monthlyLimit === 0
            ? 'Установите лимит бюджета, чтобы отслеживать расходы.'
            : remaining < 0
              ? `Превышение бюджета на ${formatCurrency(Math.abs(remaining))}`
              : `Осталось ${formatCurrency(remaining)} (${Math.round(100 - progress)}%)`}
        </p>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {expenseCategories.map((category) => {
          const spent = spentByCategory[category.id] ?? 0;
          return (
            <div key={category.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/60">
              <span className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />{category.name}</span>
              <span className="text-sm font-semibold">{formatCurrency(spent)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
