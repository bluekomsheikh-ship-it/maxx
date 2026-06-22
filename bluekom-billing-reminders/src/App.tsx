/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Wifi, Phone, Calendar, Download, RefreshCw, AlertTriangle, CheckCircle, 
  Trash2, Plus, LogOut, Copy, ExternalLink, HelpCircle, FileText, Info, X,
  MessageSquare, Smartphone
} from 'lucide-react';

import { Customer, NotificationLog, AppSettings, ExcelDocument } from './types';
import { formatSomalilandPhone, buildMessage, getCustomerStatus } from './utils';

// Import our modular custom components
import BrandHeader from './components/BrandHeader';
import StatsOverview from './components/StatsOverview';
import ExcelImporter from './components/ExcelImporter';
import MessageTemplateEditor from './components/MessageTemplateEditor';
import CustomerList from './components/CustomerList';
import BulkReminderQueue from './components/BulkReminderQueue';
import FileManager from './components/FileManager';

// Import Firebase Authentication and custom Firestore helpers
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { 
  auth, 
  getUserProfile, 
  getUserSettings, 
  saveUserSettings, 
  getUserDocuments, 
  saveUserDocument, 
  deleteUserDocument, 
  getUserLogs, 
  saveUserLog, 
  UserProfile 
} from './lib/firebase';
import AuthScreen from './components/AuthScreen';

const LOCAL_STORAGE_KEY_CUSTOMERS = 'bluekom_billing_customers';
const LOCAL_STORAGE_KEY_DOCUMENTS = 'bluekom_billing_documents';
const LOCAL_STORAGE_KEY_ACTIVE_DOC_ID = 'bluekom_billing_active_doc_id';
const LOCAL_STORAGE_KEY_LOGS = 'bluekom_billing_logs';
const LOCAL_STORAGE_KEY_TEMPLATE = 'bluekom_billing_template';
const LOCAL_STORAGE_KEY_SETTINGS = 'bluekom_billing_settings';

const DEFAULT_SMS_TEMPLATE = `Macmiil waxa la gaadhey waqtigii lacag bixintaada , fadlan si degdeg ah u bixi qarashkaaga. mahadsanid fariintan waxay kaaga timid shirkadda internetka ee Bluekom company`;

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'demo-1',
    name: 'Cumar Cali Geedi',
    phone: '+252659001300',
    rawPhone: '0659001300',
    dueDateRaw: '20',
    dueDay: 20,
    amount: 25,
    status: 'due-today',
    reminderCountThisMonth: 0,
    notes: 'Premium customer'
  },
  {
    id: 'demo-2',
    name: 'Faadumo Axmed Jaamac',
    phone: '+252634451234',
    rawPhone: '634451234',
    dueDateRaw: '15',
    dueDay: 15,
    amount: 30,
    status: 'overdue',
    reminderCountThisMonth: 1,
    lastRemindedDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    notes: 'Reminded yesterday'
  },
  {
    id: 'demo-3',
    name: 'Yuusuf Maxamed Xasan',
    phone: '+252633334444',
    rawPhone: '0633334444',
    dueDateRaw: '22',
    dueDay: 22,
    amount: 25,
    status: 'due-soon',
    reminderCountThisMonth: 0,
  },
  {
    id: 'demo-4',
    name: 'Aamina Cige Cabdi',
    phone: '+252657788999',
    rawPhone: '0657788999',
    dueDateRaw: '10',
    dueDay: 10,
    amount: 25,
    status: 'paid',
    reminderCountThisMonth: 0,
  }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [documents, setDocuments] = useState<ExcelDocument[]>([]);
  const [activeDocId, setActiveDocId] = useState<string>('');
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [template, setTemplate] = useState(DEFAULT_SMS_TEMPLATE);
  const [settings, setSettings] = useState<AppSettings>({
    companyName: 'Bluekom Internet',
    companyPhone: '+252659001300',
    reminderMessageTemplate: DEFAULT_SMS_TEMPLATE,
    dueSoonThresholdDays: 3
  });

  // Derived state: active document and its customer list
  const activeDoc = documents.find(doc => doc.id === activeDocId) || documents[0];
  const customers = activeDoc ? activeDoc.customers : [];

  // Extract user's first name, filtering out generic Somali prefixes like "Macmiil", "Macaamiil", etc.
  const userFirstName = (() => {
    if (!currentUser?.name) return 'Customer';
    const parts = currentUser.name.trim().split(/\s+/);
    const filtered = parts.filter(p => {
      const lower = p.toLowerCase();
      // Remove punctuation like comma or colon if any
      const cleaned = lower.replace(/[.,:;]/g, '');
      return (
        cleaned !== 'macmiil' &&
        cleaned !== 'macamiil' &&
        cleaned !== 'macaamiil' &&
        cleaned !== 'macaamil' &&
        cleaned !== 'macaamiisha' &&
        cleaned !== 'customer'
      );
    });
    return filtered.length > 0 ? filtered[0] : parts[0];
  })();

  // Simulation parameters for date checks
  const [simulatedDay, setSimulatedDay] = useState<number>(new Date().getDate());
  const [simulatedMonth, setSimulatedMonth] = useState<number>(new Date().getMonth() + 1); // 1-12
  const [showIframeModal, setShowIframeModal] = useState(false);
  const [activeDispatchCustomer, setActiveDispatchCustomer] = useState<Customer | null>(null);
  const [dispatchUrl, setDispatchUrl] = useState('');
  const [dispatchSmsUrl, setDispatchSmsUrl] = useState('');
  const [dispatchSmsIosUrl, setDispatchSmsIosUrl] = useState('');
  const [triggeredChannel, setTriggeredChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [copyFeedback, setCopyFeedback] = useState(false);

  // 1. Listen to Authentication State and Load Scoped Database Info
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      if (firebaseUser) {
        // Fetch user profile from Firestore with separate try-catch
        let profile: UserProfile | null = null;
        try {
          profile = await getUserProfile(firebaseUser.uid);
        } catch (err) {
          console.error('Error fetching user profile from Firestore:', err);
        }

        if (!profile) {
          // Profile fallback if it doesn't exist yet for some reason
          profile = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bluekom User',
            phone: firebaseUser.phoneNumber || '+252659001300',
            email: firebaseUser.email || '',
            createdAt: new Date().toISOString()
          };
        }
        
        // Always set the currentUser first so they can bypass the auth screen immediately!
        setCurrentUser(profile);

        // Get template and settings from Firestore with separate try-catch
        let dbSettings: AppSettings = {
          companyName: 'Bluekom Internet',
          companyPhone: profile.phone,
          reminderMessageTemplate: DEFAULT_SMS_TEMPLATE,
          dueSoonThresholdDays: 3,
          language: 'en'
        };

        try {
          const fetched = await getUserSettings(firebaseUser.uid, dbSettings);
          dbSettings = fetched;
        } catch (err) {
          console.error('Error fetching settings from Firestore, using local fallback:', err);
          const cached = localStorage.getItem(`local_settings_${firebaseUser.uid}`);
          if (cached) {
            try { dbSettings = JSON.parse(cached); } catch(_) {}
          }
        }
        setSettings(dbSettings);
        setTemplate(dbSettings.reminderMessageTemplate);

        // Get documents with separate try-catch
        let dbDocs: ExcelDocument[] = [];
        try {
          dbDocs = await getUserDocuments(firebaseUser.uid);
        } catch (err) {
          console.error('Error fetching documents from Firestore:', err);
          const cached = localStorage.getItem(`local_documents_${firebaseUser.uid}`);
          if (cached) {
            try { dbDocs = JSON.parse(cached); } catch(_) {}
          }
        }

        // Step 1: Check and migrate legacy single-sheet client lists if any exist in local storage
        try {
          const oldCustomersStr = localStorage.getItem('bluekom_billing_customers');
          if (oldCustomersStr) {
            const parsedCusts = JSON.parse(oldCustomersStr) as Customer[];
            if (Array.isArray(parsedCusts) && parsedCusts.length > 0) {
              const legacyDoc: ExcelDocument = {
                id: 'legacy-migrated-' + Date.now(),
                name: 'Xogtii Hore (Migrated)',
                customers: parsedCusts,
                importedAt: new Date().toISOString(),
                month: new Date().getMonth() + 1
              };
              await saveUserDocument(firebaseUser.uid, legacyDoc);
              dbDocs.push(legacyDoc);
              localStorage.removeItem('bluekom_billing_customers');
            }
          }
        } catch (e) {
          console.error('Error migrating legacy customers:', e);
        }

        // Step 2: Dynamically detect and migrate ALL possible multi-sheet local storage files
        try {
          const keysToMigrate = Object.keys(localStorage).filter(key => 
            key === 'bluekom_billing_documents' || 
            key === 'bluekom_excel_billing_docs' ||
            key.startsWith('local_documents_')
          );

          let didMigrateAny = false;
          for (const key of keysToMigrate) {
            const val = localStorage.getItem(key);
            if (!val) continue;

            try {
              const localDocs = JSON.parse(val) as ExcelDocument[];
              if (Array.isArray(localDocs) && localDocs.length > 0) {
                for (const d of localDocs) {
                  if (!d.customers || d.customers.length === 0) continue;
                  
                  // Skip exactly unmodified initial empty files to prevent clutter
                  const isExactlyDemo = d.id.includes('demo') && d.customers.length === 4 && d.customers[0].name === 'Cumar Cali Geedi';
                  const existsInCloud = dbDocs.some(fd => fd.id === d.id || fd.name === d.name);

                  if (!existsInCloud && !isExactlyDemo) {
                    await saveUserDocument(firebaseUser.uid, {
                      ...d,
                      id: d.id.startsWith('demo') || d.id.startsWith('initial-demo') ? `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}` : d.id
                    });
                    didMigrateAny = true;
                  }
                }
                // Clear state key once migrated to prevent duplicates
                localStorage.removeItem(key);
              }
            } catch (e) {
              console.error(`Error merging local database key ${key}:`, e);
            }
          }

          if (didMigrateAny) {
            dbDocs = await getUserDocuments(firebaseUser.uid);
          }
        } catch (err) {
          console.error('Error executing all-encompassing migration:', err);
        }

        // If still empty, seed with initial demo data so the user has examples
        if (dbDocs.length === 0) {
          const initialDemoDoc: ExcelDocument = {
            id: 'initial-demo-' + firebaseUser.uid,
            name: 'Liis-Tijaabo ah (Demo)',
            customers: INITIAL_CUSTOMERS,
            importedAt: new Date().toISOString(),
            month: new Date().getMonth() + 1
          };
          try {
            await saveUserDocument(firebaseUser.uid, initialDemoDoc);
          } catch (e) {
            console.error('Failed to save default demo doc to Firestore:', e);
          }
          dbDocs = [initialDemoDoc];
        }

        setDocuments(dbDocs);
        
        const storedActiveId = localStorage.getItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID);
        if (storedActiveId && dbDocs.some(d => d.id === storedActiveId)) {
          setActiveDocId(storedActiveId);
        } else if (dbDocs.length > 0) {
          setActiveDocId(dbDocs[0].id);
        }

        // Get logs with separate try-catch
        let dbLogs: NotificationLog[] = [];
        try {
          dbLogs = await getUserLogs(firebaseUser.uid);
        } catch (err) {
          console.error('Error fetching logs from Firestore:', err);
          const cached = localStorage.getItem(`local_logs_${firebaseUser.uid}`);
          if (cached) {
            try { dbLogs = JSON.parse(cached); } catch(_) {}
          }
        }
        setLogs(dbLogs);

      } else {
        // Firebase Auth is null. Check if they were logged in with local sandbox profile!
        const savedLocal = localStorage.getItem('bluekom_last_active_local_profile_std');
        if (savedLocal) {
          try {
            const localProfile = JSON.parse(savedLocal) as UserProfile;
            setCurrentUser(localProfile);
            
            // Get local settings
            let dbSettings: AppSettings = {
              companyName: 'Bluekom Internet',
              companyPhone: localProfile.phone,
              reminderMessageTemplate: DEFAULT_SMS_TEMPLATE,
              dueSoonThresholdDays: 3,
              language: 'en'
            };
            const cachedSetStr = localStorage.getItem(`local_settings_${localProfile.uid}`);
            if (cachedSetStr) {
              try { dbSettings = JSON.parse(cachedSetStr); } catch(_) {}
            }
            setSettings(dbSettings);
            setTemplate(dbSettings.reminderMessageTemplate);

            // Get local documents
            let dbDocs: ExcelDocument[] = [];
            const cachedDocsStr = localStorage.getItem(`local_documents_${localProfile.uid}`);
            if (cachedDocsStr) {
              try { dbDocs = JSON.parse(cachedDocsStr); } catch(_) {}
            }
            setDocuments(dbDocs);
            
            const storedActiveId = localStorage.getItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID);
            if (storedActiveId && dbDocs.some(d => d.id === storedActiveId)) {
              setActiveDocId(storedActiveId);
            } else if (dbDocs.length > 0) {
              setActiveDocId(dbDocs[0].id);
            }

            // Get logs
            let dbLogs: NotificationLog[] = [];
            const cachedLogsStr = localStorage.getItem(`local_logs_${localProfile.uid}`);
            if (cachedLogsStr) {
              try { dbLogs = JSON.parse(cachedLogsStr); } catch(_) {}
            }
            setLogs(dbLogs);

          } catch (_) {
            setCurrentUser(null);
            setDocuments([]);
            setActiveDocId('');
            setLogs([]);
          }
        } else {
          setCurrentUser(null);
          setDocuments([]);
          setActiveDocId('');
          setLogs([]);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sync simulatedMonth when active document changes
  useEffect(() => {
    if (activeDoc) {
      setSimulatedMonth(activeDoc.month || new Date().getMonth() + 1);
    }
  }, [activeDocId]);

  // Helper to save customer updates specifically inside the active document
  const saveCustomersToActiveDoc = async (updatedCustomers: Customer[], optMonth?: number) => {
    if (!currentUser) return;

    const targetDoc = documents.find(doc => doc.id === activeDocId) || documents[0];
    if (!targetDoc) return;

    const updatedDoc: ExcelDocument = {
      ...targetDoc,
      customers: updatedCustomers,
      month: optMonth !== undefined ? optMonth : targetDoc.month
    };

    setDocuments(prevDocs => 
      prevDocs.map(doc => doc.id === targetDoc.id ? updatedDoc : doc)
    );

    try {
      await saveUserDocument(currentUser.uid, updatedDoc);
    } catch (err) {
      console.error('Error saving document updates to Firestore:', err);
    }
  };

  // 2. Automated status synchronization upon load or state changes
  useEffect(() => {
    if (customers.length === 0) return;

    const fakeCurrentDate = new Date();
    // Override the day of month with simulated value
    fakeCurrentDate.setDate(simulatedDay);
    fakeCurrentDate.setMonth(simulatedMonth - 1);

    const updated = customers.map(c => {
      // Retain manual paid override states for the month
      const isPaidOverride = c.status === 'paid';
      const recalculatedStatus = getCustomerStatus(c.dueDay, isPaidOverride, fakeCurrentDate, settings.dueSoonThresholdDays);
      
      if (c.status !== recalculatedStatus) {
        return { ...c, status: recalculatedStatus };
      }
      return c;
    });

    // Check if deep change happened before setting state to avoid potential renders loops
    const hasChanges = updated.some((c, i) => c.status !== customers[i].status);
    if (hasChanges) {
      saveCustomersToActiveDoc(updated);
    }
  }, [simulatedDay, simulatedMonth, customers.length, settings.dueSoonThresholdDays, activeDocId]);

  const handleDataImported = async (imported: Customer[], detectedMonth?: number, fileName?: string) => {
    if (!currentUser) return;

    const defaultName = fileName ? fileName.replace(/\.[^/.]+$/, "") : `Faylka ${documents.length + 1}`;
    const newDocId = `doc-${Date.now()}`;
    const newDocMonth = detectedMonth !== undefined && detectedMonth >= 1 && detectedMonth <= 12 ? detectedMonth : (new Date().getMonth() + 1);

    const newDoc: ExcelDocument = {
      id: newDocId,
      name: defaultName,
      customers: imported,
      importedAt: new Date().toISOString(),
      month: newDocMonth
    };

    setDocuments(prev => [...prev, newDoc]);
    setActiveDocId(newDocId);
    setSimulatedMonth(newDocMonth);

    try {
      await saveUserDocument(currentUser.uid, newDoc);
    } catch (err) {
      console.error('Error saving imported document to Firestore:', err);
    }
  };

  const handleUpdateCustomer = (updatedCustomer: Customer) => {
    const updated = customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c);
    saveCustomersToActiveDoc(updated);
  };

  const handleDeleteCustomer = (id: string) => {
    const updated = customers.filter(c => c.id !== id);
    saveCustomersToActiveDoc(updated);
  };

  const handleAddCustomer = (item: Omit<Customer, 'id' | 'status' | 'reminderCountThisMonth'>) => {
    const newCust: Customer = {
      ...item,
      id: `cust-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      status: 'overdue', // Defaults to overdue/unpaid to allow reminder dispatching
      reminderCountThisMonth: 0
    };
    saveCustomersToActiveDoc([newCust, ...customers]);
  };

  // Switch between files
  const handleSelectDocument = (id: string) => {
    setActiveDocId(id);
    localStorage.setItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID, id);
  };

  // Sync active doc ID to localStorage
  useEffect(() => {
    if (activeDocId) {
      localStorage.setItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID, activeDocId);
    }
  }, [activeDocId]);

  const handleLanguageChange = async (newLang: 'en' | 'so') => {
    if (!currentUser) return;
    const updatedSettings = {
      ...settings,
      language: newLang
    };
    setSettings(updatedSettings);

    try {
      await saveUserSettings(currentUser.uid, updatedSettings);
    } catch (err) {
      console.error('Error saving language setting to Firestore:', err);
    }
  };

  // Rename a file
  const handleRenameDocument = async (id: string, newName: string) => {
    if (!currentUser) return;
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, name: newName } : d));
    
    const docToRename = documents.find(d => d.id === id);
    if (docToRename) {
      try {
        await saveUserDocument(currentUser.uid, { ...docToRename, name: newName });
      } catch (err) {
        console.error('Error renaming document in Firestore:', err);
      }
    }
  };

  // Delete a file and shift active index
  const handleDeleteDocument = async (id: string) => {
    if (!currentUser) return;
    const remaining = documents.filter(d => d.id !== id);
    setDocuments(remaining);
    
    // Determine new active document
    if (activeDocId === id) {
      const nextActiveId = remaining.length > 0 ? remaining[0].id : '';
      setActiveDocId(nextActiveId);
      localStorage.setItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID, nextActiveId);
    }

    try {
      await deleteUserDocument(id);
    } catch (err) {
      console.error('Error deleting document from Firestore:', err);
    }
  };

  // Create a blank file
  const handleCreateBlankDocument = async (name: string) => {
    if (!currentUser) return;
    const newDocId = `doc-${Date.now()}`;
    const newDoc: ExcelDocument = {
      id: newDocId,
      name: name,
      customers: [],
      importedAt: new Date().toISOString(),
      month: new Date().getMonth() + 1
    };

    setDocuments(prev => [...prev, newDoc]);
    setActiveDocId(newDocId);
    setSimulatedMonth(new Date().getMonth() + 1);

    try {
      await saveUserDocument(currentUser.uid, newDoc);
    } catch (err) {
      console.error('Error saving new blank file in Firestore:', err);
    }
  };

  const handleSaveTemplate = async (newTemplate: string) => {
    if (!currentUser) return;
    setTemplate(newTemplate);
    const updatedSettings = {
      ...settings,
      reminderMessageTemplate: newTemplate
    };
    setSettings(updatedSettings);

    try {
      await saveUserSettings(currentUser.uid, updatedSettings);
    } catch (err) {
      console.error('Error saving template in Firestore Settings:', err);
    }
  };

  // Launch WhatsApp or SMS remainder dispatch event
  const handleTriggerReminder = async (customer: Customer, preferredChannel: 'whatsapp' | 'sms' = 'whatsapp') => {
    const textMsg = buildMessage(template, customer);
    const textEncoded = encodeURIComponent(textMsg);
    // Strip "+" for WhatsApp direct web URL requirements
    const strippedPhone = customer.phone.replace('+', '');
    const finalUrl = `https://api.whatsapp.com/send?phone=${strippedPhone}&text=${textEncoded}`;
    
    // SMS URLs for both Android and iOS fallback
    const smsUrl = `sms:${customer.phone}?body=${textEncoded}`;
    const smsIos = `sms:${customer.phone}&body=${textEncoded}`;
    
    // Set active dispatch customer & trigger helper dialog with pre-calculated URLs
    setActiveDispatchCustomer(customer);
    setDispatchUrl(finalUrl);
    setDispatchSmsUrl(smsUrl);
    setDispatchSmsIosUrl(smsIos);
    setTriggeredChannel(preferredChannel);
    setShowIframeModal(true);

    const directUrl = preferredChannel === 'whatsapp' ? finalUrl : (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? smsIos : smsUrl);

    // Attempt direct redirect or window open as helper
    try {
      if (preferredChannel === 'sms') {
        window.location.href = directUrl;
      } else {
        window.open(directUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (e) {
      console.warn('Iframe blocked direct window opening, prompting manual dispatch helper window.');
    }

    // Log the event immediately to track communications history with targeted channel
    const logId = `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newLog: NotificationLog = {
      id: logId,
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      dateSent: new Date().toISOString(),
      message: textMsg,
      status: 'initiated',
      channel: preferredChannel
    };

    const newLogsList = [newLog, ...logs].slice(0, 50); // limit to 50 logs
    setLogs(newLogsList);

    try {
      if (currentUser) {
        await saveUserLog(currentUser.uid, newLog);
      }
    } catch (err) {
      console.error('Error saving reminder log to Firestore:', err);
    }

    // Update customer remanded count and date
    const updatedCustomers = customers.map(c => {
      if (c.id === customer.id) {
        return {
          ...c,
          lastRemindedDate: new Date().toISOString(),
          reminderCountThisMonth: c.reminderCountThisMonth + 1
        };
      }
      return c;
    });
    saveCustomersToActiveDoc(updatedCustomers);
  };

  const handleMarkCustomerPaid = (customer: Customer) => {
    const updated = customers.map(c => {
      if (c.id === customer.id) {
        return { ...c, status: 'paid' as const };
      }
      return c;
    });
    saveCustomersToActiveDoc(updated);
  };

  // Mass system cleanups
  const handleResetBillingMonth = () => {
    if (confirm('Ma hubtaa inaad rabto inaad bilawdo bil cusub? Tani waxay dhammaan macaamiisha ka bixin doontaa heerka "Paid" oo dib ayey ugu celin doontaa "Unpaid" si loogu diro xasuusinta cusub.')) {
      const reset = customers.map(c => ({
        ...c,
        status: 'overdue' as const, // resets to unpaid which auto-calculates status
        reminderCountThisMonth: 0,
        lastRemindedDate: undefined
      }));
      saveCustomersToActiveDoc(reset);
      alert('Si guul leh ayaa loo dib-u-habeeyey biilasha bishan cusub! 📅');
    }
  };

  const handleClearAllData = () => {
    if (confirm('DIGNIIN: Ma hubtaa inaad rabto inaad gebi ahaanba tirtirto dhammaan macaamiisha faylkan ku jira?')) {
      saveCustomersToActiveDoc([]);
      setLogs([]);
      alert('Xogtii faylkan ku jirtay waa la tirtiray.');
    }
  };

  // Export full customer JSON back for offline excel parsing or system loading backup
  const handleExportDataAsJSON = () => {
    const dataStr = JSON.stringify({ customers, template, logs }, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `Bluekom_Customers_Backup_${new Date().toISOString().substring(0, 10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  const handleSignOut = async () => {
    try {
      localStorage.removeItem('bluekom_last_active_local_profile_std');
      localStorage.removeItem(LOCAL_STORAGE_KEY_ACTIVE_DOC_ID);
      await signOut(auth);
      setCurrentUser(null);
      setDocuments([]);
      setActiveDocId('');
      setLogs([]);
    } catch (err) {
      console.error('Sign Out failed:', err);
    }
  };

  // Handle loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <div className="relative bg-gradient-to-tr from-blue-600 to-blue-500 p-6 rounded-3xl shadow-2xl animate-pulse mb-4">
          <Wifi className="w-12 h-12 text-white stroke-[2.5]" />
        </div>
        <div className="w-6 h-6 border-3 border-blue-600/20 border-t-blue-650 rounded-full animate-spin mb-3" />
        <span className="text-xs font-bold text-slate-500 tracking-wide uppercase">Soo gashaya... (Loading Billing System)</span>
      </div>
    );
  }

  // Handle unauthenticated state
  if (!currentUser) {
    return <AuthScreen onAuthSuccess={(profile) => setCurrentUser(profile)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20 font-sans antialiased selection:bg-blue-500/20">
          {/* Top User Session Banner */}
      <div className="bg-slate-900 text-slate-400 border-b border-slate-800 text-xs py-2.5 px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-2 mb-2">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="font-semibold text-slate-200">
            Welcome, <strong className="text-white font-extrabold text-[13px]">{userFirstName}</strong>
          </span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="font-mono text-slate-300 flex items-center gap-1">
            <Smartphone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            {settings.language === 'so' ? 'Nambarkaaga:' : 'Your Number:'} <strong className="text-blue-450 font-extrabold text-blue-400">{currentUser?.phone}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Language Selector Selector */}
          <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 p-1 rounded-xl">
            <button
              onClick={() => handleLanguageChange('en')}
              className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase transition-all cursor-pointer ${
                (settings.language || 'en') === 'en'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="English Interface"
            >
              EN
            </button>
            <button
              onClick={() => handleLanguageChange('so')}
              className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase transition-all cursor-pointer ${
                settings.language === 'so'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Somali Interface (Af-Soomaali)"
            >
              SO
            </button>
          </div>

          <button
            id="btn-signout"
            onClick={handleSignOut}
            className="hover:text-rose-350 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/20 px-3 py-1 rounded-lg text-[11px] font-bold text-rose-400 cursor-pointer flex items-center gap-1.5 transition-all animate-fade-in"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{settings.language === 'so' ? 'Ka bixi (Sign Out)' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
      
      {/* Brand Header */}
      <div className="max-w-7xl mx-auto px-4 pt-6">
        <BrandHeader companyPhone={settings.companyPhone} lang={settings.language || 'en'} />

        {/* Instructions Panel */}
        <section className="bg-white rounded-2xl border border-slate-150 p-5 shadow-sm mb-6 flex flex-col md:flex-row gap-5 items-start justify-between font-sans">
          <div className="flex gap-3 items-start">
            <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl border border-emerald-100 shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight leading-snug">
                {settings.language === 'so' 
                  ? 'Habka loo diro fariimaha xasuusinta macaamiisha (Somaliland Reminders System)' 
                  : 'Somaliland Billing Reminders Instruction Flow'}
              </h3>
              <p className="text-slate-500 text-xs mt-1 leading-normal max-w-3xl font-medium">
                1. <strong>{settings.language === 'so' ? 'Soo rar Excel' : 'Upload Excel'}:</strong> {settings.language === 'so' ? 'ku shub faylkaaga Excel (Macaamil, Taleefoon, iyo Maalin kasta) qeybta hoose.' : 'Upload your customer billing sheet (Name, Phone, Day) below.'}<br />
                2. <strong>{settings.language === 'so' ? 'Hagaaji Fariinta' : 'Customize Template'}:</strong> {settings.language === 'so' ? 'ku habayso qoraalka af-soomaaliga ah template editor.' : 'Rewrite the text template configuration in Somali to fit your brand.'}<br />
                3. <strong>{settings.language === 'so' ? 'Sii daa' : 'Dispatch Reminders'}:</strong> {settings.language === 'so' ? 'Guji "U dir WhatsApp" si uu nidaamku kuu caawiyo. Macmiil kasta oo bixiya, guji tabtiisa "Paid ✓".' : 'Click "WhatsApp" link helpers inside bulk queue, then mark Paid.'}
              </p>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap text-right self-stretch md:self-auto justify-end">
            <button
              onClick={handleExportDataAsJSON}
              className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Backup complete database to JSON"
            >
              <Download className="w-3.5 h-3.5" />
              {settings.language === 'so' ? 'Backup Xogta' : 'Backup JSON'}
            </button>
            <button
              onClick={handleResetBillingMonth}
              className="bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Start a new month's billing cycle"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {settings.language === 'so' ? 'Reset Bisha Cusub' : 'Start New Month'}
            </button>
          </div>
        </section>

        {/* File Manager Component */}
        <FileManager
          documents={documents}
          activeDocId={activeDocId}
          onSelectDocument={handleSelectDocument}
          onRenameDocument={handleRenameDocument}
          onDeleteDocument={handleDeleteDocument}
          onCreateBlankDocument={handleCreateBlankDocument}
          lang={settings.language || 'en'}
        />

        {/* Date Simulation Bar */}
        <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 px-4 flex flex-wrap gap-4 items-center justify-between mb-8">
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-blue-500" />
            <span className="font-bold text-slate-700">
              {settings.language === 'so' ? 'Tijaabinta Taariikhda (Simulated Date):' : 'Date Simulation Calendar (Offline Tester):'}
            </span>
            <span className="bg-blue-600 text-white font-bold px-2 py-0.5 rounded text-[11px] font-mono">
              {settings.language === 'so' ? `Bisha ${simulatedMonth}, Maalinta ${simulatedDay}` : `Month ${simulatedMonth}, Day ${simulatedDay}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-[11px] font-semibold text-slate-500">
              {settings.language === 'so' ? 'Tijaabi maalin ka duwan maanta:' : 'Drag to simulate different day of month:'}
            </label>
            <input
              type="range"
              min="1"
              max="31"
              value={simulatedDay}
              onChange={(e) => setSimulatedDay(parseInt(e.target.value, 10))}
              className="w-40 accent-blue-600"
            />
            <span className="text-xs font-bold font-mono text-blue-600 bg-white border border-blue-150 px-2 py-0.5 rounded">
              {simulatedDay} {settings.language === 'so' ? 'da bisha' : 'th day'}
            </span>
          </div>
        </div>

        {/* Dynamic reminder statistics cards */}
        <StatsOverview customers={customers} lang={settings.language || 'en'} />

        {/* Smart Queue for bulk reminding */}
        <BulkReminderQueue
          customers={customers}
          template={template}
          onTriggerReminder={handleTriggerReminder}
          onMarkPaid={handleMarkCustomerPaid}
          lang={settings.language || 'en'}
          simulatedDay={simulatedDay}
          simulatedMonth={simulatedMonth}
        />

        {/* Message Template Editor */}
        <MessageTemplateEditor
          template={template}
          onSaveTemplate={handleSaveTemplate}
          lang={settings.language || 'en'}
        />

        {/* Excel customer importer */}
        <ExcelImporter
          onDataImported={handleDataImported}
          currentCustomersCount={customers.length}
          lang={settings.language || 'en'}
        />

        {/* Customer Base Management & Logs */}
        <CustomerList
          customers={customers}
          template={template}
          onAddCustomer={handleAddCustomer}
          onUpdateCustomer={handleUpdateCustomer}
          onDeleteCustomer={handleDeleteCustomer}
          onTriggerReminder={handleTriggerReminder}
          lang={settings.language || 'en'}
          simulatedDay={simulatedDay}
          simulatedMonth={simulatedMonth}
        />

        {/* Logs visualizer */}
        {logs.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm mt-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Taariikhda Xasuusinta (Reminder Logs History)
              </h3>
              <button 
                onClick={() => { if(confirm('Ma tirtirtaa dhammaan liiska logs-ka?')) setLogs([]); }}
                className="text-[11px] text-slate-400 hover:text-red-500 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear logs
              </button>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {logs.map((log, index) => (
                <div key={log.id || index} className="flex justify-between items-start text-xs border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <span>{log.customerName}</span>
                      <span className="text-[10px] text-slate-400 font-normal">({log.phone})</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 italic line-clamp-1">{log.message}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-mono text-slate-400 block">
                      {new Date(log.dateSent).toLocaleTimeString()}
                    </span>
                    <span className="text-[9px] bg-emerald-50 text-emerald-600 font-bold px-1.5 py-0.2 rounded border border-emerald-100 mt-0.5 inline-block">
                      WhatsApp Opened
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Danger zone / clear configs */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={handleClearAllData}
            disabled={customers.length === 0}
            className="text-xs font-bold text-rose-500 hover:text-rose-700 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-slate-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Tirtir canbeeryada (Clear Database)
          </button>
        </div>
      </div>

      {/* Manual Dispatch Support Iframe Dialog for robust preview */}
      {showIframeModal && activeDispatchCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 animate-scale-up">
            <div className="flex items-start justify-between pb-3 border-b border-slate-150 mb-4">
              <div>
                <span className="text-[9px] bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full uppercase">
                  Qaabka Fariinta (Select Dispatch Method)
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1 leading-none">
                  Fariinta {activeDispatchCustomer.name}
                </h3>
              </div>
              <button 
                onClick={() => setShowIframeModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-slate-600 text-xs leading-relaxed mb-4">
              Ku dar macmiilkaas wada-hadalka xasuusinta ee ku furmaya badhanka hoose:
            </p>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-150 mb-4 flex justify-between items-center">
              <div>
                <span className="block text-[9px] text-slate-400 font-bold uppercase">Nambarka Macmiilka</span>
                <span className="text-sm font-extrabold font-mono text-slate-800">{activeDispatchCustomer.phone}</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                🟢 WhatsApp
              </span>
            </div>

            <div className="bg-slate-100 rounded-xl p-3.5 text-xs text-slate-800 whitespace-pre-line leading-relaxed relative max-h-32 overflow-y-auto mb-4 border border-slate-200 font-sans">
              {buildMessage(template, activeDispatchCustomer)}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  window.open(dispatchUrl, '_blank', 'noopener,noreferrer');
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl py-3 px-4 flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-101 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 fill-white/10" />
                U dir fariinta WhatsApp (Send Message)
              </button>

              <div className="grid grid-cols-2 gap-2 mt-1.5 border-t border-slate-100 pt-3">
                <button
                  onClick={() => handleCopyText(buildMessage(template, activeDispatchCustomer))}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copyFeedback ? 'La koobiyeey' : 'Koobiyeey Qoraalka'}
                </button>
                <button
                  onClick={() => setShowIframeModal(false)}
                  className="bg-slate-100 hover:bg-slate-205 hover:bg-slate-200 text-slate-750 text-slate-700 text-xs font-bold py-2 px-3 rounded-xl transition-colors cursor-pointer"
                >
                  Xidh (Done)
                </button>
              </div>
            </div>
            
            {copyFeedback && (
              <div className="mt-3 bg-emerald-50 border border-emerald-100 text-emerald-800 text-center text-[11px] p-2 rounded-lg font-semibold animate-bounce-subtle">
                Qoraalka waa la koobiyeeyay! Hadda si sahlan u dhiibo meeshii aad rabto 📋
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
