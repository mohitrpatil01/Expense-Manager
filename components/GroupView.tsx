import React, { useMemo, useState } from 'react';
import { Group, User, Expense, Debt } from '../types';
import { calculateBalances, simplifyDebts, formatCurrency } from '../utils/math';
import { simplifyDebtsWithAI } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface GroupViewProps {
  group: Group;
  users: User[];
  expenses: Expense[];
  onAddExpenseClick: () => void;
  onBack: () => void;
  onAddMember: (userId: string) => void;
  onAddNewMember: (name: string) => void;
}

export const GroupView: React.FC<GroupViewProps> = ({
  group,
  users,
  expenses,
  onAddExpenseClick,
  onBack,
  onAddMember,
  onAddNewMember
}) => {
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'description'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [newMemberName, setNewMemberName] = useState('');
  
  // AI Optimization State
  const [aiSettlements, setAiSettlements] = useState<Debt[] | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  
  // Filter expenses for this group
  const rawGroupExpenses = useMemo(() => 
    expenses.filter(e => e.groupId === group.id), 
    [expenses, group.id]
  );
  
  // Calculate balances based on all group expenses
  const balances = useMemo(() => calculateBalances(rawGroupExpenses, group.memberIds), [rawGroupExpenses, group]);
  const simplifiedDebts = useMemo(() => simplifyDebts(balances), [balances]);

  // Determine which settlements to show (AI or Algorithm)
  const displayedDebts = aiSettlements || simplifiedDebts;

  // Sort expenses for display
  const sortedExpenses = useMemo(() => {
    return [...rawGroupExpenses].sort((a, b) => {
      let res = 0;
      if (sortBy === 'date') {
        res = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortBy === 'amount') {
        res = a.amount - b.amount;
      } else if (sortBy === 'description') {
        res = a.description.localeCompare(b.description);
      }
      return sortOrder === 'asc' ? res : -res;
    });
  }, [rawGroupExpenses, sortBy, sortOrder]);

  const chartData = group.memberIds.map(id => {
    const user = users.find(u => u.id === id);
    return {
      name: user?.name || 'Unknown',
      balance: balances[id] || 0,
      avatar: user?.avatarUrl
    };
  });

  const getUser = (id: string) => users.find(u => u.id === id);
  const availableUsers = users.filter(u => !group.memberIds.includes(u.id));

  const handleCreateMemberSubmit = () => {
    if (newMemberName.trim()) {
        onAddNewMember(newMemberName.trim());
        setNewMemberName('');
    }
  };

  const handleAiOptimize = async () => {
    if (aiSettlements) {
        // Toggle off
        setAiSettlements(null);
        return;
    }
    setIsOptimizing(true);
    try {
        // Pass only the relevant users
        const groupUsers = users.filter(u => group.memberIds.includes(u.id));
        const result = await simplifyDebtsWithAI(balances, groupUsers);
        setAiSettlements(result);
    } catch (e) {
        console.error("AI Optimization failed", e);
    } finally {
        setIsOptimizing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md -mx-4 px-4 py-4 mb-4 border-b border-slate-200/60 flex items-center justify-between transition-all">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 shadow-sm transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{group.name}</h1>
            <button 
              onClick={() => setIsMembersModalOpen(true)}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 px-2 py-1 -ml-2 rounded-lg transition-colors group/btn"
            >
                <span className="flex -space-x-1">
                    {group.memberIds.slice(0,3).map(id => (
                        <img key={id} src={getUser(id)?.avatarUrl} className="w-5 h-5 rounded-full ring-2 ring-slate-50" />
                    ))}
                    {group.memberIds.length > 3 && (
                        <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-2 ring-slate-50">+{group.memberIds.length - 3}</div>
                    )}
                </span>
                <span className="group-hover/btn:underline decoration-2 underline-offset-2">{group.memberIds.length} members</span>
                <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded-md opacity-0 group-hover/btn:opacity-100 transition-opacity">Edit</span>
            </button>
          </div>
        </div>
        
        <button 
            onClick={onAddExpenseClick}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-200 transition-all hover:scale-105 active:scale-95"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
            </svg>
            <span className="hidden sm:inline">Add Expense</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Stats & Debt (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
            
            {/* Balance Chart */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-800">Balances</h3>
                    <div className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">NET</div>
                </div>
                <div className="h-56 w-full -ml-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 30, bottom: 0 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={70} tick={{fontSize: 11, fontWeight: 600, fill: '#64748b'}} interval={0} axisLine={false} tickLine={false} />
                            <Tooltip 
                                cursor={{fill: '#f1f5f9', opacity: 0.4}}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                formatter={(value: number) => [formatCurrency(value), 'Net Balance']}
                            />
                            <Bar dataKey="balance" radius={[0, 4, 4, 0]} barSize={20}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.balance >= 0 ? '#10b981' : '#f43f5e'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Smart Settlements */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 overflow-hidden relative transition-all">
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-4 -mt-4 opacity-50 transition-colors ${aiSettlements ? 'bg-fuchsia-100' : 'bg-indigo-50'}`}></div>
                
                <div className="flex justify-between items-center mb-4 relative z-10">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        {aiSettlements ? 'AI Optimized' : 'Suggested Pays'}
                        {aiSettlements && (
                             <span className="flex h-2 w-2 rounded-full bg-fuchsia-500 animate-pulse"></span>
                        )}
                    </h3>
                    
                    <button 
                        onClick={handleAiOptimize}
                        disabled={isOptimizing}
                        className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all flex items-center gap-1 ${
                            aiSettlements 
                            ? 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100 hover:bg-fuchsia-100' 
                            : 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100'
                        }`}
                    >
                        {isOptimizing ? (
                            <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clipRule="evenodd" /></svg>
                        )}
                        {aiSettlements ? 'Reset' : 'Optimize'}
                    </button>
                </div>
                
                {displayedDebts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-slate-600 font-medium">Everything is settled!</p>
                        <p className="text-xs text-slate-400">No pending debts in this group.</p>
                    </div>
                ) : (
                    <div className="space-y-3 relative z-10">
                        {displayedDebts.map((debt, idx) => {
                            const fromUser = getUser(debt.from);
                            const toUser = getUser(debt.to);
                            return (
                                <div key={idx} className={`flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 transition-colors group animate-fade-in ${aiSettlements ? 'hover:border-fuchsia-200' : 'hover:border-indigo-200'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <img src={fromUser?.avatarUrl} className="w-10 h-10 rounded-full border-2 border-white" alt="" />
                                            <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                                                <div className="w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center">
                                                    <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-400 font-medium uppercase">Pays</p>
                                            <p className="font-bold text-slate-700 text-sm">{toUser?.name}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className={`block font-bold text-lg ${aiSettlements ? 'text-fuchsia-600' : 'text-indigo-600'}`}>{formatCurrency(debt.amount)}</span>
                                        <button className={`text-[10px] font-bold uppercase transition-colors ${aiSettlements ? 'text-fuchsia-400 hover:text-fuchsia-600' : 'text-indigo-400 hover:text-indigo-600'}`}>Mark Paid</button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>

        {/* Right Column: Feed (8 Cols) */}
        <div className="lg:col-span-8">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 min-h-[500px]">
                {/* Header with Sort Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        Recent Activity
                    </h3>
                    
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <select 
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as any)}
                                className="appearance-none bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 hover:border-indigo-200 transition-colors cursor-pointer uppercase tracking-wider"
                            >
                                <option value="date">Date</option>
                                <option value="amount">Amount</option>
                                <option value="description">Description</option>
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                            </div>
                        </div>
                        
                        <button 
                            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                            className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors shadow-sm"
                            title={sortOrder === 'asc' ? "Ascending" : "Descending"}
                        >
                            {sortOrder === 'asc' ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M14.707 12.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.293 7.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L6.707 7.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
                <div className="h-px w-full bg-slate-100 mb-6"></div>
                
                {sortedExpenses.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 opacity-50">
                        <img src="https://cdn-icons-png.flaticon.com/512/7486/7486744.png" className="w-24 h-24 mb-4 grayscale opacity-50" alt="No expenses" />
                        <p className="text-slate-500 font-medium">No expenses recorded yet.</p>
                        <button onClick={onAddExpenseClick} className="mt-2 text-indigo-600 font-bold hover:underline">Add the first one!</button>
                    </div>
                )}

                <div className="space-y-4">
                    {sortedExpenses.map((expense, idx) => {
                        const payer = getUser(expense.payerId);
                        const mySplit = expense.splits.find(s => s.userId === users[0].id); // Assuming current user is first in list for demo
                        const isPayer = expense.payerId === users[0].id;
                        
                        return (
                            <div key={expense.id} className="group flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 animate-fade-in" style={{animationDelay: `${idx * 50}ms`}}>
                                {/* Date Box */}
                                <div className="flex-shrink-0 w-14 h-14 bg-slate-100 rounded-xl flex flex-col items-center justify-center border border-slate-200 group-hover:bg-white group-hover:shadow-sm transition-all">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{new Date(expense.date).toLocaleString('default', { month: 'short' })}</span>
                                    <span className="text-xl font-bold text-slate-700 leading-none mt-0.5">{new Date(expense.date).getDate()}</span>
                                </div>

                                {/* Main Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-baseline justify-between">
                                        <h4 className="font-bold text-slate-800 text-lg truncate pr-4">{expense.description}</h4>
                                        <span className="sm:hidden font-bold text-slate-900">{formatCurrency(expense.amount)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <img src={payer?.avatarUrl} className="w-4 h-4 rounded-full" />
                                        <p className="text-xs text-slate-500">
                                            <span className="font-semibold text-slate-700">{payer?.name}</span> paid <span className="font-semibold text-slate-700">{formatCurrency(expense.amount)}</span>
                                        </p>
                                    </div>
                                </div>

                                {/* User Context */}
                                <div className="hidden sm:flex flex-col items-end min-w-[100px]">
                                    {isPayer ? (
                                        <>
                                            <span className="text-emerald-600 font-bold text-sm">You lent</span>
                                            <span className="text-emerald-700 font-bold text-base">{formatCurrency(expense.amount - (mySplit?.owedAmount || 0))}</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-rose-500 font-bold text-sm">You owe</span>
                                            <span className="text-rose-600 font-bold text-base">{formatCurrency(mySplit?.owedAmount || 0)}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
      </div>
    
    {/* Manage Members Modal */}
    {isMembersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md flex flex-col max-h-[85vh] transform transition-all scale-100">
                <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">Group Members</h2>
                        <p className="text-xs text-slate-500 font-medium">Manage who is in this group</p>
                    </div>
                    <button onClick={() => setIsMembersModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    {/* Current Members */}
                    <div className="mb-6">
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">In this group</h3>
                        <div className="space-y-2">
                            {group.memberIds.map(id => {
                                const u = getUser(id);
                                return (
                                    <div key={id} className="flex items-center gap-3 p-2 rounded-xl border border-slate-100 bg-slate-50">
                                        <img src={u?.avatarUrl} className="w-8 h-8 rounded-full" />
                                        <span className="font-semibold text-slate-700">{u?.name}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Add Members */}
                    <div>
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Add people</h3>
                        <div className="space-y-2">
                            {availableUsers.map(u => (
                                <div key={u.id} className="flex items-center justify-between p-2 rounded-xl border border-dashed border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all group">
                                    <div className="flex items-center gap-3">
                                        <img src={u.avatarUrl} className="w-8 h-8 rounded-full opacity-70 group-hover:opacity-100 transition-opacity" />
                                        <span className="font-medium text-slate-600 group-hover:text-indigo-900 transition-colors">{u.name}</span>
                                    </div>
                                    <button 
                                        onClick={() => onAddMember(u.id)}
                                        className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"
                                    >
                                        Add
                                    </button>
                                </div>
                            ))}
                            
                            {/* New Member Input */}
                            <div className="mt-4 pt-4 border-t border-slate-100">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Or create new person</h3>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        placeholder="Name (e.g. John)"
                                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                        value={newMemberName}
                                        onChange={(e) => setNewMemberName(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleCreateMemberSubmit()}
                                    />
                                    <button 
                                        onClick={handleCreateMemberSubmit}
                                        disabled={!newMemberName.trim()}
                                        className="px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Create
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )}

    </div>
  );
};