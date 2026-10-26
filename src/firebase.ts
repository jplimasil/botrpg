import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Configuração web pública do Grimório (projeto altair-287d5). O bot só lê dados; sem analytics.
const firebaseConfig = {
  apiKey: "AIzaSyB9b972fbLtsLPFTuMGXJY9PXd-mVRqE1s",
  authDomain: "altair-287d5.firebaseapp.com",
  projectId: "altair-287d5",
  storageBucket: "altair-287d5.firebasestorage.app",
  messagingSenderId: "17642757505",
  appId: "1:17642757505:web:207161919ec57d33ae9c80",
};

export const db = getFirestore(initializeApp(firebaseConfig));
