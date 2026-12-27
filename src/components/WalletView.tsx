import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Check,
  X,
  Trash2,
  RotateCcw,
  CreditCard,
  TrendingDown,
  Calendar,
  Receipt,
} from 'lucide-react';
import {
  calculateWalletSummary,
  formatCurrency,
  type TransactionType,
  type WalletState,
  type WalletTransaction,
} from '../types/wallet';
import { createTransactionId } from '../utils/walletService';
import type { MembershipCard } from '../types/card';

interface WalletViewProps {
  wallet: WalletState;
  cards: MembershipCard[];
  searchQuery: string;
  focusAddSignal: number;
  onUpdateWallet: (next: WalletState, toastMsg?: string) => void;
}

const QUICK_AMOUNTS = [5, 10, 20, 50];

function formatDayHeading(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;

  if (timestamp >= todayStart) return 'Today';
  if (timestamp >= yesterdayStart) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const WalletView: React.FC<WalletViewProps> = ({
  wallet,
  cards,
  searchQuery,
  focusAddSignal,
  onUpdateWallet,
}) => {
  const summary = useMemo(() => calculateWalletSummary(wallet), [wallet]);

  // Starting balance inline editor
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [draftStartingBalance, setDraftStartingBalance] = useState(
    wallet.startingBalance > 0 ? wallet.startingBalance.toFixed(2) : ''
  );
  const balanceInputRef = useRef<HTMLInputElement>(null);

  // Quick Add Purchase / Top-Up form
  const [txType, setTxType] = useState<TransactionType>('spend');
  const [amountInput, setAmountInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [linkedCardName, setLinkedCardName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditingBalance) {
      balanceInputRef.current?.focus();
      balanceInputRef.current?.select();
    }
  }, [isEditingBalance]);

  // Focus amount input when user taps "+ Add" on bottom bar or desktop header
  useEffect(() => {
    if (focusAddSignal === 0) return;
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      amountInputRef.current?.focus();
    }, 120);
  }, [focusAddSignal]);

  const handleSaveStartingBalance = () => {
    const cleaned = draftStartingBalance.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    const nextVal = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
    setIsEditingBalance(false);
    onUpdateWallet(
      {
        ...wallet,
        startingBalance: nextVal,
        updatedAt: Date.now(),
      },
      `Starting balance set to ${formatCurrency(nextVal)}`
    );
  };

  const handleQuickAmount = (val: number) => {
    const current = parseFloat(amountInput) || 0;
    const next = current > 0 ? current + val : val;
    setAmountInput(next.toFixed(2));
    setFormError(null);
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = amountInput.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError('Enter an amount greater than $0.00.');
      amountInputRef.current?.focus();
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;
    const cleanTitle =
      titleInput.trim() ||
      (linkedCardName ? linkedCardName : txType === 'spend' ? 'Purchase' : 'Added Funds');

    const newTx: WalletTransaction = {
      id: createTransactionId(),
      type: txType,
      amount: rounded,
      title: cleanTitle,
      note: null,
      linkedCardName: linkedCardName || null,
      createdAt: Date.now(),
    };

    onUpdateWallet(
      {
        ...wallet,
        transactions: [newTx, ...wallet.transactions],
        updatedAt: Date.now(),
      },
      txType === 'spend'
        ? `Deducted ${formatCurrency(rounded)}`
        : `Added ${formatCurrency(rounded)}`
    );

    setAmountInput('');
    setTitleInput('');
    setLinkedCardName('');
    setFormError(null);
  };

  const handleDeleteTransaction = (tx: WalletTransaction) => {
    onUpdateWallet(
      {
        ...wallet,
        transactions: wallet.transactions.filter((item) => item.id !== tx.id),
        updatedAt: Date.now(),
      },
      tx.type === 'spend'
        ? `Removed "${tx.title}" (+${formatCurrency(tx.amount)} restored)`
        : `Removed "${tx.title}"`
    );
  };

  const handleResetSpending = () => {
    setConfirmReset(false);
    onUpdateWallet(
      {
        startingBalance: wallet.startingBalance,
        transactions: [],
        updatedAt: Date.now(),
      },
      'Cleared spending history'
    );
  };

  // Filter transactions by header search query and group by day
  const groupedTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = wallet.transactions.filter((tx) => {
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        (tx.linkedCardName?.toLowerCase().includes(q) ?? false) ||
        tx.amount.toFixed(2).includes(q)
      );
    });

    const groups: { label: string; items: WalletTransaction[] }[] = [];
    for (const tx of filtered) {
      const label = formatDayHeading(tx.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(tx);
      } else {
        groups.push({ label, items: [tx] });
      }
    }
    return groups;
  }, [wallet.transactions, searchQuery]);

  const isNegative = summary.currentBalance < 0;
  const isLow = summary.totalBudget > 0 && summary.percentRemaining <= 20 && !isNegative;

  const parsedPreviewAmount = parseFloat(amountInput.replace(/[^0-9.]/g, ''));
  const hasValidPreview = Number.isFinite(parsedPreviewAmount) && parsedPreviewAmount > 0;

  return (
    <div className="space-y-6 animate-fade-scale max-w-4xl mx-auto">
      {/* 1. Balance Hero Card */}
      <div
        className={`relative rounded-3xl p-5 sm:p-7 text-white overflow-hidden shadow-sm transition-colors ${
          isNegative
            ? 'bg-gradient-to-br from-rose-600 via-red-600 to-rose-700'
            : 'bg-gradient-to-br from-[#2052DE] via-[#2563EB] to-[#1D4ED8] dark:from-[#1e3a8a] dark:via-[#2563eb] dark:to-[#1e40af]'
        }`}
      >
        <div className="absolute -right-14 -top-14 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              Available Balance
            </span>
            <div className="mt-1.5 text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
              {formatCurrency(summary.currentBalance)}
            </div>

            {/* Starting Balance Inline Row */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {isEditingBalance ? (
                <div className="flex items-center gap-1.5 bg-black/25 backdrop-blur-xs rounded-full pl-3 pr-1.5 py-1 border border-white/30">
                  <span className="text-xs font-semibold text-white/80">Starting $</span>
                  <input
                    ref={balanceInputRef}
                    type="text"
                    inputMode="decimal"
                    value={draftStartingBalance}
                    onChange={(e) => setDraftStartingBalance(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveStartingBalance();
                      if (e.key === 'Escape') setIsEditingBalance(false);
                    }}
                    placeholder="500.00"
                    className="w-24 bg-transparent text-white placeholder-white/50 text-xs font-bold tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveStartingBalance}
                    className="p-1 rounded-full bg-white text-blue-700 hover:bg-blue-50 cursor-pointer"
                    aria-label="Save starting balance"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingBalance(false)}
                    className="p-1 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                    aria-label="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDraftStartingBalance(
                      wallet.startingBalance > 0 ? wallet.startingBalance.toFixed(2) : ''
                    );
                    setIsEditingBalance(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-xs text-xs font-semibold text-white border border-white/20 transition-colors cursor-pointer"
                >
                  <span>
                    {wallet.startingBalance > 0
                      ? `Starting: ${formatCurrency(wallet.startingBalance)}`
                      : 'Set Starting Balance'}
                  </span>
                  <Pencil className="w-3 h-3 opacity-85" />
                </button>
              )}

              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-black/20 text-xs font-semibold text-white/95 tabular-nums">
                Spent: {formatCurrency(summary.totalSpent)}
              </span>

              {summary.totalTopUp > 0 && (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-400/25 text-xs font-semibold text-white tabular-nums">
                  Added: +{formatCurrency(summary.totalTopUp)}
                </span>
              )}
            </div>
          </div>

          <div className="hidden sm:flex w-16 h-16 rounded-full border-2 border-white/20 bg-white/10 items-center justify-center flex-shrink-0">
            <Wallet className="w-7 h-7 text-white stroke-[1.9]" />
          </div>
        </div>

        {/* Remaining Balance Progress Bar */}
        {summary.totalBudget > 0 && (
          <div className="relative z-10 mt-5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/85">
              <span>
                {isNegative
                  ? 'Over budget'
                  : isLow
                  ? 'Low balance remaining'
                  : `${Math.round(summary.percentRemaining)}% remaining`}
              </span>
              <span className="tabular-nums">
                {formatCurrency(summary.totalSpent)} / {formatCurrency(summary.totalBudget)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/25 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isNegative ? 'bg-white' : isLow ? 'bg-amber-300' : 'bg-white'
                }`}
                style={{ width: `${summary.percentRemaining}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Quick Log Purchase / Add Funds Card */}
      <div
        ref={formCardRef}
        className="bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] p-4 sm:p-5 shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Spend vs Add Funds Segmented Pill */}
          <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-[#202123] border border-slate-200/70 dark:border-[#26282a]">
            <button
              type="button"
              onClick={() => setTxType('spend')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                txType === 'spend'
                  ? 'bg-white dark:bg-[#26282a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#9aa0a6]'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5 text-rose-500" />
              Spend
            </button>
            <button
              type="button"
              onClick={() => setTxType('topup')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                txType === 'topup'
                  ? 'bg-white dark:bg-[#26282a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#9aa0a6]'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
              Add Funds
            </button>
          </div>

          {/* Quick Amount Chips */}
          <div className="flex items-center gap-1.5">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handleQuickAmount(amt)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer active:scale-95"
              >
                +${amt}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddTransaction} className="space-y-3">
          {formError && (
            <div className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 text-red-600 dark:text-red-300 text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {/* Amount Input */}
            <div className="sm:col-span-4 relative flex items-center">
              <span className="absolute left-3.5 text-sm font-bold text-slate-400 pointer-events-none">
                $
              </span>
              <input
                ref={amountInputRef}
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setFormError(null);
                }}
                placeholder="0.00"
                className="w-full h-11 pl-7 pr-3.5 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-base font-bold tabular-nums text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            {/* Description Input */}
            <div className={cards.length > 0 ? 'sm:col-span-5' : 'sm:col-span-8'}>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={txType === 'spend' ? 'What did you buy? (e.g., Coffee, Lunch)' : 'Source (e.g., Paycheck, Refund)'}
                maxLength={100}
                className="w-full h-11 px-4 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            {/* Optional Linked Card Dropdown */}
            {cards.length > 0 && (
              <div className="sm:col-span-3">
                <select
                  value={linkedCardName}
                  onChange={(e) => setLinkedCardName(e.target.value)}
                  className="w-full h-11 px-3 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-xs font-semibold text-slate-700 dark:text-[#e8eaed] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  aria-label="Card used (optional)"
                >
                  <option value="">Card (optional)</option>
                  {cards.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            type="submit"
            className={`w-full h-11 rounded-2xl text-sm font-bold text-white shadow-xs transition-all cursor-pointer google-btn-press ${
              txType === 'spend'
                ? 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {txType === 'spend'
              ? hasValidPreview
                ? `Deduct ${formatCurrency(parsedPreviewAmount)}`
                : 'Log Purchase & Deduct'
              : hasValidPreview
              ? `Add ${formatCurrency(parsedPreviewAmount)} to Balance`
              : 'Add Funds to Balance'}
          </button>
        </form>
      </div>

      {/* 3. Mini Spending Insights Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="bg-white dark:bg-[#18191b] rounded-2xl border border-slate-200/80 dark:border-[#26282a] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[#8e9196]">
            <TrendingDown className="w-3.5 h-3.5 text-blue-500 dark:text-[#8ab4f8]" />
            <span>Today</span>
          </div>
          <div className="mt-1.5 text-base sm:text-xl font-bold text-slate-900 dark:text-[#f8f9fa] tabular-nums truncate">
            {formatCurrency(summary.spentToday)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#18191b] rounded-2xl border border-slate-200/80 dark:border-[#26282a] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[#8e9196]">
            <Calendar className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
            <span>Last 7 Days</span>
          </div>
          <div className="mt-1.5 text-base sm:text-xl font-bold text-slate-900 dark:text-[#f8f9fa] tabular-nums truncate">
            {formatCurrency(summary.spentThisWeek)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#18191b] rounded-2xl border border-slate-200/80 dark:border-[#26282a] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[#8e9196]">
            <Receipt className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Avg Spend</span>
          </div>
          <div className="mt-1.5 text-base sm:text-xl font-bold text-slate-900 dark:text-[#f8f9fa] tabular-nums truncate">
            {formatCurrency(summary.avgPurchase)}
          </div>
        </div>
      </div>

      {/* 4. Transaction History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#f8f9fa]">
            Activity ({wallet.transactions.length})
          </h3>

          {wallet.transactions.length > 0 && (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Clear all?
                </span>
                <button
                  type="button"
                  onClick={handleResetSpending}
                  className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-600 text-white cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-[#8e9196] hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear history
              </button>
            )
          )}
        </div>

        {groupedTransactions.length === 0 ? (
          <div className="bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] p-10 text-center shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#202123] text-slate-400 flex items-center justify-center mx-auto">
              <Receipt className="w-6 h-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-[#e8eaed]">
              {wallet.transactions.length === 0 ? 'No purchases logged yet' : 'No matching transactions'}
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-[#8e9196]">
              {wallet.transactions.length === 0
                ? 'Set your starting balance above and log purchases as you go.'
                : 'Try a different search term.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedTransactions.map((group) => (
              <div key={group.label} className="space-y-1.5">
                <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8e9196]">
                  {group.label}
                </div>
                <div className="bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] divide-y divide-slate-100 dark:divide-[#26282a] overflow-hidden shadow-2xs">
                  {group.items.map((tx) => {
                    const isSpend = tx.type === 'spend';
                    return (
                      <div
                        key={tx.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#202123]/60 transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                              isSpend
                                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isSpend ? (
                              <ArrowDownLeft className="w-4 h-4 stroke-[2.2]" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-slate-900 dark:text-[#f8f9fa] truncate">
                              {tx.title}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 dark:text-[#8e9196]">
                              <span>{formatTime(tx.createdAt)}</span>
                              {tx.linkedCardName && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#26282a] text-slate-600 dark:text-[#c4c7c5] font-medium truncate max-w-[140px]">
                                  <CreditCard className="w-3 h-3 flex-shrink-0" />
                                  {tx.linkedCardName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              isSpend
                                ? 'text-slate-900 dark:text-[#f8f9fa]'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isSpend ? `-${formatCurrency(tx.amount)}` : `+${formatCurrency(tx.amount)}`}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleDeleteTransaction(tx)}
                            className="p-1.5 rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                            title="Delete transaction"
                            aria-label={`Delete ${tx.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
