import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types/finance';
import { getTodayDateString } from '../utils/financeHelpers';

interface TransactionModalProps {
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id'>, editingId?: string) => void;
  categories: Category[];
  editingTransaction: Transaction | null;
  defaultMonth: string;
}

export function TransactionModal({ onClose, onSave, categories, editingTransaction, defaultMonth }: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(editingTransaction?.type ?? 'expense');
  const [title, setTitle] = useState(editingTransaction?.title ?? '');
  const [amount, setAmount] = useState(editingTransaction ? String(editingTransaction.amount) : '');
  const [categoryId, setCategoryId] = useState(editingTransaction?.categoryId ?? 'food');
  const [date, setDate] = useState(editingTransaction?.date ?? (getTodayDateString().startsWith(defaultMonth) ? getTodayDateString() : `${defaultMonth}-01`));
  const [note, setNote] = useState(editingTransaction?.note ?? '');
  const [error, setError] = useState('');
  const availableCategories = useMemo(() => categories.filter((category) => category.type === type), [categories, type]);

  const changeType = (nextType: TransactionType) => {
    setType(nextType);
    const firstCategory = categories.find((category) => category.type === nextType);
    if (firstCategory) setCategoryId(firstCategory.id);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setError('Введите название операции.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Введите сумму больше нуля.');
      return;
    }
    if (!categories.some((category) => category.id === categoryId && category.type === type)) {
      setError('Выберите категорию для этой операции.');
      return;
    }
    onSave({ title: title.trim(), amount: numericAmount, type, categoryId, date, note: note.trim() || undefined }, editingTransaction?.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title" className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-6 flex items-start justify-between">
          <div><h2 id="transaction-modal-title" className="text-lg font-bold">{editingTransaction ? 'Редактировать операцию' : 'Новая операция'}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Заполните детали вашей операции</p></div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(['expense', 'income'] as const).map((item) => <button key={item} type="button" onClick={() => changeType(item)} className={`rounded-lg py-2.5 text-sm font-semibold transition ${type === item ? item === 'income' ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-700 dark:text-emerald-300' : 'bg-white text-rose-600 shadow-sm dark:bg-slate-700 dark:text-rose-300' : 'text-slate-500'}`}>{item === 'income' ? 'Доход' : 'Расход'}</button>)}
          </div>
          <label className="block text-sm font-medium">Название
            <input autoFocus required maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Например, продукты" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">Сумма, UZS
              <input required min="1" step="any" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label className="block text-sm font-medium">Категория
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950">
                {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium">Дата
            <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950" />
          </label>
          <label className="block text-sm font-medium">Заметка <span className="font-normal text-slate-400">(необязательно)</span>
            <textarea maxLength={200} rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Дополнительная информация" className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950" />
          </label>
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Отмена</button>
            <button type="submit" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">{editingTransaction ? 'Сохранить' : 'Добавить операцию'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
