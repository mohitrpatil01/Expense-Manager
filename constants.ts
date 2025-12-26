import { User, Group, Expense, SplitType } from './types';

export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Alice', avatarUrl: 'https://picsum.photos/seed/alice/100/100' },
  { id: 'u2', name: 'Bob', avatarUrl: 'https://picsum.photos/seed/bob/100/100' },
  { id: 'u3', name: 'Charlie', avatarUrl: 'https://picsum.photos/seed/charlie/100/100' },
  { id: 'u4', name: 'Dave', avatarUrl: 'https://picsum.photos/seed/dave/100/100' },
];

export const MOCK_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Trip to Paris',
    memberIds: ['u1', 'u2', 'u3', 'u4'],
  },
  {
    id: 'g2',
    name: 'House Expenses',
    memberIds: ['u1', 'u2'],
  }
];

// Initial expenses for demonstration
export const MOCK_EXPENSES: Expense[] = [
  {
    id: 'e1',
    groupId: 'g1',
    description: 'Dinner at Le Petit',
    amount: 120,
    payerId: 'u1',
    splitType: SplitType.EQUAL,
    splits: [
      { userId: 'u1', owedAmount: 30 },
      { userId: 'u2', owedAmount: 30 },
      { userId: 'u3', owedAmount: 30 },
      { userId: 'u4', owedAmount: 30 },
    ],
    date: new Date().toISOString(),
  },
  {
    id: 'e2',
    groupId: 'g1',
    description: 'Museum Tickets',
    amount: 60,
    payerId: 'u2',
    splitType: SplitType.EQUAL,
    splits: [
      { userId: 'u1', owedAmount: 20 },
      { userId: 'u2', owedAmount: 20 },
      { userId: 'u3', owedAmount: 20 }, // Dave didn't go
    ],
    date: new Date().toISOString(),
  }
];