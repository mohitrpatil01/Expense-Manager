import { User, Group, Expense, SplitType, Split } from '../types';
import { MOCK_USERS, MOCK_GROUPS, MOCK_EXPENSES } from '../constants';

const API_BASE_URL = 'http://localhost:3001/api';

// In-memory fallback state for when backend is unavailable
// We initialize this with the mock data so the app has content immediately
// even if the backend server isn't running.
let localUsers: User[] = [...MOCK_USERS];
let localGroups: Group[] = [...MOCK_GROUPS];
let localExpenses: Expense[] = [...MOCK_EXPENSES];

// Helper to simulate network delay for local operations to feel realistic
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  async getUsers(): Promise<User[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/users`);
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, using mock data for getUsers");
      return localUsers;
    }
  },

  async createUser(name: string): Promise<User> {
    try {
      const res = await fetch(`${API_BASE_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error('Failed to create user');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, creating user locally");
      const newUser: User = {
        id: `u${Date.now()}`,
        name,
        avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
      };
      localUsers = [...localUsers, newUser];
      await delay(300);
      return newUser;
    }
  },

  async getGroups(): Promise<Group[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/groups`);
      if (!res.ok) throw new Error('Failed to fetch groups');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, using mock data for getGroups");
      return localGroups;
    }
  },

  async createGroup(name: string, memberIds: string[]): Promise<Group> {
    try {
      const res = await fetch(`${API_BASE_URL}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, memberIds }),
      });
      if (!res.ok) throw new Error('Failed to create group');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, creating group locally");
      const newGroup: Group = {
        id: `g${Date.now()}`,
        name,
        memberIds
      };
      // Update local state
      localGroups = [...localGroups, newGroup];
      await delay(300);
      return newGroup;
    }
  },

  async addMemberToGroup(groupId: string, userId: string): Promise<Group> {
    try {
      const res = await fetch(`${API_BASE_URL}/groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error('Failed to add member');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, updating group locally");
      localGroups = localGroups.map(g => {
        if (g.id === groupId && !g.memberIds.includes(userId)) {
          return { ...g, memberIds: [...g.memberIds, userId] };
        }
        return g;
      });
      await delay(300);
      const updated = localGroups.find(g => g.id === groupId);
      if (!updated) throw new Error("Group not found");
      return updated;
    }
  },

  async getExpenses(groupId?: string): Promise<Expense[]> {
    try {
      const url = groupId 
        ? `${API_BASE_URL}/expenses?groupId=${groupId}`
        : `${API_BASE_URL}/expenses`;
      
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch expenses');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, using mock data for getExpenses");
      if (groupId) {
        return localExpenses.filter(e => e.groupId === groupId);
      }
      return localExpenses;
    }
  },

  async createExpense(expense: Omit<Expense, 'id' | 'date'>): Promise<Expense> {
    try {
      const res = await fetch(`${API_BASE_URL}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expense),
      });
      if (!res.ok) throw new Error('Failed to create expense');
      return res.json();
    } catch (e) {
      console.warn("Backend unavailable, creating expense locally");
      const newExpense: Expense = {
        ...expense,
        id: `e${Date.now()}`,
        date: new Date().toISOString()
      };
      // Update local state (prepend to keep sorted by newest roughly)
      localExpenses = [newExpense, ...localExpenses];
      await delay(300);
      return newExpense;
    }
  }
};