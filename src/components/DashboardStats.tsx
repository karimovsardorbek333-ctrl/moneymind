import { ArrowDownLeft, ArrowUpRight, MoveUpRight, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/financeHelpers';

interface DashboardStatsProps {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyLimit: number;
  incomeCount: number;
  expenseCount: number;
}

export function DashboardStats({ totalBalance, monthlyIncome, monthlyExpense, monthlyLimit, incomeCount, expenseCount }: DashboardStatsProps) {
  const cards = [
    { label: 'Доходы за месяц', amount: monthlyIncome, note: `${incomeCount} поступлений`, icon: ArrowDownLeft, tone: 'income' },
    { label: 'Расходы за месяц', amount: monthlyExpense, note: `${expenseCount} списаний`, icon: ArrowUpRight, tone: 'expense' },
    { label: 'Свободно в бюджете', amount: monthlyLimit - monthlyExpense, note: `Лимит ${formatCurrency(monthlyLimit)}`, icon: Wallet, tone: 'budget' },
  ] as const;

  return (
    <section aria-label="Основные показатели" className="mm-overview-grid">
      <article className="mm-balance-card">
        <div className="mm-balance-top"><span className="mm-balance-label">ОБЩИЙ БАЛАНС</span><span className="mm-balance-symbol"><Wallet size={19} /></span></div>
        <p className="mm-balance-amount">{formatCurrency(totalBalance)}</p>
        <div className="mm-balance-bottom"><span>Все счета и операции</span><span className="mm-balance-trend"><MoveUpRight size={14} /> В фокусе</span></div>
        <span className="mm-balance-decoration decoration-one" /><span className="mm-balance-decoration decoration-two" />
      </article>
      <div className="mm-stat-stack">
        {cards.map(({ label, amount, note, icon: Icon, tone }) => (
          <article key={label} className={`mm-stat-card stat-${tone}`}>
            <span className="mm-stat-icon"><Icon size={18} /></span>
            <div className="mm-stat-copy"><span>{label}</span><strong className={tone === 'budget' && amount < 0 ? 'is-negative' : ''}>{formatCurrency(amount)}</strong><small>{note}</small></div>
            <span className="mm-stat-spark" aria-hidden="true">⌁</span>
          </article>
        ))}
      </div>
    </section>
  );
}
