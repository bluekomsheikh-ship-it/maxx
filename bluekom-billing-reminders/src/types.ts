/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Customer {
  id: string;
  name: string;
  phone: string; // Formatted international number (e.g., +252659001300)
  rawPhone: string; // Original phone string from Excel
  dueDateRaw: string; // The raw date or day string from Excel
  dueDay: number; // The day of month resolved (1-31) representing due date
  amount?: number; // Optional monthly fee
  status: 'paid' | 'due-today' | 'due-soon' | 'overdue';
  lastRemindedDate?: string; // ISO date string of last reminder
  reminderCountThisMonth: number;
  notes?: string;
  promiseDate?: string; // Optional custom promise-to-pay / remind-me date (YYYY-MM-DD)
}

export interface NotificationLog {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  dateSent: string; // ISO string
  message: string;
  status: 'success' | 'initiated';
  channel?: 'whatsapp' | 'sms';
}

export interface AppSettings {
  companyName: string;
  companyPhone: string;
  reminderMessageTemplate: string;
  dueSoonThresholdDays: number; // e.g., 3 days before
  language?: 'en' | 'so';
}

export interface ExcelDocument {
  id: string;
  name: string;
  customers: Customer[];
  importedAt: string;
  month: number;
}

