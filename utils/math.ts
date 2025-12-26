import { Expense, Debt, BalanceMap, User } from '../types';

/**
 * Calculates the net balance for each user in a group based on expenses.
 */
export const calculateBalances = (expenses: Expense[], groupMembers: string[]): BalanceMap => {
  const balances: BalanceMap = {};

  // Initialize 0 for everyone
  groupMembers.forEach(id => balances[id] = 0);

  expenses.forEach(expense => {
    const payerId = expense.payerId;
    const amountPaid = expense.amount;

    // Payer gets positive balance (they are owed money conceptually initially, before subtracting their share)
    // Actually simpler: Payer paid X. They are owed X.
    // Each splitter owes Y.
    // Net for Payer = +X - (their share)
    // Net for Splitter = - (their share)
    
    // Let's do it by flow:
    // Payer 'gives' money to the pot.
    balances[payerId] = (balances[payerId] || 0) + amountPaid;

    // Everyone 'takes' their share from the pot (consumes value).
    expense.splits.forEach(split => {
      balances[split.userId] = (balances[split.userId] || 0) - split.owedAmount;
    });
  });

  return balances;
};

/**
 * Simplifies debts to minimize the number of transactions.
 * Uses a greedy algorithm: match max debtor with max creditor.
 */
export const simplifyDebts = (balances: BalanceMap): Debt[] => {
  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  Object.entries(balances).forEach(([id, amount]) => {
    // Floating point correction
    const val = Math.round(amount * 100) / 100;
    if (val < -0.01) debtors.push({ id, amount: val });
    if (val > 0.01) creditors.push({ id, amount: val });
  });

  // Sort by magnitude (descending) to optimize greedy matching
  debtors.sort((a, b) => a.amount - b.amount); // Most negative first
  creditors.sort((a, b) => b.amount - a.amount); // Most positive first

  const transactions: Debt[] = [];

  let i = 0; // debtor index
  let j = 0; // creditor index

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    // The amount to settle is the minimum of what debtor owes and creditor is owed
    const amount = Math.min(Math.abs(debtor.amount), creditor.amount);
    
    // Floating point safety check
    if (amount > 0.01) {
        transactions.push({
        from: debtor.id,
        to: creditor.id,
        amount: Math.round(amount * 100) / 100
        });
    }

    // Adjust remaining amounts
    debtor.amount += amount;
    creditor.amount -= amount;

    // Move indices if settled (allow small float margin)
    if (Math.abs(debtor.amount) < 0.01) i++;
    if (Math.abs(creditor.amount) < 0.01) j++;
  }

  return transactions;
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Math.abs(amount));
};
