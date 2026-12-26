import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { PlayerState } from '../types/rounds';
import { hydratePlayerState } from './playerState';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationType = (typeof OperationType)[keyof typeof OperationType];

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
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneSignInUrl(): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface SignInResult {
  user: User | null;
  error: string | null;
  needsStandaloneBrowser: boolean;
}

/**
 * Google Sign-In using signInWithPopup only (with 127.0.0.1 -> localhost normalization
 * and embedded preview fallback instructions).
 */
export async function signInWithGoogle(): Promise<SignInResult> {
  if (typeof window !== 'undefined') {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return { user: null, error: null, needsStandaloneBrowser: false };
    }
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user, error: null, needsStandaloneBrowser: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    const message =
      err instanceof Error ? err.message : 'Unable to complete Google Sign-In.';
    const needsStandalone =
      isEmbeddedFrame() ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';
    return {
      user: null,
      error:
        code === 'auth/unauthorized-domain'
          ? 'This domain is still activating for Google Sign-In. Please reload in a minute or open in a full browser tab.'
          : needsStandalone
            ? 'Your browser blocked the sign-in popup inside this preview. Open in a full browser tab to sign in with Google.'
            : message,
      needsStandaloneBrowser: needsStandalone,
    };
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadPlayerProgressFromFirestore(
  uid: string,
): Promise<PlayerState | null> {
  const path = `playerProgress/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'playerProgress', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<PlayerState>;
    return hydratePlayerState(data);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function savePlayerProgressToFirestore(
  uid: string,
  state: PlayerState,
): Promise<void> {
  const path = `playerProgress/${uid}`;
  try {
    const payload = {
      ownerId: uid,
      skills: state.skills,
      concepts: state.concepts,
      term_mastery: state.term_mastery,
      scaffolding_override: state.scaffolding_override,
      pinned_quick_tools: state.pinned_quick_tools.slice(0, 12),
      custom_order_sets: state.custom_order_sets.slice(0, 20),
      pocket_glossary: state.pocket_glossary.slice(0, 60),
      completed_cases: state.completed_cases.slice(0, 50),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'playerProgress', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
