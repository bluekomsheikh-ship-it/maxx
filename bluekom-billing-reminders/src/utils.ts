/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Customer } from './types';

/**
 * Normalizes any phone number into Somaliland/Somalia standard international format: +252XXXXXXXXX
 */
export function formatSomalilandPhone(raw: string): { formatted: string; isValid: boolean; cleanDigits: string } {
  // Remove non-numeric characters, except for maybe a plus
  let cleaned = raw.trim().replace(/[\s\-\(\)\+]/g, '');

  // If it starts with 00, replace with + (which cleans to empty)
  if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  // Remove leading single 0 if present
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  // Somaliland/Somalia country code is 252. If cleaned is empty, return invalid
  if (!cleaned) {
    return { formatted: raw, isValid: false, cleanDigits: '' };
  }

  // If it already starts with 252
  let withCountryCode = cleaned;
  if (!cleaned.startsWith('252')) {
    // Usually local Somaliland numbers are 9 digits now (e.g., 63 XXXXXXX, 65 XXXXXXX, 90 XXXXXXX)
    // If it is 9 digits, prepend 252
    withCountryCode = '252' + cleaned;
  }

  const isValid = /^252\d{9}$/.test(withCountryCode);

  return {
    formatted: '+' + withCountryCode,
    isValid: isValid,
    cleanDigits: withCountryCode,
  };
}

/**
 * Resolves raw excel input into a clean 1-31 number representing the due day of the month.
 * Examples:
 * - "15" -> 15
 * - "2026-06-15" -> 15
 * - "Day 5" -> 5
 * - "June 12th" -> 12
 */
export function parseDueDay(rawVal: any): number {
  if (rawVal === undefined || rawVal === null) return 1;

  // Handle standard Javascript Date objects
  if (rawVal instanceof Date) {
    return rawVal.getDate();
  }

  // Handle Date objects wrapped as standard objects or with getDate functions
  if (typeof rawVal === 'object' && typeof rawVal.getDate === 'function') {
    return rawVal.getDate();
  }

  if (typeof rawVal === 'number') {
    if (rawVal >= 1 && rawVal <= 31) return Math.floor(rawVal);
    // Excel might have stored it as a fractional serial date.
    // Try to convert Excel serial date to JS Date
    try {
      const date = xlSerialToDate(rawVal);
      return date.getDate();
    } catch {
      return 1;
    }
  }

  const trimmed = String(rawVal).trim();
  if (!trimmed) return 1;

  // Let's check for date patterns separated by /, - or .
  // E.g., 20/06/2026, 20-06-2026, 2026-06-20, or 20.06
  const parts = trimmed.split(/[\/\-\.]/);
  if (parts.length >= 2) {
    const p0 = parseInt(parts[0], 10);
    const p1 = parseInt(parts[1], 10);
    const p2 = parts[2] ? parseInt(parts[2], 10) : NaN;

    if (p0 > 1000) {
      // YYYY-MM-DD or YYYY/MM/DD format
      if (!isNaN(p2) && p2 >= 1 && p2 <= 31) return p2;
      if (!isNaN(p1) && p1 >= 1 && p1 <= 31) return p1;
    } else {
      // DD/MM/YYYY or MM/DD/YYYY format.
      // In Somaliland, DD/MM/YYYY is overwhelmingly the standard.
      // If p1 (second part) is > 12, it is definitely MM/DD/YYYY (e.g. 06/20/2026).
      if (!isNaN(p1) && p1 > 12 && p1 <= 31) {
        return p1;
      }
      // Otherwise default to first part as the day if it's 1..31.
      if (!isNaN(p0) && p0 >= 1 && p0 <= 31) {
        return p0;
      }
      // Fallback to second part
      if (!isNaN(p1) && p1 >= 1 && p1 <= 31) {
        return p1;
      }
    }
  }

  // Try to parse as integer directly if it's just a raw number in string form
  const directInt = parseInt(trimmed, 10);
  if (!isNaN(directInt) && directInt >= 1 && directInt <= 31 && String(directInt) === trimmed) {
    return directInt;
  }

  // Extract digits from the start or end of string if it says e.g. "15th" or "Day 15"
  const digitMatch = trimmed.match(/\d+/);
  if (digitMatch) {
    const num = parseInt(digitMatch[0], 10);
    if (num >= 1 && num <= 31) {
      // If it looks like a year, ignore it
      if (num < 1000) {
        return num;
      }
    }
  }

  // Try to parse as normal JS Date string
  try {
    const timestamp = Date.parse(trimmed);
    if (!isNaN(timestamp)) {
      const d = new Date(timestamp);
      return d.getDate();
    }
  } catch {
    // fallback
  }

  // Final fallback: Look for any 1 to 2 digit number first
  const numbers = trimmed.match(/\b\d{1,2}\b/g);
  if (numbers) {
    for (const numStr of numbers) {
      const num = parseInt(numStr, 10);
      if (num >= 1 && num <= 31) {
        return num;
      }
    }
  }

  return 1; // Default fallback
}

/**
 * Converts Excel Serial Date to JS Date
 */
function xlSerialToDate(serial: number): Date {
  const utc_days  = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  const date_info = new Date(utc_value * 1000);
  
  // Keep timezone local
  const fractional_day = serial - Math.floor(serial) + 0.0000001;
  let total_seconds = Math.floor(86400 * fractional_day);
  
  const seconds = total_seconds % 60;
  total_seconds -= seconds;
  
  const minutes = Math.floor(total_seconds / 60) % 60;
  const hours = Math.floor(total_seconds / (60 * 60));
  
  return new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate(), hours, minutes, seconds);
}

/**
 * Builds the WhatsApp message with parameters replaced.
 */
export function buildMessage(template: string, customer: Customer): string {
  let msg = template;
  msg = msg.replace(/{name}/gi, customer.name);
  msg = msg.replace(/{phone}/gi, customer.phone);
  msg = msg.replace(/{day}/gi, String(customer.dueDay));
  msg = msg.replace(/{amount}/gi, customer.amount ? `${customer.amount} USD` : '');
  return msg;
}

/**
 * Calculates current status of a customer given the context of today's date and whether they are marked paid.
 */
export function getCustomerStatus(
  dueDay: number,
  isPaid: boolean,
  currentDate: Date,
  thresholdDays: number
): 'paid' | 'due-today' | 'due-soon' | 'overdue' {
  if (isPaid) {
    return 'paid';
  }

  const todayDay = currentDate.getDate();
  
  if (todayDay === dueDay) {
    return 'due-today';
  }

  if (todayDay < dueDay) {
    return 'due-soon';
  } else {
    // todayDay > dueDay: means the due day has already passed this month!
    return 'overdue';
  }
}

/**
 * Checks if a promise-to-pay date has been set and we have NOT yet reached that date.
 */
export function isPromisePending(promiseDateStr: string | undefined, simulatedDay: number, simulatedMonth: number): boolean {
  if (!promiseDateStr) return false;
  try {
    const today = new Date();
    today.setDate(simulatedDay);
    today.setMonth(simulatedMonth - 1);
    today.setHours(0, 0, 0, 0);

    const [pYear, pMonth, pDay] = promiseDateStr.split('-').map(Number);
    const promiseDate = new Date(pYear, pMonth - 1, pDay, 0, 0, 0, 0);

    return today < promiseDate;
  } catch (err) {
    return false;
  }
}

/**
 * Checks if a promise-to-pay date has been set and we HAVE reached or passed that date.
 */
export function isPromiseDueTodayOrPassed(promiseDateStr: string | undefined, simulatedDay: number, simulatedMonth: number): boolean {
  if (!promiseDateStr) return false;
  try {
    const today = new Date();
    today.setDate(simulatedDay);
    today.setMonth(simulatedMonth - 1);
    today.setHours(0, 0, 0, 0);

    const [pYear, pMonth, pDay] = promiseDateStr.split('-').map(Number);
    const promiseDate = new Date(pYear, pMonth - 1, pDay, 0, 0, 0, 0);

    return today >= promiseDate;
  } catch (err) {
    return false;
  }
}

