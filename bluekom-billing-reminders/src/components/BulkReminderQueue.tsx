/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, ChevronRight, ChevronLeft, MessageSquare, Check, RotateCcw, AlertTriangle, Users, Smartphone, RefreshCw, CheckCircle2, Calendar } from 'lucide-react';
import { Customer } from '../types';
import { buildMessage, formatSomalilandPhone, isPromisePending, isPromiseDueTodayOrPassed } from '../utils';
import { translations, Language } from '../translations';

interface BulkReminderQueueProps {
  customers: Customer[];
  onTriggerReminder: (customer: Customer, channel: 'whatsapp' | 'sms') => void;
  onMarkPaid: (customer: Customer) => void;
  template: string;
  lang: Language;
  simulatedDay: number;
  simulatedMonth: number;
}

export default function BulkReminderQueue({
  customers,
  onTriggerReminder,
  onMarkPaid,
  template,
  lang,
  simulatedDay,
  simulatedMonth,
}: BulkReminderQueueProps) {
  const [isActive, setIsActive] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Filter customers who need notification (unpaid & due-today or overdue)
  // If they have a promiseDate set in the future, we snooze them (hide from the dispatch queue).
  // If they have reached or passed their promiseDate, they are shown in the queue!
  const pendingNotification = customers.filter(c => {
    const isUnpaid = c.status === 'due-today' || c.status === 'overdue';
    if (!isUnpaid) return false;

    if (c.promiseDate && isPromisePending(c.promiseDate, simulatedDay, simulatedMonth)) {
      return false; // Snoozed until promise date is reached
    }
    return true;
  });

  const totalPending = pendingNotification.length;
  const t = translations[lang];

  const startQueue = () => {
    if (totalPending > 0) {
      setCurrentIndex(0);
      setIsActive(true);
    }
  };

  const stopQueue = () => {
    setIsActive(false);
  };

  const handleNext = () => {
    if (currentIndex < totalPending - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsActive(false);
      alert(lang === 'so' ? 'Bravo! Waxaad dhameysay dhammaan liiskii macaamiisha ee u baahna xasuusinta! 🎉' : 'Bravo! You finished today\'s pending reminders! 🎉');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const currentCustomer = pendingNotification[currentIndex];

  const triggerCurrentReminder = (channel: 'whatsapp' | 'sms') => {
    if (!currentCustomer) return;
    onTriggerReminder(currentCustomer, channel);
  };

  const markCurrentAsPaid = () => {
    if (!currentCustomer) return;
    onMarkPaid(currentCustomer);
    
    // Auto advance if there are more
    setTimeout(() => {
      if (currentIndex < totalPending - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setIsActive(false);
        alert(lang === 'so' ? 'Cajiib! Dhammaan macaamiishii safka ku jirtay waa la xaliyey! 🎉' : 'Awesome! All queue items resolved! 🎉');
      }
    }, 400);
  };

  if (!isActive) {
    return (
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl border border-blue-800 mb-8 relative overflow-hidden">
        {/* Abstract shapes */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="max-w-xl">
            <span className="bg-blue-500/25 text-blue-300 font-bold px-3 py-1 rounded-full text-[10px] tracking-wide uppercase border border-blue-500/30">
              {lang === 'so' ? 'Waji cusub: Safka Xasuusinta Tooska ah' : 'Smart Dispatch Queue'}
            </span>
            <h2 className="text-xl font-extrabold tracking-tight mt-2 text-white">
              {lang === 'so' ? '⚡ Sii daaya Xasuusinnada hal-mar ah' : '⚡ Batch Reminder Dispatcher'}
            </h2>
            <p className="text-blue-200/80 text-xs mt-1 leading-relaxed">
              {t.bulkSectionDesc}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center bg-white/5 border border-white/10 rounded-xl px-5 py-4 min-w-[170px] text-center shrink-0">
            <div className="text-xs text-blue-200 font-semibold mb-1">{lang === 'so' ? 'Macaamiisha dhiman' : 'Remaining queue'}</div>
            <div className="text-3.5xl font-extrabold tracking-tight font-mono text-emerald-400">
              {totalPending}
            </div>
            <button
              onClick={startQueue}
              disabled={totalPending === 0}
              className={`mt-3 w-full rounded-lg px-4 py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all outline-none cursor-pointer ${
                totalPending > 0
                  ? 'bg-blue-600 hover:bg-blue-500 hover:scale-103 shadow-md shadow-blue-500/20 text-white'
                  : 'bg-slate-800 text-slate-500 border border-slate-705 cursor-not-allowed'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {lang === 'so' ? 'Daar Safka (Start)' : 'Start Queue'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Queue Mode
  const renderedMessage = buildMessage(template, currentCustomer);
  const nextUp = pendingNotification[currentIndex + 1];

  return (
    <div className="bg-white border-2 border-blue-600 rounded-3xl p-6 shadow-2xl mb-8 animate-fade-in relative overflow-hidden">
      {/* Visual Indicator of Queue position */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-100">
        <div 
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / totalPending) * 100}%` }}
        />
      </div>

      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5 mt-1.5">
        <div className="flex items-center gap-2">
          <span className="bg-blue-100 text-blue-700 font-extrabold px-3 py-1 rounded-full text-xs font-mono">
            {currentIndex + 1} / {totalPending}
          </span>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t.currentQueue}</span>
        </div>
        
        <button
          onClick={stopQueue}
          className="text-slate-400 hover:text-slate-650 text-xs font-semibold px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          {lang === 'so' ? 'Xidh Safka (Exit)' : 'Exit Queue'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Customer Details Box */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-2.5 py-0.5 rounded-full border border-amber-300/40 uppercase">
              {lang === 'so' ? 'Macmiilka hadda dhiman' : 'Pending Client'}
            </span>
            <h3 className="text-2.5xl font-extrabold text-slate-900 tracking-tight mt-2.5 leading-none">
              {currentCustomer.name}
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mt-5">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase leading-none mb-1">{t.tableHeaderPhone}</span>
                <span className="text-xs font-bold text-slate-700 font-mono">{currentCustomer.phone}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase leading-none mb-1">{t.tableHeaderAmount}</span>
                <span className="text-xs font-extrabold text-slate-700 font-mono">
                  {currentCustomer.amount ? `${currentCustomer.amount} USD` : (lang === 'so' ? 'Lama sheegin' : 'Not set')}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase leading-none mb-1">{t.tableHeaderDueDay}</span>
                <span className="text-xs font-bold text-slate-700 font-sans">
                  {lang === 'so' ? `Kaga beegan ${currentCustomer.dueDay}da bisha` : `Due date day ${currentCustomer.dueDay} inside cycle`}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] text-slate-400 font-semibold uppercase leading-none mb-1">{t.tableHeaderStatus}</span>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded px-1.5 py-0.5 inline-block">
                  {lang === 'so' ? 'Wali u dhiman' : 'Unpaid Overdue'}
                </span>
              </div>
            </div>

            {currentCustomer.promiseDate && (
              <div className="mt-4 bg-amber-50 border border-amber-250/70 border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-amber-950 font-sans shadow-xs">
                <Calendar className="w-5 h-5 text-amber-600 shrink-0 animate-bounce" />
                <div className="text-xs">
                  <span className="block font-extrabold text-[10px] uppercase tracking-wider text-amber-800">
                    {lang === 'so' ? 'Macaamilka Ballan buu leeyahay!' : 'Active Promise Reminder!'}
                  </span>
                  <span className="font-semibold text-amber-900 leading-snug block mt-0.5">
                    {lang === 'so' 
                      ? `Wuxuu ballan ku qaaday inuu bixiyo: ${new Date(currentCustomer.promiseDate).toLocaleDateString('so-SO', { day: 'numeric', month: 'long', year: 'numeric' })}`
                      : `The promised pay date has arrived: ${new Date(currentCustomer.promiseDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 mt-6 flex justify-between items-center text-xs text-slate-500">
            <div>
              {nextUp ? (
                <span>{lang === 'so' ? 'Kan xiga:' : 'Next up:'} <strong className="text-slate-800 font-extrabold">{nextUp.name}</strong></span>
              ) : (
                <span className="text-emerald-600 font-bold">{lang === 'so' ? 'Waa macmiilkii ugu dambeeyey!' : 'This is the last client in queue!'}</span>
              )}
            </div>
            
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="bg-white border border-slate-200 text-slate-600 p-2 rounded-xl hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={currentIndex === totalPending - 1}
                className="bg-white border border-slate-200 text-slate-600 p-2 rounded-xl hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Remanding Template Action Box */}
        <div className="border-2 border-emerald-500/30 rounded-2xl bg-emerald-50/20 p-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase">
              {lang === 'so' ? 'Qoraalka diyaar ah' : 'Compiled Text'}
            </span>
            <div className="bg-white border border-emerald-100 rounded-xl p-4 my-3 text-slate-800 text-xs shadow-sm shadow-emerald-500/5 leading-relaxed font-sans whitespace-pre-line">
              {renderedMessage}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-3">
            <button
              onClick={() => triggerCurrentReminder('whatsapp')}
              className="w-full bg-emerald-500 hover:bg-emerald-600 hover:scale-[1.01] hover:shadow-md text-white rounded-xl py-3 px-4 font-extrabold text-xs transition-all flex items-center justify-center gap-2 outline-none cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 fill-white/10" />
              {t.whatsAppButton}
            </button>

            <button
              onClick={markCurrentAsPaid}
              className="mt-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl py-2 px-4 font-bold text-xs transition-all flex items-center justify-center gap-1.5 outline-none cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {t.markAsPaidNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
