import { ArrowLeft, ArrowRight, BarChart3, CalendarDays, CreditCard, LayoutDashboard, Moon, Plus, ReceiptText, Sprout, Sun, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Theme } from '../types/finance';
import { formatMonthLabel, shiftMonthKey } from '../utils/financeHelpers';

interface HeaderProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
}

const navigation = [
  { label: 'Обзор', icon: LayoutDashboard, href: '#overview' },
  { label: 'Аналитика', icon: BarChart3, href: '#statistics' },
  { label: 'Бюджет', icon: WalletCards, href: '#budget' },
  { label: 'Операции', icon: ReceiptText, href: '#transactions' },
  { label: 'Карты', icon: CreditCard, href: '#cards' },
];

export function Header({ selectedMonth, onMonthChange, theme, onToggleTheme, onOpenAddModal }: HeaderProps) {
  const [activeHref, setActiveHref] = useState('#overview');

  useEffect(() => {
    const updateActiveHref = () => {
      const currentHref = navigation.some((item) => item.href === window.location.hash)
        ? window.location.hash
        : '#overview';
      setActiveHref(currentHref);
    };
    updateActiveHref();
    window.addEventListener('hashchange', updateActiveHref);
    return () => window.removeEventListener('hashchange', updateActiveHref);
  }, []);

  return (
    <>
      <aside className="mm-sidebar">
        <a href="#overview" className="mm-brand">
          <span className="mm-brand-mark"><Sprout size={21} strokeWidth={2.2} /></span>
          <span><strong>money</strong><em>mind</em><small>PERSONAL FINANCE</small></span>
        </a>
        <p className="mm-nav-caption">РАБОЧЕЕ ПРОСТРАНСТВО</p>
        <nav className="mm-navigation" aria-label="Основная навигация">
          {navigation.map(({ label, icon: Icon, href }) => (
            <a key={href} href={href} className={activeHref === href ? 'mm-nav-link is-active' : 'mm-nav-link'}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {activeHref === href && <span className="mm-nav-dot" />}
            </a>
          ))}
        </nav>
        <div className="mm-sidebar-bottom">
          <div className="mm-sidebar-note"><span className="mm-note-icon"><Sprout size={17} /></span><p>Маленькие шаги сегодня —<br /><strong>большая свобода завтра.</strong></p></div>
          <div className="mm-profile"><span className="mm-avatar">А</span><span><strong>Мой аккаунт</strong><small>Личный профиль</small></span><span className="mm-online" /></div>
        </div>
      </aside>

      <header className="mm-topbar">
        <a href="#overview" className="mm-mobile-brand"><span className="mm-brand-mark"><Sprout size={20} /></span><strong>money<em>mind</em></strong></a>
        <div className="mm-topbar-actions">
          <div className="mm-month-picker">
            <CalendarDays size={16} />
            <button type="button" aria-label="Предыдущий месяц" onClick={() => onMonthChange(shiftMonthKey(selectedMonth, -1))}><ArrowLeft size={15} /></button>
            <span>{formatMonthLabel(selectedMonth)}</span>
            <button type="button" aria-label="Следующий месяц" onClick={() => onMonthChange(shiftMonthKey(selectedMonth, 1))}><ArrowRight size={15} /></button>
          </div>
          <button type="button" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'} className="mm-icon-button">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" onClick={onOpenAddModal} className="mm-add-button"><Plus size={18} /><span>Новая операция</span></button>
        </div>
      </header>
    </>
  );
}
