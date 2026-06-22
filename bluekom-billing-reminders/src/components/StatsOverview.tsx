/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Users, AlertTriangle, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Customer } from '../types';
import { translations, Language } from '../translations';

interface StatsOverviewProps {
  customers: Customer[];
  lang: Language;
}

export default function StatsOverview({ customers, lang }: StatsOverviewProps) {
  const total = customers.length;
  const dueToday = customers.filter(c => c.status === 'due-today').length;
  const dueSoon = customers.filter(c => c.status === 'due-soon').length;
  const overdue = customers.filter(c => c.status === 'overdue').length;
  const paid = customers.filter(c => c.status === 'paid').length;

  const t = translations[lang];

  const stats = [
    {
      title: t.totalCustomers,
      value: total,
      icon: Users,
      colorClass: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30',
      iconColor: 'text-blue-500',
    },
    {
      title: t.dueToday,
      value: dueToday,
      icon: AlertCircle,
      colorClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900/30 animate-pulse-subtle',
      iconColor: 'text-orange-550 text-orange-600 font-bold',
      highlight: true,
    },
    {
      title: t.dueSoon,
      value: dueSoon,
      icon: Clock,
      colorClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30',
      iconColor: 'text-amber-500',
    },
    {
      title: t.overdue,
      value: overdue,
      icon: AlertTriangle,
      colorClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30',
      iconColor: 'text-rose-550 text-rose-600',
    },
    {
      title: t.paidThisMonth,
      value: paid,
      icon: CheckCircle2,
      colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30',
      iconColor: 'text-emerald-500',
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
      {stats.map((stat, i) => {
        const Icon = stat.icon;
        return (
          <div
            key={i}
            className={`border rounded-xl p-4 transition-all duration-200 hover:shadow-md ${stat.colorClass} ${
              stat.highlight ? 'ring-2 ring-orange-400 ring-offset-2 ring-offset-white' : ''
            }`}
          >
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-semibold opacity-85 tracking-tight line-clamp-1">{stat.title}</span>
              <Icon className={`w-4 h-4 ${stat.iconColor} shrink-0`} />
            </div>
            <div className="text-2.5xl font-extrabold tracking-tight font-sans leading-none">
              {stat.value}
            </div>
            <div className="text-[10px] opacity-75 mt-1">
              {total > 0 ? `${Math.round((stat.value / total) * 100)}% ${t.percentOfCustomers}` : t.noData}
            </div>
          </div>
        );
      })}
    </div>
  );
}
