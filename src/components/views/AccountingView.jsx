import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Receipt,
  PlusCircle,
  ArrowLeftRight,
  Search,
  Filter,
  Download,
  Printer,
  Calendar,
  Building,
  Briefcase,
  X,
  FileCheck2,
  Paperclip,
  Edit2,
  Trash2,
  Tag,
  Plus,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  UserCheck
} from 'lucide-react';
import { formatBDT, formatDate } from '../../utils/formatters';
import { DateInput } from '../common/DateInput';
import { ManagerAdvanceSection } from './ManagerAdvanceSection';

export const AccountingView = () => {
  const {
    language,
    data,
    incomeCategories,
    expenseCategories,
    addCategory,
    deleteCategory,
    addAccount,
    updateAccount,
    deleteAccount,
    topUpAccountCash,
    pullFromGoogleSheet,
    syncToGoogleSheet,
    GSHEET_CONFIG,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    transferFunds,
    setActiveTab,
    setSelectedVoucherForPrint,
    deepLinkFilter,
    setDeepLinkFilter
  } = useApp();

  const [activeFilter, setActiveFilter] = useState('all'); // all | income | expense | transfer
  const [accountingMode, setAccountingMode] = useState('ledger'); // 'ledger' | 'advances'
  const [showAdvanceAddModal, setShowAdvanceAddModal] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('all');
  const [selectedProjectId, setSelectedProjectId] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (deepLinkFilter && deepLinkFilter.tab === 'accounting') {
      setAccountingMode('ledger');
      if (deepLinkFilter.accountId !== undefined) {
        setSelectedAccountId(deepLinkFilter.accountId);
      }
      if (deepLinkFilter.txnType !== undefined) {
        setActiveFilter(deepLinkFilter.txnType);
      }
      setDeepLinkFilter(null);
    }
  }, [deepLinkFilter, setDeepLinkFilter]);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingTxn, setEditingTxn] = useState(null);

  // Dynamic Category Modal State
  const [showCatModal, setShowCatModal] = useState(false);
  const [catModalType, setCatModalType] = useState('income'); // 'income' | 'expense'
  const [newCatInput, setNewCatInput] = useState('');
  const [isPulling, setIsPulling] = useState(false);
  const [pullMsg, setPullMsg] = useState(null);

  // Dynamic Payment Method / Account Modal State
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [topUpTarget, setTopUpTarget] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpNote, setTopUpNote] = useState('');
  const [accountFormData, setAccountFormData] = useState({
    name: '',
    type: 'bank',
    accountNumber: '',
    balance: '',
    branch: ''
  });

  const handleEditAccountSubmit = (e) => {
    e.preventDefault();
    if (!editingAccount || !editingAccount.name.trim()) return;
    updateAccount(editingAccount.id, editingAccount);
    setEditingAccount(null);
  };

  const handleTopUpSubmit = (e) => {
    e.preventDefault();
    if (!topUpTarget || !topUpAmount || Number(topUpAmount) <= 0) return;
    topUpAccountCash(topUpTarget.id, topUpAmount, topUpNote);
    setTopUpTarget(null);
    setTopUpAmount('');
    setTopUpNote('');
  };

  const handleAddAccountSubmit = (e) => {
    e.preventDefault();
    if (!accountFormData.name.trim()) {
      alert(language === 'bn' ? 'অ্যাকাউন্টের নাম লিখুন!' : 'Please enter account name!');
      return;
    }
    const newAcc = addAccount(accountFormData);
    if (newAcc) {
      if (editingTxn) {
        setEditingTxn(prev => ({ ...prev, accountId: newAcc.id }));
      } else {
        setFormData(prev => ({ ...prev, accountId: newAcc.id }));
      }
      setShowAccountModal(false);
      setAccountFormData({ name: '', type: 'bank', accountNumber: '', balance: '', branch: '' });
    }
  };

  // New Transaction Form State
  const [formData, setFormData] = useState({
    type: 'income',
    date: new Date().toISOString().slice(0, 10),
    party: '',
    category: 'Client Milestone Bill',
    amount: '',
    accountId: data.accounts[0]?.id || 'acc-cash',
    projectId: '',
    description: '',
    note: ''
  });

  // Transfer Form State
  const [transferData, setTransferData] = useState({
    fromAccountId: data.accounts[0]?.id || 'acc-cash',
    toAccountId: data.accounts[1]?.id || 'acc-city',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    description: ''
  });

  // Filter transactions
  const filteredTxns = data.transactions.filter(txn => {
    if (activeFilter !== 'all' && txn.type !== activeFilter) return false;
    if (selectedAccountId !== 'all' && txn.accountId !== selectedAccountId && txn.toAccountId !== selectedAccountId) return false;
    if (selectedProjectId !== 'all' && txn.projectId !== selectedProjectId) return false;
    if (selectedCategory !== 'all' && txn.category !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchVoucher = txn.voucherNo?.toLowerCase().includes(q);
      const matchParty = txn.party?.toLowerCase().includes(q);
      const matchDesc = txn.description?.toLowerCase().includes(q);
      const matchCat = txn.category?.toLowerCase().includes(q);
      if (!matchVoucher && !matchParty && !matchDesc && !matchCat) return false;
    }
    return true;
  });

  const handleSaveTransaction = (e) => {
    e.preventDefault();
    if (!formData.amount || Number(formData.amount) <= 0) {
      alert(language === 'bn' ? 'সঠিক টাকার পরিমাণ লিখুন!' : 'Please enter a valid amount!');
      return;
    }
    if (!formData.party.trim()) {
      alert(language === 'bn' ? 'পক্ষ / গ্রাহক / ভেন্ডারের নাম দিন!' : 'Please enter party name!');
      return;
    }

    const created = addTransaction(formData);
    setShowAddModal(false);
    // Reset form
    setFormData({
      type: 'income',
      date: new Date().toISOString().slice(0, 10),
      party: '',
      category: 'Client Milestone Bill',
      amount: '',
      accountId: data.accounts[0]?.id || 'acc-cash',
      projectId: '',
      description: '',
      note: ''
    });

    if (window.confirm(language === 'bn'
      ? `লেনদেন সফলভাবে সংরক্ষণ করা হয়েছে (${created.voucherNo})। আপনি কি ভাউচার প্রিন্ট করতে চান?`
      : `Transaction saved (${created.voucherNo}). Do you want to print the voucher now?`)) {
      setSelectedVoucherForPrint(created);
      setActiveTab('vouchers');
    }
  };

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    if (transferData.fromAccountId === transferData.toAccountId) {
      alert(language === 'bn' ? 'উৎস ও গন্তব্য অ্যাকাউন্ট ভিন্ন হতে হবে!' : 'From and To accounts must be different!');
      return;
    }
    const success = transferFunds(transferData);
    if (success) {
      setShowTransferModal(false);
      setTransferData({
        fromAccountId: data.accounts[0]?.id || 'acc-cash',
        toAccountId: data.accounts[1]?.id || 'acc-city',
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        description: ''
      });
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-400" />
            <span>{language === 'bn' ? 'জমা-খরচ ও ব্যাংক হিসাব' : 'Cash & Bank Accounting'}</span>
          </h2>
          <p className="text-xs text-slate-400">
            {language === 'bn'
              ? 'প্রতিটি লেনদেনের ক্যাশ, ব্যাংক ও ভাউচার ট্র্যাকিং'
              : 'Record all daily income, payments, and inter-account transfers'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Manage Categories Button */}
          <button
            onClick={() => {
              setCatModalType('expense');
              setShowCatModal(true);
            }}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs font-semibold px-3 py-2 rounded-xl shadow transition"
            title="জমা ও খরচের ক্যাটাগরি তালিকা বৃদ্ধি ও এডিট করুন"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'ক্যাটাগরি তালিকা' : 'Categories'}</span>
          </button>

          {/* Pull from Google Sheet */}
          <button
            onClick={async () => {
              setIsPulling(true);
              const res = await pullFromGoogleSheet();
              setIsPulling(false);
              if (res?.success) {
                setPullMsg({
                  type: 'success',
                  text: language === 'bn' ? 'সফলভাবে গুগল শীট থেকে সমস্ত আপডেট ডেটা সফটওয়্যারে লোড হয়েছে!' : 'Successfully updated data from Google Sheet!'
                });
              } else {
                setPullMsg({
                  type: 'warning',
                  text: language === 'bn'
                    ? 'গুগল শীট থেকে সরাসরি ডেটা আনতে প্রথমে "গুগল ড্রাইভ ও শীট সিংক" মেনু থেকে Apps Script Web App URL লিংকটি সেট করতে হবে।'
                    : (res?.error || 'Please configure Google Apps Script Web App URL first.')
                });
              }
              setTimeout(() => setPullMsg(null), 8000);
            }}
            disabled={isPulling}
            className="flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold px-3 py-2 rounded-xl shadow transition disabled:opacity-50 cursor-pointer"
            title="গুগল শীটের যেকোনো পরিবর্তন সরাসরি সফটওয়্যারে আপডেট করুন"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPulling ? 'animate-spin' : ''}`} />
            <span>{language === 'bn' ? 'শীট থেকে আপডেট' : 'Pull Sheet'}</span>
          </button>

          <button
            onClick={() => {
              setFormData(prev => ({ ...prev, type: 'income', category: incomeCategories[0] || 'Client Milestone Bill' }));
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 rounded-xl shadow transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{language === 'bn' ? '+ ক্রেডিট ভাউচার (জমা)' : '+ Credit Voucher (Income)'}</span>
          </button>

          <button
            onClick={() => {
              setFormData(prev => ({ ...prev, type: 'expense', category: expenseCategories[0] || 'Material Purchase' }));
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-3 py-2 rounded-xl shadow transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{language === 'bn' ? '+ ডেবিট ভাউচার (খরচ)' : '+ Debit Voucher (Payment)'}</span>
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-2 rounded-xl shadow transition cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{language === 'bn' ? 'জার্নাল (ট্রান্সফার)' : 'Journal Transfer'}</span>
          </button>

          <button
            onClick={() => {
              setAccountingMode('advances');
              setShowAdvanceAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3 py-2 rounded-xl shadow transition cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>{language === 'bn' ? '+ ম্যানেজার অগ্রিম' : '+ Manager Advance'}</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Main Ledger vs Manager Advances & Archive */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-800/70 p-1.5 rounded-2xl border border-slate-700/70 w-fit">
        <button
          onClick={() => setAccountingMode('ledger')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${accountingMode === 'ledger'
            ? 'bg-amber-500 text-slate-950 shadow'
            : 'text-slate-400 hover:text-white'
            }`}
        >
          <Receipt className="w-4 h-4" />
          <span>{language === 'bn' ? 'মূল হিসাব ও ভাউচার' : 'Main Ledger & Vouchers'}</span>
        </button>
        <button
          onClick={() => setAccountingMode('advances')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${accountingMode === 'advances'
            ? 'bg-amber-500 text-slate-950 shadow'
            : 'text-slate-400 hover:text-white'
            }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>{language === 'bn' ? 'ম্যানেজার অগ্রিম ও সমন্বয় (আর্কাইভ)' : 'Manager Advances & Archive'}</span>
          {(data.managerAdvances || []).filter(a => a.status === 'active').length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-600 text-white font-bold">
              {(data.managerAdvances || []).filter(a => a.status === 'active').length}
            </span>
          )}
        </button>
      </div>

      {pullMsg && (
        <div className={`p-3.5 rounded-xl text-xs flex items-center justify-between gap-3 animate-fade-in shadow-md border ${pullMsg.type === 'success'
          ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
          : 'bg-amber-950/85 border-amber-500/60 text-amber-200'
          }`}>
          <div className="flex items-center gap-2.5">
            {pullMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{pullMsg.text}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pullMsg.type !== 'success' && (
              <button
                onClick={() => setActiveTab('backup')}
                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] transition cursor-pointer"
              >
                {language === 'bn' ? 'সিংক পেজে যান' : 'Go to Sync Settings'}
              </button>
            )}
            <button
              onClick={() => setPullMsg(null)}
              className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {accountingMode === 'advances' ? (
        <ManagerAdvanceSection
          externalShowAdd={showAdvanceAddModal}
          setExternalShowAdd={setShowAdvanceAddModal}
        />
      ) : (
        <>
          {/* Account Balances Section Header + Add New Account */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">
              {language === 'bn' ? 'সক্রিয় ব্যাংক ও ক্যাশ অ্যাকাউন্ট সমূহ (ক্লিক করে ফিল্টার / এডিট / ক্যাশ যোগ করুন)' : 'Active Bank & Cash Accounts'}
            </span>
            <button
              type="button"
              onClick={() => {
                setAccountFormData({ name: '', type: 'bank', accountNumber: '', balance: '', branch: '' });
                setShowAccountModal(true);
              }}
              className="flex items-center gap-1 text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-lg transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন ব্যাংক / ক্যাশ যোগ' : 'Add Bank / Cash'}</span>
            </button>
          </div>

          {/* Account Balances Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {data.accounts.map(acc => (
              <div
                key={acc.id}
                onClick={() => setSelectedAccountId(selectedAccountId === acc.id ? 'all' : acc.id)}
                className={`cursor-pointer border rounded-xl p-3 transition-all flex flex-col justify-between gap-2 ${selectedAccountId === acc.id
                  ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/30'
                  : 'bg-slate-800/80 border-slate-700/60 hover:border-slate-600'
                  }`}
              >
                <div>
                  <div className="text-[11px] text-slate-300 font-semibold truncate">{acc.name}</div>
                  <div className="text-sm font-bold text-white mt-0.5 font-mono">{formatBDT(acc.balance)}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">{acc.accountNumber}</div>
                </div>

                <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-700/50" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setTopUpTarget(acc);
                      setTopUpAmount('');
                      setTopUpNote('');
                    }}
                    className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 transition cursor-pointer"
                    title={language === 'bn' ? 'এই অ্যাকাউন্টে ক্যাশ / টাকা যোগ করুন' : 'Add Cash / Top-up Balance'}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>{language === 'bn' ? 'ক্যাশ' : 'Cash'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingAccount({ ...acc })}
                      className="p-1 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                      title={language === 'bn' ? 'অ্যাকাউন্ট এডিট করুন' : 'Edit Account'}
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (data.accounts.length <= 1) {
                          alert(language === 'bn' ? 'সর্বনিম্ন একটি অ্যাকাউন্ট থাকতে হবে!' : 'At least one account must remain!');
                          return;
                        }
                        if (window.confirm(language === 'bn' ? `আপনি কি নিশ্চিত "${acc.name}" অ্যাকাউন্টটি ডিলিট করতে চান?` : `Delete account "${acc.name}"?`)) {
                          if (selectedAccountId === acc.id) setSelectedAccountId('all');
                          deleteAccount(acc.id);
                        }
                      }}
                      className="p-1 rounded bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 transition cursor-pointer"
                      title={language === 'bn' ? 'অ্যাকাউন্ট ডিলিট করুন' : 'Delete Account'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Filters & Search Toolbar */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Type Tabs */}
            <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-800 self-start">
              {[
                { id: 'all', label: language === 'bn' ? 'সকল ভাউচার' : 'All Vouchers' },
                { id: 'income', label: language === 'bn' ? 'ক্রেডিট ভাউচার (জমা)' : 'Credit (Income)' },
                { id: 'expense', label: language === 'bn' ? 'ডেবিট ভাউচার (খরচ)' : 'Debit (Expense)' },
                { id: 'transfer', label: language === 'bn' ? 'জার্নাল (স্থানান্তর)' : 'Journal (Transfer)' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${activeFilter === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Dropdown Filters & Search Box */}
            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              {/* Project Filter */}
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
              >
                <option value="all">{language === 'bn' ? 'সকল প্রজেক্ট' : 'All Projects'}</option>
                {data.projects.map(p => (
                  <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                ))}
              </select>

              {/* Category / Head Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400 max-w-[170px] truncate"
              >
                <option value="all">{language === 'bn' ? 'সকল খরচের হেড / ক্যাটাগরি' : 'All Categories'}</option>
                {Array.from(new Set([...incomeCategories, ...expenseCategories, ...data.transactions.map(t => t.category).filter(Boolean)])).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              {/* Search Box */}
              <div className="relative min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={language === 'bn' ? 'ভাউচার, বিবরণ বা পক্ষ খুঁজুন...' : 'Search voucher, party...'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Clear / Reset Filter Button */}
              {(activeFilter !== 'all' || selectedAccountId !== 'all' || selectedProjectId !== 'all' || selectedCategory !== 'all' || searchQuery) && (
                <button
                  onClick={() => {
                    setActiveFilter('all');
                    setSelectedAccountId('all');
                    setSelectedProjectId('all');
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 text-xs font-semibold transition"
                  title="সকল ফিল্টার রিসেট করুন"
                >
                  {language === 'bn' ? 'ফিল্টার মুছুন' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-700/80 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3">Voucher No</th>
                    <th className="py-3 px-3">{language === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3 px-3">{language === 'bn' ? 'পক্ষ / বিবরণ' : 'Party & Description'}</th>
                    <th className="py-3 px-3">{language === 'bn' ? 'ক্যাটাগরি' : 'Category'}</th>
                    <th className="py-3 px-3">{language === 'bn' ? 'অ্যাকাউন্ট' : 'Account'}</th>
                    <th className="py-3 px-3">{language === 'bn' ? 'প্রজেক্ট' : 'Project'}</th>
                    <th className="py-3 px-3 text-right">{language === 'bn' ? 'পরিমাণ (৳)' : 'Amount'}</th>
                    <th className="py-3 px-3 text-center">{language === 'bn' ? 'অ্যাকশন ও প্রিন্ট' : 'Actions & Print'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredTxns.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                        {language === 'bn' ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No transactions found'}
                      </td>
                    </tr>
                  ) : (
                    filteredTxns.map((txn) => {
                      const isIncome = txn.type === 'income';
                      const isTransfer = txn.type === 'transfer';
                      const account = data.accounts.find(a => a.id === txn.accountId);
                      const toAccount = txn.toAccountId ? data.accounts.find(a => a.id === txn.toAccountId) : null;
                      const project = data.projects.find(p => p.id === txn.projectId);

                      return (
                        <tr key={txn.id} className="hover:bg-slate-800/50 transition">
                          <td className="py-3 px-3 font-mono font-bold text-amber-400">
                            {txn.voucherNo}
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            {formatDate(txn.date)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-200">{txn.party}</div>
                            <div className="text-[11px] text-slate-400 max-w-xs truncate">{txn.description}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/60 text-slate-300 text-[11px]">
                              {txn.category}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            {isTransfer ? (
                              <div className="text-[11px]">
                                <span className="text-rose-400">{account?.name || txn.accountId}</span>
                                <span className="text-slate-500 mx-1">➔</span>
                                <span className="text-emerald-400">{toAccount?.name || txn.toAccountId}</span>
                              </div>
                            ) : (
                              <span>{account?.name || '-'}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            {project ? (
                              <span className="text-amber-300 font-mono text-[11px]">
                                {project.id}
                              </span>
                            ) : (
                              <span className="text-slate-500">-</span>
                            )}
                          </td>
                          <td className={`py-3 px-3 text-right font-bold text-xs ${isIncome ? 'text-emerald-400' : isTransfer ? 'text-blue-400' : 'text-rose-400'
                            }`}>
                            {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}{formatBDT(txn.amount)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setEditingTxn({ ...txn })}
                                className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition shadow-xs"
                                title={language === 'bn' ? 'লেনদেন এডিট করুন' : 'Edit Transaction'}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedVoucherForPrint(txn);
                                  setActiveTab('vouchers');
                                }}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition shadow-xs"
                                title={language === 'bn' ? 'ভাউচার প্রিন্ট করুন (A5)' : 'View / Print A5 Voucher'}
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(language === 'bn' ? `আপনি কি নিশ্চিত ${txn.voucherNo} ভাউচারটি মুছে ফেলতে চান?` : `Delete voucher ${txn.voucherNo}?`)) {
                                    deleteTransaction(txn.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 transition shadow-xs"
                                title={language === 'bn' ? 'মুছে ফেলুন (Delete)' : 'Delete'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal: New Income/Expense Transaction */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <PlusCircle className={`w-4 h-4 ${formData.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`} />
                <span>
                  {formData.type === 'income'
                    ? (language === 'bn' ? 'নতুন ক্রেডিট ভাউচার এন্ট্রি (জমা / প্রাপ্তি)' : 'New Credit Voucher (Income / Receipt)')
                    : (language === 'bn' ? 'নতুন ডেবিট ভাউচার এন্ট্রি (ব্যয় / পরিশোধ)' : 'New Debit Voucher (Expense / Payment)')}
                </span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="p-5 space-y-4 text-xs">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, type: 'income', category: 'Client Milestone Bill' }))}
                  className={`py-2 rounded-lg font-bold transition ${formData.type === 'income'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  {language === 'bn' ? 'ক্রেডিট ভাউচার (জমা / প্রাপ্তি)' : 'Credit Voucher (Income)'}
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, type: 'expense', category: 'Material Purchase' }))}
                  className={`py-2 rounded-lg font-bold transition ${formData.type === 'expense'
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  {language === 'bn' ? 'ডেবিট ভাউচার (ব্যয় / পরিশোধ)' : 'Debit Voucher (Expense)'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'তারিখ' : 'Date'} *</label>
                  <DateInput
                    required
                    value={formData.date}
                    onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'টাকার পরিমাণ (৳)' : 'Amount (BDT)'} *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 50000"
                    value={formData.amount}
                    onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {formData.type === 'income'
                    ? (language === 'bn' ? 'কার কাছ থেকে গ্রহণ (Received From)' : 'Received From (Client/Party)')
                    : (language === 'bn' ? 'কাকে প্রদান (Paid To / Payee)' : 'Paid To (Vendor/Payee)')} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={formData.type === 'income' ? 'e.g. PHP Automobiles Ltd' : 'e.g. BSRM Steels Ltd'}
                  value={formData.party}
                  onChange={(e) => setFormData(p => ({ ...p, party: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-medium">{language === 'bn' ? 'ক্যাটাগরি' : 'Category'} *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setCatModalType(formData.type);
                        setShowCatModal(true);
                      }}
                      className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 hover:underline"
                      title={language === 'bn' ? 'ক্যাটাগরি তালিকা বৃদ্ধি বা এডিট করুন' : 'Add/Manage Categories'}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? '+ নতুন ক্যাটাগরি' : '+ Add'}</span>
                    </button>
                  </div>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      if (e.target.value === '__NEW__') {
                        setCatModalType(formData.type);
                        setShowCatModal(true);
                      } else {
                        setFormData(p => ({ ...p, category: e.target.value }));
                      }
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    {(formData.type === 'income' ? incomeCategories : expenseCategories).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    {!((formData.type === 'income' ? incomeCategories : expenseCategories).includes(formData.category)) && (
                      <option value={formData.category}>{formData.category}</option>
                    )}
                    <option value="__NEW__" className="text-amber-400 font-bold">
                      ➕ {language === 'bn' ? 'নতুন ক্যাটাগরি যুক্ত করুন...' : 'Add New Category...'}
                    </option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-medium">{language === 'bn' ? 'অ্যাকাউন্ট / পেমেন্ট মেথড' : 'Payment Method'} *</label>
                    <button
                      type="button"
                      onClick={() => setShowAccountModal(true)}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                      title={language === 'bn' ? 'নতুন ব্যাংক/ক্যাশ পেমেন্ট মেথড যোগ করুন' : 'Add New Payment Method'}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? '+ নতুন মেথড' : '+ Add'}</span>
                    </button>
                  </div>
                  <select
                    value={formData.accountId}
                    onChange={(e) => {
                      if (e.target.value === '__NEW_ACC__') {
                        setShowAccountModal(true);
                      } else {
                        setFormData(p => ({ ...p, accountId: e.target.value }));
                      }
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    {data.accounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({formatBDT(a.balance)})</option>
                    ))}
                    <option value="__NEW_ACC__" className="text-emerald-400 font-bold">
                      ➕ {language === 'bn' ? 'নতুন পেমেন্ট মেথড যুক্ত করুন...' : 'Add New Payment Method...'}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'প্রজেক্ট' : 'Project'}</label>
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData(p => ({ ...p, projectId: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="">{language === 'bn' ? 'কোনো প্রজেক্ট নেই (সাধারণ অফিস ব্যয়/আয়)' : 'No Project (General Office)'}</option>
                  {data.projects.map(p => (
                    <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'বিবরণ / উদ্দেশ্য' : 'Description'} *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2nd running bill for column erection"
                  value={formData.description}
                  onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'নোট / চেক নং / চালান বিবরণ' : 'Notes / Cheque #'}</label>
                <input
                  type="text"
                  placeholder="e.g. Cheque #983204 City Bank"
                  value={formData.note}
                  onChange={(e) => setFormData(p => ({ ...p, note: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl font-bold text-white shadow-lg ${formData.type === 'income' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                >
                  {language === 'bn' ? 'সংরক্ষণ ও ভাউচার তৈরি করুন' : 'Save & Generate Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Inter-Account Transfer */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-blue-400" />
                <span>{language === 'bn' ? 'এক অ্যাকাউন্ট থেকে অন্য অ্যাকাউন্টে ট্রান্সফার' : 'Inter-Account Fund Transfer'}</span>
              </h3>
              <button
                onClick={() => setShowTransferModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'উৎস অ্যাকাউন্ট (From Account)' : 'From Account'} *</label>
                <select
                  value={transferData.fromAccountId}
                  onChange={(e) => setTransferData(p => ({ ...p, fromAccountId: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  {data.accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name} (Balance: {formatBDT(a.balance)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'গন্তব্য অ্যাকাউন্ট (To Account)' : 'To Account'} *</label>
                <select
                  value={transferData.toAccountId}
                  onChange={(e) => setTransferData(p => ({ ...p, toAccountId: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  {data.accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name} (Balance: {formatBDT(a.balance)})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'ট্রান্সফার পরিমাণ (৳)' : 'Amount (BDT)'} *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 50000"
                    value={transferData.amount}
                    onChange={(e) => setTransferData(p => ({ ...p, amount: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'তারিখ' : 'Date'} *</label>
                  <DateInput
                    required
                    value={transferData.date}
                    onChange={(e) => setTransferData(p => ({ ...p, date: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'বিবরণ / কারণ' : 'Description'}</label>
                <input
                  type="text"
                  placeholder="e.g. Cash withdrawal from bank for site expenses"
                  value={transferData.description}
                  onChange={(e) => setTransferData(p => ({ ...p, description: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-lg"
                >
                  {language === 'bn' ? 'ট্রান্সফার সম্পন্ন করুন' : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Edit Transaction */}
      {editingTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>{language === 'bn' ? `লেনদেন এডিট ও আপডেট (${editingTxn.voucherNo})` : `Edit Transaction (${editingTxn.voucherNo})`}</span>
              </h3>
              <button
                onClick={() => setEditingTxn(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateTransaction(editingTxn.id, editingTxn);
                setEditingTxn(null);
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'তারিখ' : 'Date'} *</label>
                  <DateInput
                    required
                    value={editingTxn.date}
                    onChange={(e) => setEditingTxn(p => ({ ...p, date: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'টাকার পরিমাণ (৳)' : 'Amount'} *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editingTxn.amount}
                    onChange={(e) => setEditingTxn(p => ({ ...p, amount: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'পক্ষ / গ্রাহক / ভেন্ডার' : 'Party / Client'} *</label>
                <input
                  type="text"
                  required
                  value={editingTxn.party}
                  onChange={(e) => setEditingTxn(p => ({ ...p, party: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-medium">{language === 'bn' ? 'ক্যাটাগরি' : 'Category'} *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setCatModalType(editingTxn.type);
                        setShowCatModal(true);
                      }}
                      className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 hover:underline"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? '+ নতুন' : '+ Add'}</span>
                    </button>
                  </div>
                  <select
                    value={editingTxn.category}
                    onChange={(e) => {
                      if (e.target.value === '__NEW__') {
                        setCatModalType(editingTxn.type);
                        setShowCatModal(true);
                      } else {
                        setEditingTxn(p => ({ ...p, category: e.target.value }));
                      }
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    {(editingTxn.type === 'income' ? incomeCategories : expenseCategories).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    {!((editingTxn.type === 'income' ? incomeCategories : expenseCategories).includes(editingTxn.category)) && (
                      <option value={editingTxn.category}>{editingTxn.category}</option>
                    )}
                    <option value="__NEW__" className="text-amber-400 font-bold">
                      ➕ {language === 'bn' ? 'নতুন ক্যাটাগরি তৈরি করুন...' : 'Add New Category...'}
                    </option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-medium">{language === 'bn' ? 'অ্যাকাউন্ট / পেমেন্ট মেথড' : 'Account'} *</label>
                    <button
                      type="button"
                      onClick={() => setShowAccountModal(true)}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                      title={language === 'bn' ? 'নতুন ব্যাংক/ক্যাশ পেমেন্ট মেথড যোগ করুন' : 'Add New Payment Method'}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? '+ নতুন' : '+ Add'}</span>
                    </button>
                  </div>
                  <select
                    value={editingTxn.accountId}
                    onChange={(e) => {
                      if (e.target.value === '__NEW_ACC__') {
                        setShowAccountModal(true);
                      } else {
                        setEditingTxn(p => ({ ...p, accountId: e.target.value }));
                      }
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    {data.accounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({formatBDT(a.balance)})</option>
                    ))}
                    <option value="__NEW_ACC__" className="text-emerald-400 font-bold">
                      ➕ {language === 'bn' ? 'নতুন পেমেন্ট মেথড যুক্ত করুন...' : 'Add New Payment Method...'}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'প্রজেক্ট' : 'Project'}</label>
                <select
                  value={editingTxn.projectId || ''}
                  onChange={(e) => setEditingTxn(p => ({ ...p, projectId: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="">{language === 'bn' ? 'কোনো প্রজেক্ট নেই (সাধারণ অফিস)' : 'No Project (General Office)'}</option>
                  {data.projects.map(p => (
                    <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'বিবরণ' : 'Description'} *</label>
                <input
                  type="text"
                  required
                  value={editingTxn.description}
                  onChange={(e) => setEditingTxn(p => ({ ...p, description: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">{language === 'bn' ? 'নোট / চেক নং' : 'Note / Cheque #'}</label>
                <input
                  type="text"
                  value={editingTxn.note || ''}
                  onChange={(e) => setEditingTxn(p => ({ ...p, note: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(language === 'bn' ? `আপনি কি নিশ্চিত ${editingTxn.voucherNo} মুছে ফেলতে চান?` : `Delete ${editingTxn.voucherNo}?`)) {
                      deleteTransaction(editingTxn.id);
                      setEditingTxn(null);
                    }
                  }}
                  className="px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-500/10 font-medium flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'মুছে ফেলুন' : 'Delete'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTxn(null)}
                    className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                  >
                    {language === 'bn' ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-lg"
                  >
                    {language === 'bn' ? 'আপডেট সেভ করুন' : 'Update Transaction'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CATEGORY MANAGEMENT (ক্যাটাগরি তালিকা বৃদ্ধি ও এডিট) */}
      {/* ============================================================== */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-white text-sm">
                  {language === 'bn' ? 'ক্যাটাগরি তালিকা বৃদ্ধি ও ব্যবস্থাপনা' : 'Manage Categories'}
                </h3>
              </div>
              <button onClick={() => setShowCatModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Type Switcher: Income / Expense */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setCatModalType('income')}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition ${catModalType === 'income'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  {language === 'bn' ? 'জমা (Income) ক্যাটাগরি' : 'Income Categories'}
                </button>
                <button
                  type="button"
                  onClick={() => setCatModalType('expense')}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition ${catModalType === 'expense'
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  {language === 'bn' ? 'খরচ (Expense) ক্যাটাগরি' : 'Expense Categories'}
                </button>
              </div>

              {/* Add New Category Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCatInput.trim()) return;
                  addCategory(catModalType, newCatInput.trim());
                  if (showAddModal) {
                    setFormData(prev => ({ ...prev, category: newCatInput.trim() }));
                  }
                  if (editingTxn) {
                    setEditingTxn(prev => ({ ...prev, category: newCatInput.trim() }));
                  }
                  setNewCatInput('');
                }}
                className="space-y-1.5"
              >
                <label className="block text-slate-400 font-medium">
                  {language === 'bn' ? '+ নতুন ক্যাটাগরি যোগ করুন:' : '+ Add New Category:'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder={language === 'bn' ? 'যেমন: Subcontract Bill, Crane Fuel...' : 'e.g. Subcontract Bill...'}
                    value={newCatInput}
                    onChange={(e) => setNewCatInput(e.target.value)}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl shadow transition shrink-0"
                  >
                    {language === 'bn' ? 'যোগ করুন' : 'Add'}
                  </button>
                </div>
              </form>

              {/* Current Categories List */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-slate-400 font-medium block">
                  {language === 'bn'
                    ? `বর্তমান ${catModalType === 'income' ? 'জমা' : 'খরচ'} ক্যাটাগরি তালিকা (${(catModalType === 'income' ? incomeCategories : expenseCategories).length} টি):`
                    : `Active ${catModalType} Categories:`}
                </span>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {(catModalType === 'income' ? incomeCategories : expenseCategories).map((cat) => (
                    <div
                      key={cat}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 hover:border-slate-600 transition"
                    >
                      <span className="font-semibold text-slate-200">{cat}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(language === 'bn' ? `"${cat}" ক্যাটাগরিটি মুছে ফেলতে চান?` : `Delete category "${cat}"?`)) {
                            deleteCategory(catModalType, cat);
                          }
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1 transition"
                        title={language === 'bn' ? 'ক্যাটাগরি মুছুন' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                >
                  {language === 'bn' ? 'সম্পন্ন (Done)' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Payment Method / Bank Account */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                <span>{language === 'bn' ? 'নতুন পেমেন্ট মেথড / ব্যাংক অ্যাকাউন্ট' : 'Add New Payment Method'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAccountSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'অ্যাকাউন্ট / পেমেন্ট মেথডের নাম *' : 'Method / Bank Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Islami Bank Bangladesh Ltd (IBBL), BRAC Bank, Rocket"
                  value={accountFormData.name}
                  onChange={(e) => setAccountFormData(p => ({ ...p, name: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    {language === 'bn' ? 'অ্যাকাউন্ট ধরন *' : 'Account Type *'}
                  </label>
                  <select
                    value={accountFormData.type}
                    onChange={(e) => setAccountFormData(p => ({ ...p, type: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="bank">{language === 'bn' ? 'ব্যাংক অ্যাকাউন্ট (Bank)' : 'Bank Account'}</option>
                    <option value="mobile_banking">{language === 'bn' ? 'মোবাইল ব্যাংকিং (bKash/Nagad)' : 'Mobile Banking'}</option>
                    <option value="cash">{language === 'bn' ? 'ক্যাশ ইন হ্যান্ড (Cash)' : 'Cash in Hand'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    {language === 'bn' ? 'অ্যাকাউন্ট / রেফারেন্স নম্বর' : 'Account / Ref No.'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CD-20502130100..."
                    value={accountFormData.accountNumber}
                    onChange={(e) => setAccountFormData(p => ({ ...p, accountNumber: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'প্রারম্ভিক ব্যালেন্স (Opening Balance ৳)' : 'Opening Balance (BDT)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={accountFormData.balance}
                  onChange={(e) => setAccountFormData(p => ({ ...p, balance: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAccountModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg transition"
                >
                  {language === 'bn' ? 'অ্যাকাউন্ট যুক্ত করুন' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Existing Bank / Cash Account */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>{language === 'bn' ? 'অ্যাকাউন্ট তথ্য এডিট করুন' : 'Edit Bank / Cash Account'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditAccountSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'অ্যাকাউন্ট / ব্যাংকের নাম *' : 'Account / Bank Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={editingAccount.name}
                  onChange={(e) => setEditingAccount(p => ({ ...p, name: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    {language === 'bn' ? 'অ্যাকাউন্ট ধরন' : 'Account Type'}
                  </label>
                  <select
                    value={editingAccount.type || 'bank'}
                    onChange={(e) => setEditingAccount(p => ({ ...p, type: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="bank">{language === 'bn' ? 'ব্যাংক অ্যাকাউন্ট (Bank)' : 'Bank Account'}</option>
                    <option value="mobile_banking">{language === 'bn' ? 'মোবাইল ব্যাংকিং' : 'Mobile Banking'}</option>
                    <option value="cash">{language === 'bn' ? 'ক্যাশ ইন হ্যান্ড (Cash)' : 'Cash in Hand'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    {language === 'bn' ? 'অ্যাকাউন্ট / রেফারেন্স নম্বর' : 'Account / Ref No.'}
                  </label>
                  <input
                    type="text"
                    value={editingAccount.accountNumber || ''}
                    onChange={(e) => setEditingAccount(p => ({ ...p, accountNumber: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'বর্তমান ব্যালেন্স (Balance ৳)' : 'Current Balance (BDT)'}
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={editingAccount.balance}
                  onChange={(e) => setEditingAccount(p => ({ ...p, balance: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-lg transition"
                >
                  {language === 'bn' ? 'আপডেট সেভ করুন' : 'Update Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Quick Add Cash / Deposit to Account */}
      {topUpTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>{language === 'bn' ? 'ক্যাশ / ব্যালেন্স যোগ করুন' : 'Add Cash / Deposit'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setTopUpTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTopUpSubmit} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-3">
                <div className="text-slate-400">{language === 'bn' ? 'নির্বাচিত অ্যাকাউন্ট:' : 'Selected Account:'}</div>
                <div className="text-sm font-bold text-white mt-0.5">{topUpTarget.name}</div>
                <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                  {language === 'bn' ? 'বর্তমান ব্যালেন্স:' : 'Current Balance:'} {formatBDT(topUpTarget.balance)}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'কত টাকা যোগ করবেন? (৳) *' : 'Amount to Add (BDT) *'}
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  autoFocus
                  placeholder="e.g. 50000"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {language === 'bn' ? 'নোট / বিবরণ (ঐচ্ছিক)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  placeholder={language === 'bn' ? 'যেমন: মালিকের ক্যাপিটাল / নতুন জমা' : 'e.g. Capital deposit'}
                  value={topUpNote}
                  onChange={(e) => setTopUpNote(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setTopUpTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg transition"
                >
                  {language === 'bn' ? '+ টাকা যোগ করুন' : '+ Add Cash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
