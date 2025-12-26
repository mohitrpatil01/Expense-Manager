const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(bodyParser.json());

// --- In-Memory Database (Mock Data) ---

let users = [
  { id: 'u1', name: 'Alice', avatarUrl: 'https://picsum.photos/seed/alice/100/100' },
  { id: 'u2', name: 'Bob', avatarUrl: 'https://picsum.photos/seed/bob/100/100' },
  { id: 'u3', name: 'Charlie', avatarUrl: 'https://picsum.photos/seed/charlie/100/100' },
  { id: 'u4', name: 'Dave', avatarUrl: 'https://picsum.photos/seed/dave/100/100' },
  { id: 'u5', name: 'Eve', avatarUrl: 'https://picsum.photos/seed/eve/100/100' },
  { id: 'u6', name: 'Frank', avatarUrl: 'https://picsum.photos/seed/frank/100/100' },
];

let groups = [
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

let expenses = [
  {
    id: 'e1',
    groupId: 'g1',
    description: 'Dinner at Le Petit',
    amount: 120,
    payerId: 'u1',
    splitType: 'EQUAL',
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
    splitType: 'EQUAL',
    splits: [
      { userId: 'u1', owedAmount: 20 },
      { userId: 'u2', owedAmount: 20 },
      { userId: 'u3', owedAmount: 20 },
    ],
    date: new Date().toISOString(),
  }
];

// --- Routes ---

// Health Check
app.get('/', (req, res) => {
  res.send('FairShare API is running');
});

// Users
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  
  const newUser = {
    id: `u${Date.now()}`,
    name,
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
  };
  
  users.push(newUser);
  res.status(201).json(newUser);
});

// Groups
app.get('/api/groups', (req, res) => {
  res.json(groups);
});

app.post('/api/groups', (req, res) => {
  const { name, memberIds } = req.body;
  if (!name || !memberIds || memberIds.length === 0) {
    return res.status(400).json({ error: 'Invalid group data' });
  }
  
  const newGroup = {
    id: `g${Date.now()}`,
    name,
    memberIds
  };
  
  groups.push(newGroup);
  res.status(201).json(newGroup);
});

// Add Member to Group
app.post('/api/groups/:id/members', (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  
  const group = groups.find(g => g.id === id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  
  if (!group.memberIds.includes(userId)) {
    group.memberIds.push(userId);
  }
  
  res.json(group);
});

// Expenses
app.get('/api/expenses', (req, res) => {
  const { groupId } = req.query;
  if (groupId) {
    const filtered = expenses.filter(e => e.groupId === groupId);
    return res.json(filtered);
  }
  res.json(expenses);
});

app.post('/api/expenses', (req, res) => {
  const expenseData = req.body;
  
  // Basic validation
  if (!expenseData.groupId || !expenseData.amount || !expenseData.payerId) {
    return res.status(400).json({ error: 'Missing required expense fields' });
  }

  const newExpense = {
    ...expenseData,
    id: `e${Date.now()}`,
    date: expenseData.date || new Date().toISOString()
  };

  expenses.unshift(newExpense); // Add to beginning
  res.status(201).json(newExpense);
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});