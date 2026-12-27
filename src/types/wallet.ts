export type TransactionType = 'spend' | 'topup';

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  note?: string | null;
  linkedCardName?: string | null;
  createdAt: number;
}

export interface WalletState {
  startingBalance: number;
  transactions: WalletTransaction[];
  updatedAt: number;
}

export function calculateWalletSummary(wallet: WalletState) {
  let totalSpent = 0;
  let totalTopUp = 0;

  for (const tx of wallet.transactions) {
    if (tx.type === 'spend') {
      totalSpent += tx.amount;
    } else {
      totalTopUp += tx.amount;
    }
  }

  const totalBudget = wallet.startingBalance + totalTopUp;
  const currentBalance = totalBudget - totalSpent;
  const percentRemaining =
    totalBudget > 0 ? Math.max(0, Math.min(100, (currentBalance / totalBudget) * 100)) : 0;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;

  let spentToday = 0;
  let spentThisWeek = 0;
  let spendCount = 0;

  for (const tx of wallet.transactions) {
    if (tx.type !== 'spend') continue;
    spendCount += 1;
    if (tx.createdAt >= startOfToday) spentToday += tx.amount;
    if (tx.createdAt >= startOfWeek) spentThisWeek += tx.amount;
  }

  const avgPurchase = spendCount > 0 ? totalSpent / spendCount : 0;

  return {
    totalBudget,
    totalSpent,
    totalTopUp,
    currentBalance,
    percentRemaining,
    spentToday,
    spentThisWeek,
    spendCount,
    avgPurchase,
  };
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}
