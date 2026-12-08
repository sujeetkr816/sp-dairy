
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBVcPAE1mO7FWiI6Cdu50ezmxj8XLPTcws",
  authDomain: "sp-dairy.firebaseapp.com",
  projectId: "sp-dairy",
  storageBucket: "sp-dairy.firebasestorage.app",
  messagingSenderId: "1073539668358",
  appId: "1:1073539668358:web:de9052615518157f5c3407",
  measurementId: "G-DNDN8BLH99"
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
