/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, Upload, AlertCircle, CheckCircle, Info, Hash, User, Calendar, DollarSign, RefreshCw } from 'lucide-react';
import { Customer } from '../types';
import { formatSomalilandPhone, parseDueDay } from '../utils';
import { translations, Language } from '../translations';

interface ExcelImporterProps {
  onDataImported: (customers: Customer[], detectedMonth?: number, fileName?: string) => void;
  currentCustomersCount: number;
  lang: Language;
}

export default function ExcelImporter({ onDataImported, currentCustomersCount, lang }: ExcelImporterProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sourceFileName, setSourceFileName] = useState<string>('');
  
  // Columns state for mapping
  const [excelData, setExcelData] = useState<any[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [detectedMonthNum, setDetectedMonthNum] = useState<number | null>(null);
  const [mappings, setMappings] = useState({
    name: '',
    phone: '',
    dueDate: '',
    amount: '',
    status: '',
  });

  const t = translations[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-detect columns based on match patterns and cell value inspection
  const autoDetectColumns = (sheetHeaders: string[], dataRows: any[] = []) => {
    const newMappings = { name: '', phone: '', dueDate: '', amount: '', status: '' };
    
    // Define month names maps to match status
    const monthNamesMap: { [key: number]: string[] } = {
       1: ['january', 'jan', 'janaayo'],
       2: ['february', 'feb', 'febraayo'],
       3: ['march', 'mar', 'marso'],
       4: ['april', 'apr', 'abriil'],
       5: ['may', 'maajo'],
       6: ['june', 'jun', 'juun'],
       7: ['july', 'jul', 'luulyo'],
       8: ['august', 'aug', 'agoosto'],
       9: ['september', 'sep', 'sabtembar'],
       10: ['october', 'oct', 'oktoobar'],
       11: ['november', 'nov', 'nofembar'],
       12: ['december', 'dec', 'diseembar']
    };

    const activeMonthIndex = detectedMonthNum || new Date().getMonth() + 1;
    const activeMonthWords = monthNamesMap[activeMonthIndex] || [];

    // Let's first search by header names
    sheetHeaders.forEach(h => {
      const lower = h.toLowerCase().trim();
      
      // Name patterns
      if (
        lower === 'name' || lower === 'magac' || lower === 'macaamil' || 
        lower.includes('customer') || lower.includes('client') || lower.includes('user') ||
        lower.includes('macaamilka') || lower.includes('magaca')
      ) {
        if (!newMappings.name) newMappings.name = h;
      }
      
      // Phone patterns
      if (
        lower.includes('phone') || lower.includes('tel') || lower.includes('mobile') ||
        lower.includes('nambar') || lower.includes('number') || lower.includes('telef') ||
        lower.includes('whatsapp') || lower.includes('contact')
      ) {
        if (!newMappings.phone) newMappings.phone = h;
      }
      
      // Due date patterns
      if (
        lower.includes('date') || lower.includes('due') || lower.includes('xilli') ||
        lower.includes('maalin') || lower.includes('day') || lower.includes('taariikh') ||
        lower.includes('beegan') || lower.includes('time') || lower === 'day'
      ) {
        if (!newMappings.dueDate) newMappings.dueDate = h;
      }

      // Amount/Fee patterns
      if (
        lower.includes('amount') || lower.includes('cost') || lower.includes('price') ||
        lower.includes('lacag') || lower.includes('fee') || lower.includes('charge') ||
        lower.includes('dollar') || lower.includes('usd') || lower.includes('bill')
      ) {
        if (!newMappings.amount) newMappings.amount = h;
      }

      // Paid/Status patterns - prioritize current/detected Month name columns!
      const isActiveMonthHeader = activeMonthWords.some(word => lower === word || (lower.includes(word) && !lower.includes('phone') && !lower.includes('name')));
      if (isActiveMonthHeader) {
        newMappings.status = h;
      }
    });

    // If we didn't match status by month, try standard status/paid words
    if (!newMappings.status) {
      sheetHeaders.forEach(h => {
        const lower = h.toLowerCase().trim();
        if (
          lower.includes('paid') || 
          lower.includes('status') || 
          lower.includes('xaal') || 
          lower.includes('bixiy') || 
          lower.includes('payment') ||
          lower.includes('haa') ||
          lower.includes('unpaid')
        ) {
          newMappings.status = h;
        }
      });
    }

    // Now, if some mappings are still missing, let's analyze actual cell values in dataRows (sample first 15 rows)
    if (dataRows && dataRows.length > 0) {
      const sampleRows = dataRows.slice(0, Math.min(15, dataRows.length));

      sheetHeaders.forEach(h => {
        // Skip already matched headers
        if (Object.values(newMappings).includes(h)) return;

        // Analyze values for this header
        let looksLikePhone = 0;
        let looksLikeDate = 0;
        let looksLikeAmount = 0;
        let hasPaidText = 0;

        sampleRows.forEach(row => {
          const val = row[h];
          if (val === undefined || val === null || val === '') return;
          const valStr = String(val).trim();
          const lowerVal = valStr.toLowerCase();

          // 1. Phone number test (Somaliland shapes: 7-9 digits, e.g. starts with 63, 65, +252)
          const cleanDigits = valStr.replace(/\D/g, '');
          if (cleanDigits.length >= 7 && cleanDigits.length <= 15 && (cleanDigits.startsWith('63') || cleanDigits.startsWith('65') || cleanDigits.startsWith('90') || cleanDigits.startsWith('252') || cleanDigits.startsWith('063') || cleanDigits.startsWith('065'))) {
            looksLikePhone++;
          }

          // 2. Date or Due day test (contains a date format, or is a pure number 1-31, or is an actual Date object)
          if (val instanceof Date) {
            looksLikeDate++;
          } else if (/^\d{1,2}[\/\-\.]\d{1,2}([\/\-\.]\d{2,4})?$/.test(valStr)) {
            looksLikeDate++;
          } else {
            const num = parseInt(valStr, 10);
            if (!isNaN(num) && num >= 1 && num <= 31 && String(num) === valStr) {
              looksLikeDate++;
            }
          }

          // 3. Amount test (USD values like $10, 15, 20, 25, 30, 35)
          const cleanedNum = parseFloat(valStr.replace(/[^0-9.]/g, ''));
          if (!isNaN(cleanedNum) && (cleanedNum === 10 || cleanedNum === 12 || cleanedNum === 15 || cleanedNum === 20 || cleanedNum === 25 || cleanedNum === 30 || cleanedNum === 35 || cleanedNum === 40 || cleanedNum === 50)) {
            looksLikeAmount++;
          }

          // 4. Paid status test (contains "paid", "haa", "ok", "yes", etc.)
          if (lowerVal === 'paid' || lowerVal === 'unpaid' || lowerVal === 'haa' || lowerVal === 'bixiy' || lowerVal === 'yes' || lowerVal === 'y') {
            hasPaidText++;
          }
        });

        const threshold = sampleRows.length * 0.4; // At least 40% of rows match the criteria

        if (!newMappings.phone && looksLikePhone > threshold) {
          newMappings.phone = h;
        } else if (!newMappings.dueDate && looksLikeDate > threshold) {
          newMappings.dueDate = h;
        } else if (!newMappings.amount && looksLikeAmount > threshold) {
          newMappings.amount = h;
        } else if (!newMappings.status && hasPaidText > 0) {
          newMappings.status = h;
        }
      });
    }

    // Fallbacks if not auto-detected
    if (!newMappings.name && sheetHeaders.length > 0) {
      newMappings.name = sheetHeaders.find(h => h !== newMappings.phone && h !== newMappings.dueDate && h !== newMappings.amount && h !== newMappings.status) || sheetHeaders[0];
    }
    if (!newMappings.phone && sheetHeaders.length > 1) {
      newMappings.phone = sheetHeaders.find(h => h !== newMappings.name && h !== newMappings.dueDate && h !== newMappings.amount && h !== newMappings.status) || sheetHeaders[1];
    }
    if (!newMappings.dueDate && sheetHeaders.length > 2) {
      newMappings.dueDate = sheetHeaders.find(h => h !== newMappings.name && h !== newMappings.phone && h !== newMappings.amount && h !== newMappings.status) || sheetHeaders[2];
    }
    
    setMappings(newMappings);
  };

  const handleFile = (file: File) => {
    setError(null);
    setSuccessMsg(null);
    setIsProcessing(true);
    setSourceFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error(lang === 'so' ? 'Ma jirto xog ku jirta faylka la akhriyey.' : 'The read file context is empty.');

        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        if (workbook.SheetNames.length === 0) {
          throw new Error(lang === 'so' ? 'Faylka Excel ma laha wax xaashiyo ah.' : 'Excel spreadsheet does not contain any sheets.');
        }

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Let's scan all cells in the sheet for a month name or mention
        let foundMonth: number | null = null;
        const monthsMap: { [key: string]: number } = {
          'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6,
          'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
          'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'jun': 6, 'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12,
          'janaayo': 1, 'febraayo': 2, 'marso': 3, 'abriil': 4, 'maajo': 5, 'juun': 6, 'luulyo': 7, 'agoosto': 8, 'sabtembar': 9, 'oktoobar': 10, 'nofembar': 11, 'diseembar': 12
        };

        for (const cellRef in worksheet) {
          if (cellRef.startsWith('!')) continue;
          const cellObj = worksheet[cellRef];
          if (!cellObj || cellObj.v === undefined) continue;
          
          const valStr = String(cellObj.v).toLowerCase().trim();
          for (const mName in monthsMap) {
            const pattern = new RegExp(`(?:\\b|\\s|\\d|^)${mName}(?:\\b|\\s|\\d|$)`, 'i');
            if (pattern.test(valStr)) {
              foundMonth = monthsMap[mName];
              break;
            }
          }
          if (foundMonth) break;
        }

        setDetectedMonthNum(foundMonth);
        
        // Read as JSON rows
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        
        if (rawJson.length === 0) {
          throw new Error(lang === 'so' ? 'Xaashida koowaad ee Excel waa madhan tahay.' : 'First excel sheet tab is empty.');
        }

        // Extract workbook headers from the keys of the first row
        const sheetHeaders = Object.keys(rawJson[0]);
        setHeaders(sheetHeaders);
        setExcelData(rawJson);
        
        // Auto-detect mappings
        autoDetectColumns(sheetHeaders, rawJson);
        setIsProcessing(false);
      } catch (err: any) {
        setError(err?.message || (lang === 'so' ? 'Khalad ayaa dhacay inta la akhrinayey faylkan excel-ka ah.' : 'An error occurred while parsing the Excel sheet.'));
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setError(lang === 'so' ? 'Ma suurtogelin in la akhriyo faylka la doortay.' : 'COuld not read selected excel file.');
      setIsProcessing(false);
    };

    reader.readAsBinaryString(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleMappingChange = (field: keyof typeof mappings, val: string) => {
    setMappings(prev => ({ ...prev, [field]: val }));
  };

  const processImport = () => {
    if (!excelData || !mappings.name || !mappings.phone) {
      setError(lang === 'so' ? 'Fadlan u dooro tiirar sax ah Macmiilka iyo Telefoonka.' : 'Please select proper columns for Customer Name and Phone mappings.');
      return;
    }

    try {
      const parsedCustomers: Customer[] = excelData.map((row, idx) => {
        const rawName = String(row[mappings.name] || '').trim();
        const rawPhone = String(row[mappings.phone] || '').trim();
        const rawDueDate = mappings.dueDate ? row[mappings.dueDate] : '';
        const rawAmount = mappings.amount ? parseFloat(String(row[mappings.amount]).replace(/[^0-9.]/g, '')) : undefined;
        const rawStatus = mappings.status ? String(row[mappings.status] || '').toLowerCase().trim() : '';

        const resolvedName = rawName || `Client #${idx + 1}`;
        const phoneResult = formatSomalilandPhone(rawPhone);
        const resolvedDueDay = parseDueDay(rawDueDate);

        // Explicitly check for paid indicators in the mapped column
        let isPaid = false;
        if (mappings.status && rawStatus) {
          isPaid = rawStatus.includes('paid') || 
                   rawStatus.includes('haa') || 
                   rawStatus === 'yes' || 
                   rawStatus === 'y' ||
                   rawStatus.includes('bixiy') ||
                   rawStatus === '1' ||
                   rawStatus === 'ok' ||
                   rawStatus === 'true';
        } else {
          // If no column is mapped, they are unpaid (overdue) by default so they can be reminded!
          isPaid = false;
        }

        return {
          id: `cust-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
          name: resolvedName,
          phone: phoneResult.formatted,
          rawPhone: rawPhone,
          dueDateRaw: rawDueDate || '1',
          dueDay: resolvedDueDay,
          amount: isNaN(rawAmount as number) ? undefined : rawAmount,
          status: isPaid ? 'paid' : 'overdue',
          reminderCountThisMonth: 0,
        };
      });

      // Filter out records without phone values to avoid importing garbage
      const validCustomers = parsedCustomers.filter(c => c.rawPhone.replace(/\s+/g, '').length > 0);

      if (validCustomers.length === 0) {
        throw new Error(lang === 'so' ? 'Ma jiro macaamiil leh taleefanno sax ah oo ku jira faylka kan.' : 'No customers with valid phone numbers found.');
      }

      onDataImported(validCustomers, detectedMonthNum || undefined, sourceFileName);
      setSuccessMsg(t.successImportMessage.replace('{}', String(validCustomers.length)));
      setExcelData(null); // Reset mapping screen
      setDetectedMonthNum(null);
    } catch (err: any) {
      setError(err?.message || (lang === 'so' ? 'Cillad ayaa ku dhacday habaynta macaamiisha.' : 'Error processing spreadsheet rows.'));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm mb-8">
      <div className="flex items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-500" />
            {t.importSectionTitle}
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            {t.importSectionDesc}
          </p>
        </div>
        {currentCustomersCount > 0 && (
          <span className="bg-slate-50 text-slate-600 border border-slate-200 text-xs px-2.5 py-1 rounded-lg">
            {lang === 'so' ? 'Hada ku jira:' : 'Current count:'} <strong>{currentCustomersCount}</strong> {lang === 'so' ? 'macaamiil' : 'customers'}
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl p-3 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl p-3 text-xs flex items-start gap-2.5">
          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div>{successMsg}</div>
        </div>
      )}

      {!excelData ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
            dragActive
              ? 'border-blue-500 bg-blue-50/40'
              : 'border-slate-200 hover:border-slate-350 hover:bg-slate-50/40 hover:border-slate-300'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleChange}
            className="hidden"
          />

          {isProcessing ? (
            <div className="flex flex-col items-center gap-3">
              <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-700">{lang === 'so' ? 'La akhrinayaa Faylka Excel...' : 'Reading Excel file...'}</p>
            </div>
          ) : (
            <>
              <div className="bg-blue-50 text-blue-600 p-3 rounded-full mb-3.5">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                {t.dragDropText}
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
                {t.selectExcelFile}
              </p>
            </>
          )}
        </div>
      ) : (
        /* Column Mapping Screen when Excel read is successful */
        <div className="bg-slate-50/50 rounded-xl p-5 border border-slate-100">
          <div className="bg-blue-50 text-blue-800 text-xs px-3 py-2 rounded-lg flex items-center gap-2 mb-4">
            <Info className="w-4 h-4 text-blue-500 shrink-0" />
            <span>{lang === 'so' ? 'Faylkii si fiican ayaa loo akhriyey! Fadlan hubi in tiirarku ay u dhigmaan xogta saxda ah.' : 'File parsed successfully! Map your columns below:'}</span>
          </div>

          {detectedMonthNum && (
            <div className="bg-amber-50 text-amber-900 border border-amber-200 text-xs px-3 py-2.5 rounded-lg flex items-center gap-2 mb-5 font-bold">
              <Calendar className="w-4.5 h-4.5 text-amber-600 shrink-0" />
              <span>
                {lang === 'so' ? 'Bisha lagu aqoonsaday xaashida Excel:' : 'Detected cycles month:'} <strong className="text-amber-805 text-amber-700 uppercase text-xs">
                  {['Janaayo', 'Febraayo', 'Marso', 'Abriil', 'Maajo', 'Juun', 'Luulyo', 'Agoosto', 'Sabtembar', 'Oktoobar', 'Nofembar', 'Diseembar'][detectedMonthNum - 1]
                } {lang === 'so' ? `(Bisha ${detectedMonthNum}-aad)` : `(Month ${detectedMonthNum})`}
                </strong> 📅
              </span>
            </div>
          )}

          <h3 className="text-sm font-bold text-slate-800 mb-3.5 tracking-tight uppercase text-xs">
            {t.columnMappingTitle}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 mb-5">
            {/* Name mapping */}
            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                {t.columnCustomerName}
              </label>
              <select
                value={mappings.name}
                onChange={(e) => handleMappingChange('name', e.target.value)}
                className="w-full text-xs font-sans border border-slate-200 rounded p-1.5 bg-slate-50 outline-none text-slate-800 focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- {lang === 'so' ? 'Dooro' : 'Select'} --</option>
                {headers.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>

            {/* Phone mapping */}
            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1.5">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                {t.columnCustomerPhone}
              </label>
              <select
                value={mappings.phone}
                onChange={(e) => handleMappingChange('phone', e.target.value)}
                className="w-full text-xs font-sans border border-slate-200 rounded p-1.5 bg-slate-50 outline-none text-slate-800 focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- {lang === 'so' ? 'Dooro' : 'Select'} --</option>
                {headers.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>

            {/* Due date mapping */}
            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {t.columnCustomerDueDay}
              </label>
              <select
                value={mappings.dueDate}
                onChange={(e) => handleMappingChange('dueDate', e.target.value)}
                className="w-full text-xs font-sans border border-slate-200 rounded p-1.5 bg-slate-50 outline-none text-slate-800 focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- {lang === 'so' ? 'Ma jiro (Qof kasta 1-da bisha)' : 'None (1st of month fallback)'} --</option>
                {headers.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>

            {/* Amount mapping */}
            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1.5">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                {t.columnCustomerAmount}
              </label>
              <select
                value={mappings.amount}
                onChange={(e) => handleMappingChange('amount', e.target.value)}
                className="w-full text-xs font-sans border border-slate-200 rounded p-1.5 bg-slate-50 outline-none text-slate-800 focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- {lang === 'so' ? 'Ma jiro (Doorasho)' : 'Optional'} --</option>
                {headers.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>

            {/* Paid status mapping */}
            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-slate-400" />
                {t.columnCustomerStatus}
              </label>
              <select
                value={mappings.status}
                onChange={(e) => handleMappingChange('status', e.target.value)}
                className="w-full text-xs font-sans border border-slate-200 rounded p-1.5 bg-slate-50 outline-none text-slate-800 focus:border-blue-500 focus:bg-white"
              >
                <option value="">-- {lang === 'so' ? 'Ma jiro (Dhammaan waa unpaid)' : 'None (all unpaid)'} --</option>
                {headers.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex border-t border-slate-200 pt-4 justify-between items-center">
            <span className="text-xs text-slate-500">
              {lang === 'so' ? `Safarka: ${excelData.length} xariiqood` : `${excelData.length} spreadsheet rows detected`}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setExcelData(null)}
                className="bg-white border border-slate-200 text-slate-600 rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={processImport}
                className="bg-blue-600 text-white rounded-lg px-4 py-1.5 text-xs font-semibold hover:bg-blue-700 hover:shadow-md transition-all flex items-center gap-1.5"
              >
                {t.importBtn} ({excelData.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
