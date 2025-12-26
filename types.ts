export interface User {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface Group {
  id: string;
  name: string;
  memberIds: string[];
  createdResult?: string;
}

export enum SplitType {
  EQUAL = 'EQUAL',
  EXACT = 'EXACT',
  PERCENTAGE = 'PERCENTAGE',
}

export interface Split {
  userId: string;
  amount?: number; // For EXACT
  percentage?: number; // For PERCENTAGE
  owedAmount: number; // Calculated final amount owed by this user
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number;
  payerId: string;
  splitType: SplitType;
  splits: Split[];
  date: string;
}

export interface Debt {
  from: string; // User ID who owes
  to: string; // User ID who is owed
  amount: number;
}

export interface BalanceMap {
  [userId: string]: number; // Positive = owed to user, Negative = owes others
}