/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileText, Save, RotateCcw, AlertCircle, Sparkles } from 'lucide-react';
import { Customer } from '../types';
import { buildMessage } from '../utils';
import { translations, Language } from '../translations';

interface MessageTemplateEditorProps {
  template: string;
  onSaveTemplate: (newTemplate: string) => void;
  lang: Language;
}

const DEFAULT_SMS = `Macmiil waxa la gaadhey waqtigii lacag bixintaada , fadlan si degdeg ah u bixi qarashkaaga. mahadsanid fariintan waxay kaaga timid shirkadda internetka ee Bluekom company`;

export default function MessageTemplateEditor({ template, onSaveTemplate, lang }: MessageTemplateEditorProps) {
  const [draft, setDraft] = useState(template);
  const [feedback, setFeedback] = useState<string | null>(null);

  const t = translations[lang];

  const handleSave = () => {
    onSaveTemplate(draft);
    setFeedback(lang === 'so' ? 'Fariinta xasuusinta si guul leh ayaa loo kaydiyey! 💾' : 'Reminder message template saved successfully! 💾');
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleReset = () => {
    if (confirm(lang === 'so' ? 'Ma hubtaa inaad rabto inaad fariinta dib ugu celiso tii caadiga ahayd?' : 'Are you sure you want to revert to the default template?')) {
      setDraft(DEFAULT_SMS);
      onSaveTemplate(DEFAULT_SMS);
      setFeedback(lang === 'so' ? 'Fariinta dib ayaa loogu celiyey middii caadiga ahayd.' : 'Reverted to default template successfully.');
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  // Mock template preview client
  const mockCustomer: Customer = {
    id: 'demo-1',
    name: 'Maxamed Axmed',
    phone: '+252634445555',
    rawPhone: '0634445555',
    dueDateRaw: '25',
    dueDay: 25,
    amount: 25,
    status: 'overdue',
    reminderCountThisMonth: 1,
  };

  const renderedPreview = buildMessage(draft, mockCustomer);

  const insertVariable = (variable: string) => {
    setDraft(prev => prev + ' ' + variable);
  };

  const variableButtons = [
    { label: lang === 'so' ? 'Magaca Macmiilka' : 'Customer Name', code: '{name}' },
    { label: lang === 'so' ? 'Maalinta Biilka' : 'Due Day', code: '{day}' },
    { label: lang === 'so' ? 'Qadarka Lacagta' : 'Amount', code: '{amount}' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm mb-8">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-500" />
            {t.templateEditorTitle}
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            {t.templateEditorDesc}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Editor form */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-xs font-semibold text-slate-600">
              {t.templateLabel}
            </label>
            <div className="flex gap-1.5">
              {variableButtons.map((btn, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => insertVariable(btn.code)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-1 rounded border border-slate-200 transition-colors cursor-pointer"
                  title={`Geli ${btn.label}`}
                >
                  +{btn.code}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={5}
            className="w-full text-sm border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 outline-none text-slate-800 font-sans"
            placeholder={lang === 'so' ? 'Geli qoraalka xasuusinta...' : 'Type message body context...'}
          />

          <div className="flex justify-between items-center mt-3">
            <span className="text-[10px] text-slate-400">
              {lang === 'so' ? `Cabbirka fariinta: ${draft.length} xaraf.` : `Message size: ${draft.length} characters.`}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.resetDefaultsBtn}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="bg-blue-600 text-white hover:bg-blue-700 text-xs px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-all font-semibold shadow-sm cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {t.saveTemplateBtn}
              </button>
            </div>
          </div>
          
          {feedback && (
            <div className="mt-3 bg-blue-50 border border-blue-200 text-blue-700 text-xs p-2.5 rounded-lg">
              {feedback}
            </div>
          )}
        </div>

        {/* Live Preview panel */}
        <div className="border border-slate-200/80 rounded-xl bg-slate-50/50 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-150 pb-2 mb-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
                {lang === 'so' ? 'Hordhaca Xasuusinta (Sida ay u bixi doonto)' : 'Reminder Message Preview'}
              </span>
              <span className="text-[10px] bg-slate-200 text-slate-600 font-semibold px-2 py-0.5 rounded-md">
                WhatsApp Preview
              </span>
            </div>
            
            <div className="relative bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5 text-slate-800 text-sm shadow-sm max-w-sm ml-auto mr-auto my-2 rounded-tr-none">
              <div className="text-[11px] font-bold text-emerald-600 mb-0.5 block">Bluekom Internet</div>
              <p className="whitespace-pre-line text-slate-750 leading-relaxed text-xs">
                {renderedPreview || "Fadlan qor template si aad halkan uga aragto."}
              </p>
              <div className="text-[9px] text-right text-slate-400 mt-1 block font-mono">
                {lang === 'so' ? 'Maanta ku bixi doona' : 'Will deliver today'}
              </div>
            </div>
          </div>

          <div className="bg-slate-100/70 rounded-lg p-3 text-[11px] text-slate-500 leading-normal flex items-start gap-2 border border-slate-200 mt-3">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              {lang === 'so' 
                ? `Hordhacani wuxuu muujinayaa fariinta ku tegi doonta magaca ${mockCustomer.name} oo leh lambarkiisa telefoon iyo qadarka 25 USD haddii tiirka lacagta la soo shubay.`
                : `This mockup dynamic view represents what simulated customer raw data (${mockCustomer.name}, $25usd) receives instantly from dispatch.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
