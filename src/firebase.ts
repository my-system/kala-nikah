import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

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
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(firebaseApp);
export const storage = getStorage(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

function mapFriendlyFirestoreMessage(
  error: unknown,
  operationType: OperationType
): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  const rawMessage = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

  if (code.includes('permission-denied') || rawMessage.includes('permission-denied')) {
    if (operationType === OperationType.CREATE || operationType === OperationType.WRITE || operationType === OperationType.UPDATE) {
      return 'Akses ditolak oleh server. Pastikan Anda sudah masuk dengan akun Google terverifikasi dan data sesuai ketentuan.';
    }
    return 'Anda tidak memiliki izin untuk mengakses data undangan ini.';
  }

  if (code.includes('unauthenticated') || rawMessage.includes('unauthenticated')) {
    return 'Sesi masuk Anda telah berakhir. Silakan masuk kembali dengan Google.';
  }

  if (code.includes('unavailable') || rawMessage.includes('offline') || rawMessage.includes('network')) {
    return 'Koneksi ke server cloud sedang terganggu atau perangkat sedang offline.';
  }

  if (code.includes('resource-exhausted') || rawMessage.includes('quota')) {
    return 'Batas kuota server tercapai sementara. Silakan coba beberapa saat lagi.';
  }

  if (code.includes('not-found') || rawMessage.includes('not-found')) {
    return 'Data undangan yang diminta tidak ditemukan di cloud.';
  }

  return 'Terjadi kendala saat menyinkronkan data dengan Cloud. Perubahan tetap tersimpan di perangkat ini.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const isDev =
    typeof import.meta !== 'undefined' &&
    Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);

  if (isDev) {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid ?? null,
        emailVerified: auth.currentUser?.emailVerified ?? null,
        isAnonymous: auth.currentUser?.isAnonymous ?? null,
      },
      operationType,
      path,
    };
    console.error('Firestore Error:', errInfo);
  }

  throw new Error(mapFriendlyFirestoreMessage(error, operationType));
}
