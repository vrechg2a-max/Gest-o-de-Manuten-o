import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, GoogleAuthProvider, getAuth } from 'firebase/auth';
import {
  Firestore,
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

export interface FirebaseEnvStatus {
  isConfigured: boolean;
  missingVars: string[];
}

const REQUIRED_ENV_MAP = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const missingFirebaseEnvVars: string[] = Object.entries(REQUIRED_ENV_MAP)
  .filter(([, value]) => !value || value.trim() === '' || value.includes('MY_'))
  .map(([key]) => key);

export const isFirebaseConfigured: boolean = missingFirebaseEnvVars.length === 0;

export const firebaseEnvStatus: FirebaseEnvStatus = {
  isConfigured: isFirebaseConfigured,
  missingVars: missingFirebaseEnvVars,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  const firebaseConfig = {
    apiKey: REQUIRED_ENV_MAP.VITE_FIREBASE_API_KEY!,
    authDomain: REQUIRED_ENV_MAP.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: REQUIRED_ENV_MAP.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: REQUIRED_ENV_MAP.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: REQUIRED_ENV_MAP.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: REQUIRED_ENV_MAP.VITE_FIREBASE_APP_ID!,
  };

  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);

  const customDbId = (import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID as string | undefined)?.trim();
  db = customDbId ? getFirestore(app, customDbId) : getFirestore(app);
  storage = getStorage(app);

  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  // Teste leve de conectividade na inicializacao
  void (async function testFirestoreConnection() {
    if (!db) return;
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error(
          'Não foi possível conectar ao Cloud Firestore. Verifique as variáveis VITE_FIREBASE_*.'
        );
      }
    }
  })();
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export { app, auth, db, storage, googleProvider };
