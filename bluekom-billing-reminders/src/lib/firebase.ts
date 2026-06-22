import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  updateProfile,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  deleteDoc, 
  addDoc, 
  updateDoc 
} from 'firebase/firestore';
import { ExcelDocument, AppSettings, NotificationLog } from '../types';

// Web client firebase configuration loaded from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyCBubgvWPqO4rrGKzZ3ky-ElaIOHQ-GS8s",
  authDomain: "gen-lang-client-0884882788.firebaseapp.com",
  projectId: "gen-lang-client-0884882788",
  storageBucket: "gen-lang-client-0884882788.firebasestorage.app",
  messagingSenderId: "165236755390",
  appId: "1:165236755390:web:b6a8c1ee7fc37bc409c7ef"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Initialize Cloud Firestore with custom Database ID
export const db = getFirestore(app, "ai-studio-e0e68c9b-4ca2-4207-b7d7-0975a07b1a09");

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
}

/**
 * Handle user registration including setting name and saving custom profile in Firestore
 */
export async function registerUser(email: string, password: string, name: string, phone: string) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // Update profile displayName
  await updateProfile(user, { displayName: name });

  // Add customized fields to our firestore 'users' collection
  const profile: UserProfile = {
    uid: user.uid,
    name,
    phone,
    email,
    createdAt: new Date().toISOString()
  };

  // Cache locally first
  localStorage.setItem(`local_profile_${user.uid}`, JSON.stringify(profile));

  try {
    await setDoc(doc(db, 'users', user.uid), profile);
  } catch (err) {
    console.error('Error saving profile to Firestore:', err);
  }

  return { user, profile };
}

/**
 * Fetch a user profile details
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const localVal = localStorage.getItem(`local_profile_${uid}`);
  if (localVal) {
    try {
      return JSON.parse(localVal) as UserProfile;
    } catch (err) {
      console.error(err);
    }
  }

  if (uid.startsWith('local-')) {
    const demoProfile = {
      uid,
      name: 'Macaamiil Maxalli ah (Demo)',
      phone: '+252634451234',
      email: 'demo@bluekom.com',
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(`local_profile_${uid}`, JSON.stringify(demoProfile));
    return demoProfile;
  }

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      localStorage.setItem(`local_profile_${uid}`, JSON.stringify(data));
      return data;
    }
  } catch (err) {
    console.error('Error fetching user profile from Firestore:', err);
  }

  // Fallback to minimal profile if not found offline
  return {
    uid,
    name: 'Macaamiil Bluekom',
    phone: '+252659001300',
    email: '',
    createdAt: new Date().toISOString()
  };
}

/**
 * Sync user settings to Firestore (or localStorage for guest accounts)
 */
export async function getUserSettings(uid: string, defaultSettings: AppSettings): Promise<AppSettings> {
  // Check local cache
  const localVal = localStorage.getItem(`local_settings_${uid}`);
  let cachedSettings: AppSettings | null = null;
  if (localVal) {
    try {
      cachedSettings = JSON.parse(localVal) as AppSettings;
    } catch (err) {
      console.error(err);
    }
  }

  if (uid.startsWith('local-')) {
    if (cachedSettings) return cachedSettings;
    localStorage.setItem(`local_settings_${uid}`, JSON.stringify(defaultSettings));
    return defaultSettings;
  }

  try {
    const ref = doc(db, 'settings', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as AppSettings;
      localStorage.setItem(`local_settings_${uid}`, JSON.stringify(data));
      return data;
    }
    // If doesn't exist online, write to online db and local cache
    await setDoc(ref, cachedSettings || defaultSettings);
    if (!cachedSettings) {
      localStorage.setItem(`local_settings_${uid}`, JSON.stringify(defaultSettings));
    }
    return cachedSettings || defaultSettings;
  } catch (err) {
    console.error('Error fetching settings from Firestore:', err);
    return cachedSettings || defaultSettings;
  }
}

export async function saveUserSettings(uid: string, settings: AppSettings): Promise<void> {
  // Always update local cache first
  localStorage.setItem(`local_settings_${uid}`, JSON.stringify(settings));
  
  if (uid.startsWith('local-')) {
    return;
  }

  try {
    const ref = doc(db, 'settings', uid);
    await setDoc(ref, settings);
  } catch (err) {
    console.error('Error saving settings to Firestore:', err);
  }
}

/**
 * Fetch list of ExcelDocuments for currently authenticated user
 */
export async function getUserDocuments(uid: string): Promise<ExcelDocument[]> {
  // Always load from local cache first
  const localVal = localStorage.getItem(`local_documents_${uid}`);
  let cachedDocs: ExcelDocument[] = [];
  if (localVal) {
    try {
      cachedDocs = JSON.parse(localVal) as ExcelDocument[];
    } catch (e) {
      console.error(e);
    }
  }

  if (uid.startsWith('local-')) {
    return cachedDocs;
  }

  try {
    const q = query(collection(db, 'documents'), where('userId', '==', uid));
    const snap = await getDocs(q);
    const docsList: ExcelDocument[] = [];
    snap.forEach((documentSnap) => {
      const data = documentSnap.data();
      docsList.push({
        id: documentSnap.id,
        name: data.name,
        customers: data.customers || [],
        importedAt: data.importedAt,
        month: data.month
      });
    });
    
    const sorted = docsList.sort((a, b) => new Date(a.importedAt).getTime() - new Date(b.importedAt).getTime());
    
    // Sync the cloud docs to local cache so we are always fully updated and speed-optimized
    localStorage.setItem(`local_documents_${uid}`, JSON.stringify(sorted));
    return sorted;
  } catch (err) {
    console.error('Error fetching documents from Firestore. Using local cached fallback:', err);
  }
  
  return cachedDocs;
}

/**
 * Save / update ExcelDocument
 */
export async function saveUserDocument(uid: string, docData: ExcelDocument): Promise<void> {
  // 1. Always update local storage first so we have zero lag and instant safety
  const localVal = localStorage.getItem(`local_documents_${uid}`);
  let docs: ExcelDocument[] = [];
  if (localVal) {
    try {
      docs = JSON.parse(localVal) as ExcelDocument[];
    } catch (err) {
      console.error(err);
    }
  }
  const index = docs.findIndex(d => d.id === docData.id);
  if (index >= 0) {
    docs[index] = docData;
  } else {
    docs.push(docData);
  }
  localStorage.setItem(`local_documents_${uid}`, JSON.stringify(docs));

  if (uid.startsWith('local-')) {
    return;
  }

  // 2. Write to Firestore in the background/try-catch
  try {
    const ref = doc(db, 'documents', docData.id);
    await setDoc(ref, {
      ...docData,
      userId: uid,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error saving document to Firestore:', err);
  }
}

/**
 * Delete ExcelDocument
 */
export async function deleteUserDocument(docId: string): Promise<void> {
  const authId = auth.currentUser?.uid || 'local-demo-user';
  
  // 1. Delete from local cache
  const guessKeys = Object.keys(localStorage).filter(k => 
    k.startsWith('local_documents_') || k === 'bluekom_excel_billing_docs'
  );
  for (const key of guessKeys) {
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as ExcelDocument[];
        if (parsed.some(d => d.id === docId)) {
          const filtered = parsed.filter(d => d.id !== docId);
          localStorage.setItem(key, JSON.stringify(filtered));
        }
      } catch (e) {}
    }
  }

  if (authId.startsWith('local-') || docId.startsWith('idx-') || !auth.currentUser) {
    return;
  }

  // 2. Delete from Firestore
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (err) {
    console.error('Error deleting document from Firestore:', err);
  }
}

/**
 * Fetch logs for user
 */
export async function getUserLogs(uid: string): Promise<NotificationLog[]> {
  // Always load from local cache first
  const localVal = localStorage.getItem(`local_logs_${uid}`);
  let cachedLogs: NotificationLog[] = [];
  if (localVal) {
    try {
      cachedLogs = JSON.parse(localVal) as NotificationLog[];
    } catch (e) {
      console.error(e);
    }
  }

  if (uid.startsWith('local-')) {
    return cachedLogs;
  }

  try {
    const q = query(collection(db, 'logs'), where('userId', '==', uid));
    const snap = await getDocs(q);
    const logsList: NotificationLog[] = [];
    snap.forEach((logSnap) => {
      logsList.push({ ...logSnap.data() } as NotificationLog);
    });
    
    const sorted = logsList.sort((a, b) => new Date(b.dateSent).getTime() - new Date(a.dateSent).getTime());
    
    // Save to local cache
    localStorage.setItem(`local_logs_${uid}`, JSON.stringify(sorted));
    return sorted;
  } catch (err) {
    console.error('Error fetching logs from Firestore. Using cached fallback:', err);
  }

  return cachedLogs;
}

/**
 * Save user log
 */
export async function saveUserLog(uid: string, log: NotificationLog): Promise<void> {
  // Always save locally first
  const logsList = await getUserLogs(uid);
  const updated = [log, ...logsList].slice(0, 100);
  localStorage.setItem(`local_logs_${uid}`, JSON.stringify(updated));

  if (uid.startsWith('local-')) {
    return;
  }

  try {
    const ref = doc(db, 'logs', log.id);
    await setDoc(ref, {
      ...log,
      userId: uid
    });
  } catch (err) {
    console.error('Error saving log to Firestore:', err);
  }
}
