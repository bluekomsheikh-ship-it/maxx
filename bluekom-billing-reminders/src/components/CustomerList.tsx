/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Plus, Filter, MessageSquare, Check, X, ShieldAlert, CreditCard, Edit2, Trash2, CheckCircle, Smartphone, Clock, Download, FileSpreadsheet, Undo2, Calendar } from 'lucide-react';
import XLSX from 'xlsx-js-style';
import { Customer } from '../types';
import { formatSomalilandPhone, buildMessage, isPromisePending, isPromiseDueTodayOrPassed } from '../utils';
import { translations, Language } from '../translations';

interface CustomerListProps {
  customers: Customer[];
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onAddCustomer: (customer: Omit<Customer, 'id' | 'status' | 'reminderCountThisMonth'>) => void;
  onTriggerReminder: (customer: Customer, channel: 'whatsapp' | 'sms') => void;
  template: string;
  lang: Language;
  simulatedDay: number;
  simulatedMonth: number;
}

export default function CustomerList({
  customers,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddCustomer,
  onTriggerReminder,
  template,
  lang,
  simulatedDay,
  simulatedMonth,
}: CustomerListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Add manual customer form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDueDay, setNewDueDay] = useState('1');
  const [newAmount, setNewAmount] = useState('');

  // Editing customer state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customerDeletingId, setCustomerDeletingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDueDay, setEditDueDay] = useState('1');
  const [editAmount, setEditAmount] = useState('');
  const [editIsPaid, setEditIsPaid] = useState(false);

  // Promise schedule states
  const [pickingPromiseId, setPickingPromiseId] = useState<string | null>(null);
  const [promiseDateInput, setPromiseDateInput] = useState('');

  const t = translations[lang];

  // Filtering lists
  const filteredCustomers = customers.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.rawPhone.includes(search);
      
    if (statusFilter === 'all') return matchesSearch;
    return matchesSearch && c.status === statusFilter;
  });

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPhone) {
      alert(lang === 'so' ? 'Magaca iyo telefoonka waa qasab.' : 'Name and phone are required.');
      return;
    }

    const resolvedDue = parseInt(newDueDay, 10);
    const validatedDue = isNaN(resolvedDue) || resolvedDue < 1 || resolvedDue > 31 ? 1 : resolvedDue;

    onAddCustomer({
      name: newName,
      rawPhone: newPhone,
      phone: formatSomalilandPhone(newPhone).formatted,
      dueDateRaw: String(validatedDue),
      dueDay: validatedDue,
      amount: newAmount ? parseFloat(newAmount) : undefined,
    });

    // Reset
    setNewName('');
    setNewPhone('');
    setNewDueDay('1');
    setNewAmount('');
    setShowAddForm(false);
  };

  const startEditing = (c: Customer) => {
    setEditingId(c.id);
    setEditName(c.name);
    setEditPhone(c.rawPhone || c.phone);
    setEditDueDay(String(c.dueDay));
    setEditAmount(c.amount ? String(c.amount) : '');
    setEditIsPaid(c.status === 'paid');
  };

  const saveEdit = (id: string) => {
    const original = customers.find(c => c.id === id);
    if (!original || !editName || !editPhone) return;

    const resolvedDue = parseInt(editDueDay, 10);
    const validatedDue = isNaN(resolvedDue) || resolvedDue < 1 || resolvedDue > 31 ? 1 : resolvedDue;

    onUpdateCustomer({
      ...original,
      name: editName,
      rawPhone: editPhone,
      phone: formatSomalilandPhone(editPhone).formatted,
      dueDateRaw: String(validatedDue),
      dueDay: validatedDue,
      amount: editAmount ? parseFloat(editAmount) : undefined,
      status: editIsPaid ? 'paid' : 'overdue',
    });

    setEditingId(null);
  };

  const togglePaidStatus = (c: Customer) => {
    const nextStatus = c.status === 'paid' ? 'overdue' : 'paid';
    onUpdateCustomer({
      ...c,
      status: nextStatus,
    });
  };

  const markAsPaidDirect = (c: Customer) => {
    onUpdateCustomer({
      ...c,
      status: 'paid',
    });
  };

  // Find users who have been sent reminders but are still unpaid (to remind/alert daily in red font)
  const remindedButUnpaid = customers.filter(
    c => c.status !== 'paid' && (c.lastRemindedDate || c.reminderCountThisMonth > 0)
  );

  const handleDownloadExcel = () => {
    if (customers.length === 0) {
      alert(lang === 'so' ? 'Ma jiraan macaamiil ku jira faylkan oo la soo dejiyo.' : 'No customer records to download.');
      return;
    }

    const dataToExport = customers.map((c, index) => ({
      'No': index + 1,
      'Magaca (Name)': c.name,
      'Telefoonka (Phone)': c.phone,
      'Maalinta Sharciga (Due Day)': c.dueDay,
      'Lacagta (Amount $)': c.amount || '-',
      'Heerka (Status)': c.status === 'paid' ? 'Paid' : (c.status === 'due-soon' ? 'Due Soon' : (c.status === 'due-today' ? 'Due Today' : 'Overdue'))
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Exact Customer Info');
    
    // Auto-fit column widths
    const maxLens = Object.keys(dataToExport[0]).map(key => {
      let maxLen = key.length;
      dataToExport.forEach(row => {
        const valStr = String((row as any)[key] || '');
        if (valStr.length > maxLen) {
          maxLen = valStr.length;
        }
      });
      return { wch: maxLen + 3 };
    });
    worksheet['!cols'] = maxLens;

    // Style the headers (A1 to F1)
    const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
    cols.forEach(col => {
      const cellRef = `${col}1`;
      if (worksheet[cellRef]) {
        worksheet[cellRef].s = {
          font: { bold: true, color: { rgb: "FFFFFF" }, name: "Plus Jakarta Sans", sz: 11 },
          fill: { fgColor: { rgb: "1E293B" } }, // Slate-800 Header
          alignment: { horizontal: col === 'A' || col === 'F' ? "center" : "left", vertical: "center" },
          border: {
            bottom: { style: "medium", color: { rgb: "475569" } }
          }
        };
      }
    });

    // Style the data rows based on Status values
    for (let i = 0; i < customers.length; i++) {
      const c = customers[i];
      const rowNum = i + 2;
      const statusRef = `F${rowNum}`;

      let fillBg = "FFFFFF";
      let fontColor = "0F172A";

      if (c.status === 'paid') {
        fillBg = "DCFCE7"; // Light green fill
        fontColor = "15803D"; // Dark green text
      } else if (c.status === 'due-soon') {
        fillBg = "EFF6FF"; // Very light blue fill
        fontColor = "1D4ED8"; // Dark blue text
      } else if (c.status === 'due-today') {
        fillBg = "EFF6FF"; // Very light blue fill
        fontColor = "2563EB"; // Blue text
      } else { // Overdue / Unpaid
        fillBg = "FFEDD5"; // Light orange/amber-100 fill
        fontColor = "C2410C"; // Dark orange text
      }

      // Style other cells in the row
      cols.forEach(col => {
        const cellRef = `${col}${rowNum}`;
        if (worksheet[cellRef]) {
          if (col === 'F') {
            worksheet[cellRef].s = {
              fill: { fgColor: { rgb: fillBg } },
              font: { bold: true, color: { rgb: fontColor }, name: "Plus Jakarta Sans", sz: 10 },
              alignment: { horizontal: "center", vertical: "center" },
              border: {
                bottom: { style: "thin", color: { rgb: "E2E8F0" } }
              }
            };
          } else {
            worksheet[cellRef].s = {
              font: { name: "Plus Jakarta Sans", sz: 10, color: { rgb: "334155" } },
              alignment: { horizontal: col === 'A' || col === 'D' || col === 'E' ? "center" : "left", vertical: "center" },
              border: {
                bottom: { style: "thin", color: { rgb: "E2E8F0" } }
              }
            };
          }
        }
      });
    }

    XLSX.writeFile(workbook, `Customer_Base_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 mb-6 font-sans">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            {t.customerBaseTitle}
          </h2>
          <p className="text-slate-400 text-xs mt-1 font-medium">
            {t.customerBaseDesc}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={handleDownloadExcel}
            className="bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
            title="Download Excel Spreadsheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-blue-600 text-white rounded-xl px-4 py-2 text-xs font-bold hover:bg-blue-700 text-center flex items-center justify-center gap-1.5 transition-all cursor-pointer hover:shadow-md"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showAddForm ? (lang === 'so' ? 'Xidh Form-ka' : 'Close Form') : t.addCustomerBtn}
          </button>
        </div>
      </div>

      {/* Slide down manual form */}
      {showAddForm && (
        <form onSubmit={handleAddNew} className="bg-slate-55 border bg-slate-50/50 border-slate-200 rounded-xl p-5 mb-6 animate-fade-in">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3">
            {t.modalAddCustomerTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.customerNameLabel}</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={lang === 'so' ? 'Cumar Axmed' : 'John Doe'}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:border-blue-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.customerPhoneLabel}</label>
              <input
                type="text"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder={lang === 'so' ? 'Tusaale: 634445555' : '634445555'}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:border-blue-500 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.customerDueDayLabel}</label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={newDueDay}
                onChange={(e) => setNewDueDay(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:border-blue-500 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.customerAmountLabel}</label>
              <input
                type="number"
                step="0.01"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="25"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:border-blue-500 font-mono font-semibold"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-white border border-slate-200 text-slate-600 rounded-lg px-4 py-1.5 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="bg-blue-600 text-white rounded-lg px-5 py-1.5 text-xs font-bold hover:bg-blue-700 shadow-sm cursor-pointer"
            >
              {t.saveBtn}
            </button>
          </div>
        </form>
      )}

      {/* Daily reminder tracking: Red Fonts for customers who were sent messages but still unpaid */}
      {remindedButUnpaid.length > 0 && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 text-red-950 shadow-sm">
          <div className="flex items-center gap-2 mb-2 text-red-700">
            <ShieldAlert className="w-5 h-5 text-red-650 shrink-0 animate-pulse" />
            <span className="text-sm font-extrabold tracking-tight">
              {lang === 'so' ? 'Macaamiisha Loo Diray Farriinta ee Aan Weli Bixin' : 'Reminded but Unpaid'}
            </span>
            <span className="bg-red-100 border border-red-200 text-[10px] text-red-800 font-black px-2 py-0.5 rounded-full">
              {remindedButUnpaid.length} {lang === 'so' ? 'MACAAMIIL' : 'CLIENTS'}
            </span>
          </div>
          <p className="text-xs text-red-700/90 leading-normal mb-3">
            {lang === 'so' 
              ? 'Fadlan hoos kala soco macaamiisha aad fariinta xasuusinta u dirtay ee aan wali sifican u bixin biilkoodii. Markay bixiyaan, guji badhanka cagaaran ee "Paid ✓"'
              : 'Please monitor clients who were sent reminders but haven\'t settled their balance yet. Once payment is received, click the green "Paid ✓" button:'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-52 overflow-y-auto p-0.5">
            {remindedButUnpaid.map(c => (
              <div 
                key={c.id} 
                className="bg-white border-2 border-red-100 rounded-xl p-3 flex justify-between items-center gap-3 shadow-xs hover:border-red-300 transition-colors"
              >
                <div className="min-w-0">
                  <span className="font-extrabold text-red-650 text-red-600 block text-xs truncate">
                    {c.name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
                    {c.phone} | {c.amount ? `${c.amount} USD` : '-'}
                  </span>
                  <span className="text-[9px] text-red-500 block mt-0.5 font-bold">
                    {lang === 'so' ? `Xasuusin: ${c.reminderCountThisMonth}x la diray` : `Reminders: ${c.reminderCountThisMonth}x sent`}
                  </span>
                </div>
                <button
                  onClick={() => markAsPaidDirect(c)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] px-3 py-1.5 rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  Paid ✓
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters and search block */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-5">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50/50 outline-none focus:bg-white focus:border-blue-500 text-slate-800 shadow-sm font-semibold"
          />
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-lg border border-slate-200">
          {[
            { id: 'all', label: t.allStatusFilter },
            { id: 'due-today', label: lang === 'so' ? 'Maanta' : 'Due Today' },
            { id: 'due-soon', label: lang === 'so' ? 'Dhowan' : 'Due Soon' },
            { id: 'overdue', label: lang === 'so' ? 'Dhaafay (Unpaid)' : 'Overdue' },
            { id: 'paid', label: lang === 'so' ? 'Bixiyey (Paid)' : 'Paid' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`text-[11px] font-extrabold px-3 py-1 rounded transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 border border-slate-200 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Customers table */}
      <div className="overflow-x-auto border border-slate-100 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-extrabold tracking-tight text-[11px]">
            <tr>
              <th className="py-3 px-4">{t.tableHeaderName}</th>
              <th className="py-3 px-4">{t.tableHeaderPhone}</th>
              <th className="py-3 px-4">{t.tableHeaderDueDay}</th>
              <th className="py-3 px-4">{t.tableHeaderAmount}</th>
              <th className="py-3 px-4">{t.tableHeaderStatus}</th>
              <th className="py-3 px-4">{lang === 'so' ? 'Xasuusin' : 'Reminded'}</th>
              <th className="py-3 px-4 text-right">{t.tableHeaderActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700 font-semibold text-xs">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-400">
                  <Smartphone className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                  <p className="font-extrabold text-xs">{lang === 'so' ? 'Wax xog ah laguma helin sifeeyahan.' : 'No customer records match this filter.'}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{lang === 'so' ? 'Fadlan iska hubi raadinta ama soo geli xogta Excel.' : 'Try adjusting search queries or upload fresh spreadsheet tabs.'}</p>
                </td>
              </tr>
            ) : (
              filteredCustomers.map((c) => {
                const isEditing = editingId === c.id;
                
                // Status badge styling
                let statusBadge = (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Paid
                  </span>
                );

                if (c.status === 'due-today') {
                  statusBadge = (
                    <span className="bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 animate-pulse">
                      <ShieldAlert className="w-3 h-3" /> Due Today
                    </span>
                  );
                } else if (c.status === 'due-soon') {
                  statusBadge = (
                    <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Due Soon
                    </span>
                  );
                } else if (c.status === 'overdue') {
                  statusBadge = (
                    <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" /> Overdue
                    </span>
                  );
                }

                const isRemindedAndUnpaid = c.status !== 'paid' && (c.lastRemindedDate || c.reminderCountThisMonth > 0);

                return (
                  <tr key={c.id} className={`hover:bg-slate-50/50 transition-colors ${isRemindedAndUnpaid ? 'bg-red-50/10' : ''}`}>
                    {/* Customer Info */}
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="border border-slate-200 rounded p-1 text-xs w-full max-w-[150px] font-semibold text-slate-805"
                        />
                      ) : (
                        <div>
                          <span className={`font-extrabold block ${isRemindedAndUnpaid ? 'text-red-650 text-red-650 font-black text-rose-600' : ''}`}>
                            {c.name}
                          </span>
                          
                          {/* Promise to Pay Date Picker */}
                          {c.status !== 'paid' && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] font-semibold text-slate-500">
                              {c.promiseDate ? (
                                <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-150 text-indigo-700 rounded-lg px-2 py-0.5 font-bold animate-fade-in shadow-xs">
                                  <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                  <span>
                                    {lang === 'so' 
                                      ? `Ballan: ${new Date(c.promiseDate).toLocaleDateString('so-SO', { day: 'numeric', month: 'short' })}` 
                                      : `Promise: ${new Date(c.promiseDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`}
                                  </span>
                                  {isPromiseDueTodayOrPassed(c.promiseDate, simulatedDay, simulatedMonth) && (
                                    <span className="bg-rose-500 text-white rounded px-1.5 py-0.5 text-[8px] font-black tracking-wide uppercase animate-pulse shrink-0">
                                      {lang === 'so' ? 'MAANTA' : 'DUE'}
                                    </span>
                                  )}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onUpdateCustomer({ ...c, promiseDate: undefined });
                                    }}
                                    className="text-slate-400 hover:text-rose-600 font-black ml-0.5 p-0.5 rounded cursor-pointer transition-colors"
                                    title={lang === 'so' ? 'Tirtir ballanta' : 'Remove promise date'}
                                  >
                                    <X className="w-3 h-3 stroke-[2.5]" />
                                  </button>
                                </div>
                              ) : pickingPromiseId === c.id ? (
                                <div className="mt-1.5 p-2 bg-white border border-slate-200 rounded-xl shadow-lg max-w-[245px] z-30 animate-fade-in text-slate-800">
                                  <div className="font-bold text-[9px] uppercase text-slate-400 tracking-wider mb-1.5 flex justify-between items-center">
                                    <span>{lang === 'so' ? 'Dooro Maalinta Ballanta' : 'Select Promise Date'}</span>
                                    <button 
                                      type="button"
                                      onClick={() => setPickingPromiseId(null)}
                                      className="text-slate-400 hover:text-slate-600 text-xs font-black p-0.5 rounded cursor-pointer"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                  
                                  {/* Raw input for inputting date */}
                                  <div className="flex gap-1 items-center mb-2">
                                    <input
                                      type="date"
                                      value={promiseDateInput}
                                      onChange={(e) => setPromiseDateInput(e.target.value)}
                                      className="border border-slate-200 bg-slate-50 text-slate-900 rounded-lg px-2 py-1 text-xs font-bold grow focus:outline-none focus:ring-1 focus:ring-indigo-500 min-w-0"
                                      required
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (promiseDateInput) {
                                          onUpdateCustomer({ ...c, promiseDate: promiseDateInput });
                                          setPickingPromiseId(null);
                                        }
                                      }}
                                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black px-2.5 py-1.5 rounded-lg shadow-sm cursor-pointer transition-colors"
                                      title={lang === 'so' ? 'Kaydi' : 'Save'}
                                    >
                                      ✓
                                    </button>
                                  </div>

                                  {/* Quick preset buttons */}
                                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const d = new Date();
                                        d.setDate(simulatedDay + 1);
                                        d.setMonth(simulatedMonth - 1);
                                        const iso = d.toISOString().split('T')[0];
                                        onUpdateCustomer({ ...c, promiseDate: iso });
                                        setPickingPromiseId(null);
                                      }}
                                      className="px-1.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-[9px] font-bold text-slate-600 cursor-pointer text-left truncate active:scale-95 transition-transform"
                                    >
                                      {lang === 'so' ? 'Bari (+1)' : 'Tomorrow (+1)'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const d = new Date();
                                        d.setDate(simulatedDay + 3);
                                        d.setMonth(simulatedMonth - 1);
                                        const iso = d.toISOString().split('T')[0];
                                        onUpdateCustomer({ ...c, promiseDate: iso });
                                        setPickingPromiseId(null);
                                      }}
                                      className="px-1.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-[9px] font-bold text-slate-600 cursor-pointer text-left truncate active:scale-95 transition-transform"
                                    >
                                      +3 {lang === 'so' ? 'Maalmood' : 'Days'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const d = new Date();
                                        d.setDate(simulatedDay + 7);
                                        d.setMonth(simulatedMonth - 1);
                                        const iso = d.toISOString().split('T')[0];
                                        onUpdateCustomer({ ...c, promiseDate: iso });
                                        setPickingPromiseId(null);
                                      }}
                                      className="px-1.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-[9px] font-bold text-slate-600 cursor-pointer text-left truncate active:scale-95 transition-transform"
                                    >
                                      +7 {lang === 'so' ? 'Maalmood' : 'Days'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const d = new Date();
                                        d.setMonth(simulatedMonth); // Next month index
                                        d.setDate(0); // Last day of simulatedMonth
                                        const iso = d.toISOString().split('T')[0];
                                        onUpdateCustomer({ ...c, promiseDate: iso });
                                        setPickingPromiseId(null);
                                      }}
                                      className="px-1.5 py-1 border border-indigo-100 bg-indigo-50 rounded-lg hover:bg-indigo-100/50 text-[9px] font-black text-indigo-700 cursor-pointer text-left truncate active:scale-95 transition-transform"
                                    >
                                      {lang === 'so' ? 'Bisha dhammaadkeeda' : 'End of Month'}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // Set default input date based on tomorrow
                                    const tomorrow = new Date();
                                    tomorrow.setDate(simulatedDay + 1);
                                    tomorrow.setMonth(simulatedMonth - 1);
                                    setPromiseDateInput(tomorrow.toISOString().split('T')[0]);
                                    setPickingPromiseId(c.id);
                                  }}
                                  className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-slate-400 hover:text-indigo-600 border border-slate-200 border-dashed rounded-lg px-2 py-0.5 transition-colors bg-slate-50/50 hover:bg-indigo-50/20 cursor-pointer hover:border-indigo-400"
                                >
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {lang === 'so' ? 'Dooro Ballan' : 'Set Promise Date'}
                                </button>
                              )}
                            </div>
                          )}

                          {isRemindedAndUnpaid && (
                            <span className="text-[10px] text-red-500 font-bold block mt-0.5 animate-pulse">
                              ⚠️ {lang === 'so' ? 'Loo diray fariin balse aan bixin!' : 'Reminded but unpaid!'}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Phone */}
                    <td className="py-3.5 px-4 font-mono text-slate-500 font-bold">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="border border-slate-200 rounded p-1 text-xs w-full max-w-[125px] font-semibold"
                        />
                      ) : (
                        <span className={`text-[11px] font-semibold ${isRemindedAndUnpaid ? 'text-red-500 font-black' : ''}`}>{c.phone}</span>
                      )}
                    </td>

                    {/* Due Date */}
                    <td className="py-3.5 px-4 font-bold font-mono text-slate-650">
                      {isEditing ? (
                        <input
                          type="number"
                          min="1"
                          max="31"
                          value={editDueDay}
                          onChange={(e) => setEditDueDay(e.target.value)}
                          className="border border-slate-200 rounded p-1 text-xs w-14 font-semibold"
                        />
                      ) : (
                        <span className={isRemindedAndUnpaid ? 'text-red-600 font-extrabold' : ''}>
                          {lang === 'so' ? `kaga beegan ${c.dueDay}-da bisha` : `due day ${c.dueDay}`}
                        </span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 font-bold font-mono text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          className="border border-slate-200 rounded p-1 text-xs w-16 font-semibold"
                        />
                      ) : (
                        <span className={isRemindedAndUnpaid ? 'text-red-600 font-extrabold' : ''}>
                          {c.amount ? `${c.amount} USD` : '-'}
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {isEditing ? (
                        <div className="flex flex-col gap-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none bg-emerald-50 hover:bg-emerald-100 p-1.5 rounded-lg border border-emerald-250 border-emerald-200">
                            <input
                              type="checkbox"
                              checked={editIsPaid}
                              onChange={(e) => setEditIsPaid(e.target.checked)}
                              className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 cursor-pointer accent-emerald-600"
                            />
                            <span className="text-[10px] font-extrabold text-emerald-850">
                              {lang === 'so' ? 'Bixiyey (Paid)' : 'Paid'}
                            </span>
                          </label>
                          {!editIsPaid && c.status === 'paid' && (
                            <span className="text-[8px] font-extrabold text-rose-600 bg-rose-50 border border-rose-100 p-1 rounded">
                              {lang === 'so' ? 'Undo waa la shaqaysiiyay!' : 'Undo action triggered!'}
                            </span>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => togglePaidStatus(c)}
                          className="hover:scale-105 transition-transform text-left cursor-pointer"
                          title="Guji si aad u badasho (Paid / Unpaid)"
                        >
                          {statusBadge}
                        </button>
                      )}
                    </td>

                    {/* Reminded status */}
                    <td className="py-3.5 px-4 text-slate-500 font-bold">
                      {c.lastRemindedDate ? (
                        <div className="text-[10px]">
                          <span className={`font-extrabold block ${isRemindedAndUnpaid ? 'text-red-600' : 'text-emerald-600'}`}>
                            {lang === 'so' ? 'Haa' : 'Yes'} ({c.reminderCountThisMonth}x)
                          </span>
                          <span className="text-slate-400 font-mono text-[9px] font-medium block">
                            {new Date(c.lastRemindedDate).toLocaleDateString(lang === 'so' ? 'so-SO' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-350 italic text-[11px] font-semibold">{lang === 'so' ? 'Lama dirin' : 'Never'}</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex justify-end gap-1.5 items-center">
                        {isEditing ? (
                          <>
                            {/* Undo Button placed explicitly inside the editing actions menu for minimal aesthetic */}
                            {c.status === 'paid' && (
                              <button
                                onClick={() => {
                                  setEditIsPaid(false);
                                  // Mark as unpaid immediately
                                  onUpdateCustomer({
                                    ...c,
                                    name: editName,
                                    rawPhone: editPhone,
                                    phone: formatSomalilandPhone(editPhone).formatted,
                                    dueDateRaw: editDueDay,
                                    dueDay: parseInt(editDueDay, 10),
                                    amount: editAmount ? parseFloat(editAmount) : undefined,
                                    status: 'overdue',
                                  });
                                  setEditingId(null);
                                }}
                                className="bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300 font-bold text-[10px] px-2 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                                title={lang === 'so' ? 'Ka noqo Lacagta (Undo Paid)' : 'Undo Paid'}
                              >
                                <Undo2 className="w-3 h-3" />
                                <span>{lang === 'so' ? 'Undo' : 'Undo'}</span>
                              </button>
                            )}
                            
                            <button
                              onClick={() => saveEdit(c.id)}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white p-1.5 rounded-lg font-bold cursor-pointer transition-colors"
                              title="Kaydi isbedelka"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                            
                            <button
                              onClick={() => setEditingId(null)}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1.5 rounded-lg font-bold cursor-pointer transition-colors"
                              title="Ka laabo"
                            >
                              <X className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          </>
                        ) : (
                          <>
                            {/* Paid Action Button */}
                            {c.status !== 'paid' && (
                              <button
                                onClick={() => markAsPaidDirect(c)}
                                className="bg-emerald-600 hover:bg-emerald-700 hover:shadow-xs text-white px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] font-extrabold transition-all hover:scale-103 cursor-pointer shrink-0"
                                title="Macaamilku hadda wuu bixiyey (Mark as Paid)"
                              >
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                Paid ✓
                              </button>
                            )}

                             {/* WhatsApp Action Button */}
                             {c.status !== 'paid' ? (
                               <button
                                 onClick={() => onTriggerReminder(c, 'whatsapp')}
                                 className="bg-emerald-500 hover:bg-emerald-600 hover:shadow-sm text-white px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer shrink-0"
                                 title="U dir farriin WhatsApp"
                               >
                                 <MessageSquare className="w-3 h-3 fill-white/10" />
                                 {lang === 'so' ? 'U dir WhatsApp' : 'Send WhatsApp'}
                               </button>
                             ) : (
                               <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold px-2 py-1.5 rounded-lg inline-flex items-center gap-1 select-none shrink-0 border-solid animate-fade-in">
                                 <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                                 {lang === 'so' ? 'Hadda waa Paid' : 'Settle Paid'}
                               </span>
                             )}
                            
                            {customerDeletingId === c.id ? (
                              <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg p-0.5 animate-fade-in shrink-0">
                                <span className="text-[9px] font-extrabold text-rose-700 px-1">{lang === 'so' ? 'Tirtir?' : 'Delete?'}</span>
                                <button
                                  onClick={() => {
                                    onDeleteCustomer(c.id);
                                    setCustomerDeletingId(null);
                                  }}
                                  className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[9px] rounded px-1.5 py-0.5 cursor-pointer"
                                >
                                  {lang === 'so' ? 'Haa' : 'Yes'}
                                </button>
                                <button
                                  onClick={() => setCustomerDeletingId(null)}
                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-[9px] rounded px-1.5 py-0.5 cursor-pointer"
                                >
                                  {lang === 'so' ? 'Maya' : 'No'}
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  onClick={() => startEditing(c)}
                                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                                  title="Wax ka badal (Edit)"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                
                                <button
                                  onClick={() => setCustomerDeletingId(c.id)}
                                  className="bg-slate-50 hover:bg-rose-50 hover:border-rose-200 border border-slate-200 text-slate-500 hover:text-rose-600 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                                  title="Tirtir (Delete)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      
      {/* Table summary actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mt-4 text-xs font-bold text-slate-500">
        <div>
          {lang === 'so' 
            ? `Macaamiisha sifeysan: ${filteredCustomers.length} ka mid ah ${customers.length}`
            : `Filtered clients: ${filteredCustomers.length} out of ${customers.length}`}
        </div>
      </div>
    </div>
  );
}
