import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Replace these values (or set VITE_FIREBASE_* env vars) with your Firebase Web App config
// to enable real-time multi-device sync across all phones & laptops worldwide.
export const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || 'AIzaSyCDllDJOM9zXEG_7XNEXHtI4SJWlNxdwFA',
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || 'go-mart-sl.firebaseapp.com',
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'go-mart-sl',
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || 'go-mart-sl.firebasestorage.app',
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '221446443885',
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || '1:221446443885:web:80987595bdf85cf55f0064',
  measurementId: import.meta.env?.VITE_FIREBASE_MEASUREMENT_ID || 'G-VGZD96F8MH',
};

export const isFirebaseConfigured = () => {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      !firebaseConfig.apiKey.includes('Demo') &&
      !firebaseConfig.apiKey.includes('YOUR_') &&
      !firebaseConfig.projectId.includes('gomart-grocery')
  );
};

let cachedDb = null;

export const getFirestoreDb = () => {
  if (!isFirebaseConfigured()) return null;
  if (cachedDb) return cachedDb;
  try {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    cachedDb = getFirestore(app);
    return cachedDb;
  } catch (err) {
    console.warn('Firebase initialization failed:', err);
    return null;
  }
};
