/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Wifi, Phone, Clock, FileSpreadsheet, MapPin } from 'lucide-react';
import { translations, Language } from '../translations';

interface BrandHeaderProps {
  companyPhone: string;
  lang: Language;
}

export default function BrandHeader({ companyPhone, lang }: BrandHeaderProps) {
  const [time, setTime] = useState<string>('');
  const t = translations[lang];

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 mb-8 overflow-hidden relative">
      {/* Absolute decorative gradient highlights */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-60 h-60 bg-emerald-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="relative bg-gradient-to-tr from-blue-650 to-blue-500 p-3.5 rounded-xl shadow-lg shadow-blue-500/25 animate-pulse-subtle bg-blue-600">
            <Wifi className="w-8 h-8 text-white stroke-[2.5]" />
            <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-3.5 h-3.5 rounded-full ring-2 ring-slate-900 border border-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent font-extrabold text-2.5xl tracking-tight leading-none">
                BLUEKOM INTERNET
              </span>
              <span className="hidden sm:inline-flex bg-emerald-555/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30 tracking-wide uppercase">
                Somaliland
              </span>
            </div>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              {lang === 'so' ? 'Hanti-dhawrka biilasha & xasuusinta lacag-bixinta macaamiisha ee WhatsApp.' : 'Billing system and bulk WhatsApp reminders for Somaliland customers.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-stretch md:self-auto justify-start md:justify-end">
          {/* Somaliland Flag badge */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/5px px-3 py-1.5 rounded-lg text-xs leading-none">
            <div className="flex flex-col gap-0.5 w-6 h-4 overflow-hidden rounded-[1px] border border-slate-700">
              <div className="bg-[#128a42] h-1/3" />
              <div className="bg-white h-1/3 flex items-center justify-center relative">
                <div className="w-1.5 h-1.5 bg-black rounded-full" />
              </div>
              <div className="bg-[#c8102e] h-1/3" />
            </div>
            <span className="text-slate-300 font-medium font-sans">{t.officeName}</span>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-3.5 py-1.5 rounded-lg text-xs font-mono text-slate-300 min-w-[110px] justify-center">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{time || "00:00:00"}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
