// Firebase Configuration and Firestore adapter

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDemo-GoMart-SriLanka-Key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "gomart-grocery.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "gomart-grocery",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "gomart-grocery.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1029384756",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1029384756:web:abcd1234efgh"
};

export const isFirebaseConfigured = () => {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY && 
    !import.meta.env.VITE_FIREBASE_API_KEY.includes('Demo')
  );
};
