import React, { useState } from 'react';
import { Folder, FileSpreadsheet, Plus, Edit2, Trash2, Check, X, Layers } from 'lucide-react';
import { ExcelDocument } from '../types';
import { translations, Language } from '../translations';

interface FileManagerProps {
  documents: ExcelDocument[];
  activeDocId: string;
  onSelectDocument: (id: string) => void;
  onRenameDocument: (id: string, newName: string) => void;
  onDeleteDocument: (id: string) => void;
  onCreateBlankDocument: (name: string) => void;
  lang: Language;
}

export default function FileManager({
  documents,
  activeDocId,
  onSelectDocument,
  onRenameDocument,
  onDeleteDocument,
  onCreateBlankDocument,
  lang
}: FileManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [newDocName, setNewDocName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const t = translations[lang];

  const startRename = (doc: ExcelDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(doc.id);
    setEditName(doc.name);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editName.trim()) {
      onRenameDocument(id, editName.trim());
    }
    setEditingId(null);
  };

  const cancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleCreateDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDocName.trim()) {
      onCreateBlankDocument(newDocName.trim());
      setNewDocName('');
      setShowCreateForm(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-150 p-6 shadow-sm mb-6 animate-fade-in" id="file-manager-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            {t.filesHeader}
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            {lang === 'so' 
              ? 'Dukhumiintiyo kala duwan ku hayso halkan, si toos ah u kala beddel adigoon xogta iskaga dhex khasin.' 
              : 'Keep multiple files here, easily switch between them without mixing data.'}
          </p>
        </div>

        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl py-2 px-3.5 flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.createBlankFileBtn}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateDocument} className="mt-4 bg-slate-55 shadow-sm rounded-xl p-4 border border-blue-105 bg-blue-50/30 flex gap-2 items-center animate-fade-in">
          <input
            type="text"
            required
            placeholder={t.blankFilePlaceholder}
            value={newDocName}
            onChange={(e) => setNewDocName(e.target.value)}
            className="bg-white border border-slate-200 text-xs rounded-lg py-2 px-3 focus:outline-blue-500 w-full max-w-sm font-semibold"
          />
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg py-2 px-4 transition-colors cursor-pointer whitespace-nowrap"
          >
            {lang === 'so' ? 'Kaydi' : 'Create'}
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm(false)}
            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg py-2 px-3 transition-colors cursor-pointer"
          >
            {t.cancelBtn}
          </button>
        </form>
      )}

      {/* Grid of Documents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 mt-4">
        {documents.map((doc) => {
          const isActive = doc.id === activeDocId;
          const isEditing = editingId === doc.id;
          const customerCount = doc.customers?.length || 0;

          return (
            <div
              key={doc.id}
              onClick={() => !isEditing && onSelectDocument(doc.id)}
              className={`relative rounded-xl border border-solid p-3.5 flex flex-col justify-between transition-all select-none group h-28 ${
                isActive
                  ? 'bg-blue-600/5 text-blue-900 border-blue-600 shadow-sm ring-1 ring-blue-600/30'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-slate-350 hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="flex gap-2 items-start w-full">
                  <div className={`p-1.5 rounded-lg shrink-0 ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <FileSpreadsheet className="w-4 h-4 animate-pulse-slow" />
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1 w-full" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="border border-blue-450 border-blue-400 bg-white rounded p-1 text-xs w-full max-w-[120px] font-semibold text-slate-800"
                        autoFocus
                      />
                      <button
                        onClick={(e) => handleSaveRename(doc.id, e)}
                        className="p-1 bg-emerald-500 text-white rounded hover:bg-emerald-650"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={cancelRename}
                        className="p-1 bg-slate-200 text-slate-600 rounded hover:bg-slate-300"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-hidden">
                      <span className="font-extrabold text-[12.5px] line-clamp-1 break-all tracking-tight leading-snug">
                        {doc.name}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {lang === 'so' ? 'Bisha' : 'Month'}: {doc.month || (new Date().getMonth() + 1)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between mt-2.5 border-t border-slate-100/60 pt-2 shrink-0">
                <span className="text-[11px] font-bold text-slate-500 font-mono">
                  {customerCount} {lang === 'so' ? (customerCount === 1 ? 'Macmiil' : 'Macaamiil') : (customerCount === 1 ? 'Customer' : 'Customers')}
                </span>

                {/* File Operation Actions */}
                {!isEditing && (
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {deletingId === doc.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 rounded-lg p-1 animate-fade-in">
                        <span className="text-[10px] font-extrabold text-rose-700 px-1">{lang === 'so' ? 'Hubtaa?' : 'Sure?'}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDocument(doc.id);
                            setDeletingId(null);
                          }}
                          className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[9px] rounded px-1.5 py-0.5 cursor-pointer transition-colors"
                          title="Haa"
                        >
                          {lang === 'so' ? 'Haa' : 'Yes'}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(null);
                          }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-[9px] rounded px-1.5 py-0.5 cursor-pointer transition-colors"
                          title="Ka laabo"
                        >
                          {lang === 'so' ? 'Maya' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={(e) => startRename(doc, e)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                          title={t.renameFileTitle}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {documents.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingId(doc.id);
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Tirtir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
