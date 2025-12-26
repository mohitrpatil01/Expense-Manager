import React, { useState, useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import { Group, User, Expense, SplitType, Split } from './types';
import { GroupView } from './components/GroupView';
import { ExpenseModal } from './components/ExpenseModal';
import { formatCurrency, calculateBalances } from './utils/math';
import { api } from './services/api';

// Dashboard Component
const Dashboard: React.FC<{ 
    groups: Group[]; 
    users: User[]; 
    expenses: Expense[];
    onGroupSelect: (id: string) => void; 
    currentUser: User;
    onCreateGroup: (name: string, memberIds: string[]) => void;
    isLoading: boolean;
}> = ({ groups, users, expenses, onGroupSelect, currentUser, onCreateGroup, isLoading }) => {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupMembers, setNewGroupMembers] = useState<Set<string>>(new Set(currentUser ? [currentUser.id] : []));

    useEffect(() => {
        if (currentUser) {
            setNewGroupMembers(new Set([currentUser.id]));
        }
    }, [currentUser]);

    const handleCreate = () => {
        if (!newGroupName.trim() || newGroupMembers.size < 2) return;
        onCreateGroup(newGroupName, Array.from(newGroupMembers));
        setIsCreateModalOpen(false);
        setNewGroupName('');
        if (currentUser) setNewGroupMembers(new Set([currentUser.id]));
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
                    <p className="text-slate-400 font-medium animate-pulse">Loading Divvy...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-10 animate-fade-in pt-4">
            {/* Hero Section */}
            <div className="relative overflow-hidden bg-slate-900 rounded-[2.5rem] p-8 md:p-12 text-white shadow-2xl shadow-slate-200 transition-all duration-500 hover:shadow-slate-300">
                
                {/* Abstract Shapes/Gradients */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-indigo-500 rounded-full blur-[100px] opacity-40 animate-pulse"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-fuchsia-500 rounded-full blur-[100px] opacity-30"></div>
                
                {/* Content Container */}
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
                    
                    {/* Brand & Welcome */}
                    <div className="space-y-6 w-full md:max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 backdrop-blur-md">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
                            <span className="text-xs font-medium text-indigo-100">AI Expense Manager</span>
                        </div>
                        
                        <div className="space-y-2">
                            <h1 className="text-6xl md:text-7xl font-black tracking-tight text-white leading-none">
                                Divvy
                                <span className="text-indigo-400">.</span>
                            </h1>
                            <p className="text-slate-300 text-lg max-w-md font-medium leading-relaxed">
                                The smartest way to split bills and track shared expenses with friends.
                            </p>
                        </div>

                        {/* User Pill */}
                         <div className="flex items-center gap-3 pt-4 border-t border-white/10 w-fit pr-6">
                             <div className="relative">
                                <img src={currentUser?.avatarUrl} alt="Me" className="w-10 h-10 rounded-full border-2 border-indigo-500 bg-indigo-900" />
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full"></div>
                             </div>
                             <div className="flex flex-col">
                                 <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Logged in as : </span>
                                 <span className="text-sm font-bold text-white">{currentUser?.name}</span>
                             </div>
                        </div>
                    </div>
                    
                </div>
            </div>

            {/* Groups Section */}
            <div>
                <div className="flex items-center justify-between mb-6 px-2">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        Your Groups
                        <span className="bg-slate-200 text-slate-600 text-xs font-bold py-1 px-2.5 rounded-full">{groups.length}</span>
                    </h2>
                    <button 
                        onClick={() => setIsCreateModalOpen(true)}
                        className="group flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-5 py-2.5 rounded-xl hover:bg-indigo-100 transition-colors"
                    >
                        <span>Create Group</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 transition-transform group-hover:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>

                {groups.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-4">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <div className="max-w-xs">
                            <h3 className="text-lg font-bold text-slate-800 mb-1">No groups yet</h3>
                            <p className="text-slate-500 text-sm mb-4">Create a group to start splitting expenses with friends, roommates, or travel buddies.</p>
                            <button onClick={() => setIsCreateModalOpen(true)} className="text-indigo-600 font-bold text-sm hover:underline">Start a new group</button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {groups.map((group, idx) => {
                            const gExp = expenses.filter(e => e.groupId === group.id);
                            const userBal = calculateBalances(gExp, group.memberIds)[currentUser?.id] || 0;
                            
                            // Stagger animation
                            const delayClass = idx === 0 ? '' : idx === 1 ? 'delay-100' : 'delay-200';

                            return (
                                <div 
                                    key={group.id} 
                                    onClick={() => onGroupSelect(group.id)}
                                    className={`bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group animate-fade-in ${delayClass}`}
                                >
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 flex items-center justify-center text-slate-700 font-black text-2xl shadow-sm group-hover:border-indigo-200 group-hover:text-indigo-600 transition-colors">
                                            {group.name.charAt(0)}
                                        </div>
                                        <span className={`text-xs font-bold px-3 py-1.5 rounded-full border ${userBal >= 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                                            {userBal >= 0 ? 'You are owed' : 'You owe'} {formatCurrency(userBal)}
                                        </span>
                                    </div>
                                    <h3 className="font-bold text-xl text-slate-800 group-hover:text-indigo-600 transition-colors mb-2">{group.name}</h3>
                                    
                                    <div className="flex items-center justify-between mt-6 pt-5 border-t border-slate-50">
                                        <div className="flex -space-x-3 hover:space-x-0 transition-all duration-300">
                                            {group.memberIds.slice(0, 3).map(mid => (
                                                <img key={mid} className="inline-block h-9 w-9 rounded-full ring-2 ring-white bg-slate-100 transition-transform hover:scale-110 hover:z-10" src={users.find(u => u.id === mid)?.avatarUrl} alt=""/>
                                            ))}
                                            {group.memberIds.length > 3 && <div className="h-9 w-9 rounded-full bg-slate-100 ring-2 ring-white flex items-center justify-center text-xs font-bold text-slate-500">+{group.memberIds.length - 3}</div>}
                                        </div>
                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{group.memberIds.length} members</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create Group Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 transform transition-all scale-100">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-slate-900">Create Group</h2>
                            <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        
                        <div className="mb-6">
                            <label className="block text-sm font-bold text-slate-700 mb-2">Group Name</label>
                            <input 
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all" 
                                placeholder="e.g. Summer Trip 2024" 
                                value={newGroupName}
                                onChange={e => setNewGroupName(e.target.value)}
                                autoFocus
                            />
                        </div>

                        <div className="mb-8">
                            <label className="block text-sm font-bold text-slate-700 mb-2">Add Members</label>
                            <div className="max-h-60 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                                {users.filter(u => u.id !== currentUser?.id).map(user => {
                                    const isSelected = newGroupMembers.has(user.id);
                                    return (
                                        <div 
                                            key={user.id} 
                                            onClick={() => {
                                                const s = new Set(newGroupMembers);
                                                isSelected ? s.delete(user.id) : s.add(user.id);
                                                setNewGroupMembers(s);
                                            }}
                                            className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-all ${isSelected ? 'border-indigo-600 bg-indigo-50' : 'border-transparent hover:bg-slate-50'}`}
                                        >
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300'}`}>
                                                {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                            </div>
                                            <img src={user.avatarUrl} className="w-10 h-10 rounded-full bg-slate-200"/>
                                            <span className={`font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{user.name}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <button 
                            onClick={handleCreate} 
                            disabled={!newGroupName.trim() || newGroupMembers.size < 2}
                            className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
                        >
                            Create Group
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// Main App Container
const AppContent: React.FC = () => {
    const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [groups, setGroups] = useState<Group[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                setIsLoading(true);
                const [fetchedUsers, fetchedGroups, fetchedExpenses] = await Promise.all([
                    api.getUsers(),
                    api.getGroups(),
                    api.getExpenses()
                ]);
                setUsers(fetchedUsers);
                setGroups(fetchedGroups);
                setExpenses(fetchedExpenses);
            } catch (err) {
                console.error("Failed to load data:", err);
                setError("Failed to connect. Please retry.");
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, []);

    const currentUser = users.length > 0 ? users[0] : { id: 'u1', name: 'Alice' } as User;
    const activeGroup = groups.find(g => g.id === activeGroupId);

    const handleCreateGroup = async (name: string, memberIds: string[]) => {
        try {
            const newGroup = await api.createGroup(name, memberIds);
            setGroups(prev => [...prev, newGroup]);
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddMember = async (userId: string) => {
        if (!activeGroupId) return;
        try {
            const updatedGroup = await api.addMemberToGroup(activeGroupId, userId);
            setGroups(prev => prev.map(g => g.id === updatedGroup.id ? updatedGroup : g));
        } catch (err) {
            console.error("Failed to add member", err);
        }
    };

    const handleAddNewMember = async (name: string) => {
        if (!activeGroupId) return;
        try {
            const newUser = await api.createUser(name);
            setUsers(prev => [...prev, newUser]);
            await handleAddMember(newUser.id);
        } catch (err) {
            console.error("Failed to create and add member", err);
        }
    };

    const handleAddExpense = async (
        description: string,
        amount: number,
        payerId: string,
        splitType: SplitType,
        splits: Split[]
    ) => {
        if (!activeGroupId) return;
        try {
            const newExpense = await api.createExpense({
                groupId: activeGroupId,
                description,
                amount,
                payerId,
                splitType,
                splits
            });
            setExpenses(prev => [newExpense, ...prev]);
        } catch (err) {
            console.error(err);
        }
    };

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <div className="text-center">
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Oops!</h2>
                    <p className="text-slate-500 mb-4">{error}</p>
                    <button onClick={() => window.location.reload()} className="text-indigo-600 font-bold hover:underline">Retry</button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 selection:bg-indigo-100">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {activeGroup ? (
                    <GroupView 
                        group={activeGroup} 
                        users={users} 
                        expenses={expenses}
                        onBack={() => setActiveGroupId(null)}
                        onAddExpenseClick={() => setIsExpenseModalOpen(true)}
                        onAddMember={handleAddMember}
                        onAddNewMember={handleAddNewMember}
                    />
                ) : (
                    <Dashboard 
                        groups={groups} 
                        users={users} 
                        expenses={expenses}
                        onGroupSelect={setActiveGroupId} 
                        currentUser={currentUser}
                        onCreateGroup={handleCreateGroup}
                        isLoading={isLoading}
                    />
                )}
            </div>

            {activeGroup && (
                <ExpenseModal 
                    isOpen={isExpenseModalOpen}
                    onClose={() => setIsExpenseModalOpen(false)}
                    group={activeGroup}
                    users={users}
                    onAddExpense={handleAddExpense}
                />
            )}
        </div>
    );
};

function App() {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
}

export default App;