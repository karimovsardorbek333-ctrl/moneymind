import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Mic, MicOff, Plus, X } from 'lucide-react';
import type { Category, PaymentCard, Transaction, TransactionType } from '../types/finance';
import { getTodayDateString } from '../utils/financeHelpers';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface TransactionModalProps {
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id'>, editingId?: string) => void;
  categories: Category[];
  paymentCards: PaymentCard[];
  onAddPaymentCard: (card: PaymentCard) => void;
  editingTransaction: Transaction | null;
  defaultMonth: string;
}

export function TransactionModal({ onClose, onSave, categories, paymentCards, onAddPaymentCard, editingTransaction, defaultMonth }: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(editingTransaction?.type ?? 'expense');
  const [title, setTitle] = useState(editingTransaction?.title ?? '');
  const [amount, setAmount] = useState(editingTransaction ? String(editingTransaction.amount) : '');
  const [categoryId, setCategoryId] = useState(editingTransaction?.categoryId ?? 'food');
  const [date, setDate] = useState(editingTransaction?.date ?? (getTodayDateString().startsWith(defaultMonth) ? getTodayDateString() : `${defaultMonth}-01`));
  const [note, setNote] = useState(editingTransaction?.note ?? '');
  const [paymentCardId, setPaymentCardId] = useState(editingTransaction?.paymentCardId ?? '');
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [bankName, setBankName] = useState('NBU');
  const [network, setNetwork] = useState<PaymentCard['network']>('Uzcard');
  const [last4, setLast4] = useState('');
  const [cardError, setCardError] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [error, setError] = useState('');
  const availableCategories = useMemo(() => categories.filter((category) => category.type === type), [categories, type]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const changeType = (nextType: TransactionType) => {
    setType(nextType);
    const firstCategory = categories.find((category) => category.type === nextType);
    if (firstCategory) setCategoryId(firstCategory.id);
  };

  const startVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage('Голосовой ввод не поддерживается этим браузером. Попробуйте Chrome или Edge.');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'ru-RU';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript.trim();
      if (!transcript) {
        setVoiceMessage('Не удалось распознать речь. Попробуйте ещё раз.');
        return;
      }

      const amountMatch = transcript.match(/(?:^|\s)(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:сум(?:ов|а)?)?\s*$/i);
      if (amountMatch) {
        const spokenAmount = Number(amountMatch[1].replace(/\s/g, '').replace(',', '.'));
        if (Number.isFinite(spokenAmount) && spokenAmount > 0) {
          setAmount(String(spokenAmount));
          const spokenTitle = transcript.slice(0, amountMatch.index).trim().replace(/\s+на$/i, '');
          if (spokenTitle) setTitle(spokenTitle);
          setVoiceMessage('Проверьте распознанные название и сумму.');
          return;
        }
      }

      setTitle(transcript);
      setVoiceMessage('Текст распознан. Укажите сумму и проверьте операцию.');
    };
    recognition.onerror = (event) => {
      setVoiceMessage(event.error === 'not-allowed'
        ? 'Разрешите доступ к микрофону в настройках браузера.'
        : 'Не удалось распознать речь. Проверьте микрофон и попробуйте ещё раз.');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    setVoiceMessage('Скажите название и сумму, например: «Обед 50 000 сум». Распознавание выполняет браузер.');
    setIsListening(true);
    try {
      recognition.start();
    } catch (startError) {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceMessage('Не удалось запустить микрофон. Проверьте разрешение и защищённое подключение.');
      console.error('Не удалось запустить голосовой ввод.', startError);
    }
  };

  const addPaymentCard = () => {
    if (!bankName.trim()) {
      setCardError('Укажите название банка.');
      return;
    }
    if (!/^\d{4}$/.test(last4)) {
      setCardError('Введите последние 4 цифры карты.');
      return;
    }

    const card: PaymentCard = {
      id: typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      bankName: bankName.trim(),
      network,
      last4,
    };
    onAddPaymentCard(card);
    setPaymentCardId(card.id);
    setLast4('');
    setCardError('');
    setIsAddingCard(false);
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
    onSave({ title: title.trim(), amount: numericAmount, type, categoryId, date, note: note.trim() || undefined, paymentCardId: paymentCardId || undefined }, editingTransaction?.id);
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
          <div>
            <label htmlFor="transaction-title" className="block text-sm font-medium">Название</label>
            <div className="mt-1.5 flex gap-2">
              <input id="transaction-title" autoFocus required maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Например, продукты" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950" />
              <button type="button" onClick={startVoiceInput} aria-label={isListening ? 'Остановить голосовой ввод' : 'Начать голосовой ввод'} aria-pressed={isListening} className={`shrink-0 rounded-lg border px-3 transition ${isListening ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300' : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}>
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
            </div>
            {voiceMessage && <p aria-live="polite" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{voiceMessage}</p>}
          </div>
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
          <div>
            <label htmlFor="payment-card" className="block text-sm font-medium">Банковская карта <span className="font-normal text-slate-400">(необязательно)</span></label>
            <div className="mt-1.5 flex gap-2">
              <select id="payment-card" value={paymentCardId} onChange={(event) => setPaymentCardId(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950">
                <option value="">Не указывать</option>
                {paymentCards.map((card) => <option key={card.id} value={card.id}>{card.bankName} · {card.network} ···· {card.last4}</option>)}
              </select>
              <button type="button" onClick={() => { setIsAddingCard((value) => !value); setCardError(''); }} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"><Plus size={16} /> Добавить</button>
            </div>
            {isAddingCard && <div className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs text-slate-500 dark:text-slate-400">Сохранится только банк, платёжная система и последние 4 цифры. Автоматической связи с банком нет.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm font-medium">Банк
                  <input value={bankName} onChange={(event) => setBankName(event.target.value)} maxLength={40} placeholder="Например, NBU" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950" />
                </label>
                <label className="text-sm font-medium">Система
                  <select value={network} onChange={(event) => setNetwork(event.target.value as PaymentCard['network'])} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950"><option value="Uzcard">Uzcard</option><option value="Humo">Humo</option></select>
                </label>
                <label className="text-sm font-medium">Последние 4 цифры
                  <input inputMode="numeric" pattern="\d{4}" maxLength={4} value={last4} onChange={(event) => setLast4(event.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="1234" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950" />
                </label>
              </div>
              {cardError && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{cardError}</p>}
              <button type="button" onClick={addPaymentCard} className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">Сохранить карту</button>
            </div>}
          </div>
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
