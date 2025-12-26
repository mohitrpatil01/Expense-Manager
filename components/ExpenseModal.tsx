import React, { useState, useEffect } from 'react';
import { User, Group, SplitType, Split } from '../types';
import { parseExpenseString, ParsedExpense } from '../services/geminiService';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  users: User[];
  onAddExpense: (
    description: string,
    amount: number,
    payerId: string,
    splitType: SplitType,
    splits: Split[]
  ) => void;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  group,
  users,
  onAddExpense,
}) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [payerId, setPayerId] = useState<string>('');
  const [splitType, setSplitType] = useState<SplitType>(SplitType.EQUAL);
  const [splitValues, setSplitValues] = useState<Record<string, number>>({});
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set());
  const [aiInput, setAiInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [mode, setMode] = useState<'manual' | 'ai'>('manual');

  useEffect(() => {
    if (isOpen) {
      setPayerId(group.memberIds[0] || '');
      setSelectedMembers(new Set(group.memberIds));
      setSplitValues({});
      setAmount('');
      setDescription('');
      setAiInput('');
      setMode('manual');
    }
  }, [isOpen, group]);

  const groupUsers = users.filter(u => group.memberIds.includes(u.id));

  const handleAiParse = async () => {
    if (!aiInput.trim()) return;
    setIsAnalyzing(true);
    try {
      const result: ParsedExpense | null = await parseExpenseString(aiInput, groupUsers);
      if (result) {
        setDescription(result.description);
        setAmount(String(result.amount));
        if (result.payerName) {
            const matchedPayer = groupUsers.find(u => u.name.toLowerCase().includes(String(result.payerName).toLowerCase()));
            if (matchedPayer) setPayerId(matchedPayer.id);
        }
        const hasSpecificAmounts = result.splitDetails.some(s => s.amount !== undefined && s.amount !== null);
        if (hasSpecificAmounts) {
            setSplitType(SplitType.EXACT);
            const newSplitValues: Record<string, number> = {};
            const involvedIds = new Set<string>();
            result.splitDetails.forEach(s => {
                const u = groupUsers.find(gu => gu.name.toLowerCase().includes(String(s.name).toLowerCase()));
                if (u && s.amount) {
                    newSplitValues[u.id] = Number(s.amount);
                    involvedIds.add(u.id);
                }
            });
            setSplitValues(newSplitValues);
            setSelectedMembers(involvedIds);
        } else {
             setSplitType(SplitType.EQUAL);
             const involvedIds = new Set<string>();
             result.splitDetails.forEach(s => {
                const u = groupUsers.find(gu => gu.name.toLowerCase().includes(String(s.name).toLowerCase()));
                if (u) involvedIds.add(u.id);
             });
             if (involvedIds.size > 0) setSelectedMembers(involvedIds);
             else setSelectedMembers(new Set(group.memberIds));
        }
        setMode('manual');
      }
    } catch (e) {
      console.error(e);
      alert("Failed to analyze with AI");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    const numAmount = parseFloat(amount);
    if (!description || isNaN(numAmount) || numAmount <= 0) {
      alert("Please enter valid description and amount.");
      return;
    }

    const finalSplits: Split[] = [];
    const involvedUsers = Array.from(selectedMembers);

    if (splitType === SplitType.EQUAL) {
      const splitAmount = numAmount / involvedUsers.length;
      involvedUsers.forEach(uid => {
        finalSplits.push({ userId: uid, owedAmount: splitAmount });
      });
    } else if (splitType === SplitType.EXACT) {
      let totalSplit = 0;
      involvedUsers.forEach(uid => {
        const val = splitValues[uid] || 0;
        totalSplit += val;
        finalSplits.push({ userId: uid, amount: val, owedAmount: val });
      });
      if (Math.abs(totalSplit - numAmount) > 0.01) {
        alert(`Amounts must sum to ${numAmount}. Current: ${totalSplit}`);
        return;
      }
    } else if (splitType === SplitType.PERCENTAGE) {
      let totalPercent = 0;
      involvedUsers.forEach(uid => {
        const val = splitValues[uid] || 0;
        totalPercent += val;
        finalSplits.push({ userId: uid, percentage: val, owedAmount: (numAmount * val) / 100 });
      });
      if (Math.abs(totalPercent - 100) > 0.1) {
        alert(`Percentages must sum to 100%. Current: ${totalPercent}%`);
        return;
      }
    }

    onAddExpense(description, numAmount, payerId, splitType, finalSplits);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh] overflow-hidden transform transition-all scale-100">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white">
          <h2 className="text-xl font-bold text-slate-800">Add New Expense</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-rose-500 transition-colors p-1 rounded-full hover:bg-rose-50">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-2 mx-6 mt-4 bg-slate-100 rounded-xl flex">
            <button 
                onClick={() => setMode('manual')}
                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${mode === 'manual' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Manual
            </button>
            <button 
                onClick={() => setMode('ai')}
                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${mode === 'ai' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clipRule="evenodd" /></svg>
                Magic AI
            </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto overflow-x-hidden flex-1 custom-scrollbar">
          
          {mode === 'ai' && (
            <div className="space-y-5 h-full flex flex-col">
              <div className="bg-gradient-to-br from-indigo-50 to-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <h3 className="text-sm font-bold text-indigo-900 mb-2">How it works</h3>
                <p className="text-sm text-indigo-700/80 mb-3">Just type naturally, like you're texting a friend. We'll handle the math.</p>
                <div className="text-xs bg-white/60 p-2 rounded-lg text-indigo-600 font-mono border border-indigo-100/50">"Alice paid $45 for Pizza with Bob and Charlie"</div>
              </div>
              
              <div className="flex-1 relative">
                <textarea
                    className="w-full h-full min-h-[150px] bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none resize-none transition-all"
                    placeholder="Describe your expense here..."
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                />
              </div>

              <button
                className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-200 transition-all flex justify-center items-center gap-2"
                onClick={handleAiParse}
                disabled={isAnalyzing || !aiInput.trim()}
              >
                {isAnalyzing ? (
                    <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Parsing...
                    </>
                ) : 'Analyze Expense'}
              </button>
            </div>
          )}

          {mode === 'manual' && (
            <div className="space-y-6">
              {/* Primary Inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Description</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
                    </span>
                    <input
                        type="text"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all font-medium"
                        placeholder="What is it for?"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Amount</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">$</span>
                    <input
                        type="number"
                        className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all font-medium"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Payer Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Paid By</label>
                <div className="relative">
                    <select
                    className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 pr-8 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                    value={payerId}
                    onChange={(e) => setPayerId(e.target.value)}
                    >
                    {groupUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                    </div>
                </div>
              </div>

              <div className="h-px bg-slate-100 my-2"></div>

              {/* Split Section */}
              <div>
                <div className="flex justify-between items-center mb-3">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Split Strategy</label>
                    <div className="flex bg-slate-100 p-0.5 rounded-lg">
                        {[SplitType.EQUAL, SplitType.EXACT, SplitType.PERCENTAGE].map((t) => (
                            <button
                            key={t}
                            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all uppercase ${splitType === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                            onClick={() => setSplitType(t)}
                            >
                            {t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    {groupUsers.map(u => {
                    const isSelected = selectedMembers.has(u.id);
                    return (
                        <div key={u.id} className={`group flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-200 ${isSelected ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:bg-slate-50'}`}>
                            <div className="relative flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                        const newSet = new Set(selectedMembers);
                                        if (e.target.checked) newSet.add(u.id);
                                        else newSet.delete(u.id);
                                        setSelectedMembers(newSet);
                                    }}
                                    className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-slate-300 transition-all checked:border-indigo-600 checked:bg-indigo-600"
                                />
                                <svg className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                            </div>
                            
                            <img src={u.avatarUrl} alt={u.name} className={`w-8 h-8 rounded-full transition-opacity ${isSelected ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`} />
                            <span className={`flex-1 text-sm font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-500'}`}>{u.name}</span>
                            
                            {isSelected && splitType !== SplitType.EQUAL && (
                            <div className="relative w-24 animate-fade-in">
                                <input 
                                type="number" 
                                className="w-full bg-white border border-indigo-200 rounded-lg px-2 py-1.5 text-right text-sm font-bold text-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                placeholder="0"
                                value={splitValues[u.id] || ''}
                                onChange={(e) => setSplitValues({ ...splitValues, [u.id]: parseFloat(e.target.value) })}
                                />
                                <span className="absolute right-8 top-1.5 text-xs text-indigo-300 pointer-events-none">
                                {splitType === SplitType.PERCENTAGE ? '%' : '$'}
                                </span>
                            </div>
                            )}
                        </div>
                    );
                    })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button onClick={onClose} className="px-5 py-2.5 text-slate-500 font-bold hover:bg-slate-200 rounded-xl transition-colors">Cancel</button>
            {mode === 'manual' && (
                <button 
                onClick={handleSave} 
                className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-95"
                >
                Save Expense
                </button>
            )}
        </div>

      </div>
    </div>
  );
};