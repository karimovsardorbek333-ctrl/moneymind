import { useState } from 'react';
import type { FormEvent } from 'react';
import { CreditCard, Plus } from 'lucide-react';
import type { Category, PaymentCard, Transaction, TransactionFilters } from '../types/finance';
import { TransactionList } from './TransactionList';

interface PaymentCardsSectionProps {
  paymentCards: PaymentCard[];
  transactions: Transaction[];
  categories: Category[];
  selectedMonth: string;
  onAddPaymentCard: (card: PaymentCard) => void;
  onOpenAddModal: () => void;
  onEditTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

const INITIAL_FILTERS: TransactionFilters = {
  search: '',
  type: 'all',
  categoryId: 'all',
  dateFrom: '',
  dateTo: '',
};

export function PaymentCardsSection({
  paymentCards,
  transactions,
  categories,
  selectedMonth,
  onAddPaymentCard,
  onOpenAddModal,
  onEditTransaction,
  onDeleteTransaction,
}: PaymentCardsSectionProps) {
  const [selectedCardId, setSelectedCardId] = useState('all');
  const [isAddingCard, setIsAddingCard] = useState(paymentCards.length === 0);
  const [bankName, setBankName] = useState('');
  const [network, setNetwork] = useState<PaymentCard['network']>('Uzcard');
  const [last4, setLast4] = useState('');
  const [cardError, setCardError] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const addPaymentCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
    setSelectedCardId(card.id);
    setBankName('');
    setLast4('');
    setCardError('');
    setIsAddingCard(false);
  };

  const cardTransactions = transactions.filter(
    (transaction) => transaction.paymentCardId
      && (selectedCardId === 'all' || transaction.paymentCardId === selectedCardId),
  );

  return (
    <section id="cards" className="mm-cards-section">
      <div className="mm-section-heading">
        <div><p className="mm-eyebrow">ВАШИ СПОСОБЫ ОПЛАТЫ</p><h2>Банковские карты</h2></div>
        <span className="mm-section-index">04 / КАРТЫ</span>
      </div>

      <div className="mm-cards-panel">
        <div className="mm-cards-toolbar">
          <div>
            <h3>Мои карты</h3>
            <p>Добавьте карту и отмечайте её в операциях, чтобы видеть историю.</p>
          </div>
          <button
            type="button"
            onClick={() => { setIsAddingCard((value) => !value); setCardError(''); }}
            className="mm-card-add-button"
          >
            <Plus size={16} /> Добавить карту
          </button>
        </div>

        <p className="mm-card-privacy-note">
          Хранятся только название банка, платёжная система и последние 4 цифры. Полный номер карты и CVV не запрашиваются; автоматического подключения к банку нет.
        </p>

        {isAddingCard && (
          <form onSubmit={addPaymentCard} className="mm-card-form">
            <label>
              Банк
              <input
                required
                maxLength={40}
                value={bankName}
                onChange={(event) => setBankName(event.target.value)}
                placeholder="Например, NBU"
              />
            </label>
            <label>
              Платёжная система
              <select value={network} onChange={(event) => setNetwork(event.target.value as PaymentCard['network'])}>
                <option value="Uzcard">Uzcard</option>
                <option value="Humo">Humo</option>
              </select>
            </label>
            <label>
              Последние 4 цифры
              <input
                required
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                value={last4}
                onChange={(event) => setLast4(event.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
              />
            </label>
            {cardError && <p role="alert" className="mm-card-form-error">{cardError}</p>}
            <div className="mm-card-form-actions">
              <button type="button" onClick={() => setIsAddingCard(false)} className="mm-card-cancel-button">Отмена</button>
              <button type="submit" className="mm-card-save-button">Сохранить карту</button>
            </div>
          </form>
        )}

        <div className="mm-cards-grid">
          <button
            type="button"
            aria-pressed={selectedCardId === 'all'}
            onClick={() => setSelectedCardId('all')}
            className={`mm-payment-card mm-all-cards ${selectedCardId === 'all' ? 'is-selected' : ''}`}
          >
            <span className="mm-payment-card-icon"><CreditCard size={19} /></span>
            <span><strong>Все карты</strong><small>Общая история операций</small></span>
          </button>
          {paymentCards.map((card) => (
            <button
              type="button"
              key={card.id}
              aria-pressed={selectedCardId === card.id}
              onClick={() => setSelectedCardId(card.id)}
              className={`mm-payment-card ${selectedCardId === card.id ? 'is-selected' : ''}`}
            >
              <span className="mm-payment-card-icon"><CreditCard size={19} /></span>
              <span><strong>{card.bankName}</strong><small>{card.network} ···· {card.last4}</small></span>
            </button>
          ))}
        </div>

        {paymentCards.length === 0 && !isAddingCard && (
          <p className="mm-cards-empty">Добавьте первую карту, чтобы привязывать к ней операции.</p>
        )}

        <div className="mm-card-history-heading">
          <div><h3>История операций</h3><p>Операции за выбранный месяц, отмеченные выбранной картой.</p></div>
          <button type="button" onClick={onOpenAddModal} className="mm-card-add-button">
            <Plus size={16} /> Новая операция
          </button>
        </div>
        <TransactionList
          transactions={cardTransactions}
          paymentCards={paymentCards}
          categories={categories}
          filters={filters}
          selectedMonth={selectedMonth}
          onFiltersChange={setFilters}
          onResetFilters={() => setFilters(INITIAL_FILTERS)}
          onEdit={onEditTransaction}
          onDelete={onDeleteTransaction}
        />
      </div>
    </section>
  );
}
