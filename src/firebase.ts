import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { loadServiceAccount } from "./firebaseCredentials.js";

// Firebase Admin com a conta de serviço do projeto altair-287d5: o bot pode tudo (ignora as regras do Firestore).
// A chave vem de GOOGLE_APPLICATION_CREDENTIALS (caminho) ou FIREBASE_SERVICE_ACCOUNT_JSON (conteúdo).
const app = initializeApp({ credential: cert(loadServiceAccount(process.env)) });

export const db = getFirestore(app);
