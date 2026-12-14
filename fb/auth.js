import { CONTAS } from './seed.js';
// Login da demonstração: contas de teste, qualquer senha; nada sai do navegador
const CH = 'demo_frade_auth', CC = 'demo_frade_contas';
const base = { contas: CONTAS, padrao: '' };
let extras = {}; try { extras = JSON.parse(localStorage.getItem(CC) || '{}'); } catch (e) {}
const contas = () => ({ ...base.contas, ...extras });
const fazUser = (uid, email) => ({ uid, email, emailVerified: true, displayName: null, isAnonymous: false, providerData: [], metadata: {}, getIdToken: async () => 'demo', getIdTokenResult: async () => ({ token: 'demo', claims: {} }), reload: async () => {}, delete: async () => {} });
const auth = { currentUser: null, app: null, name: 'demo', languageCode: 'pt' };
let sess = null; try { sess = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) {}
if (sess === null && base.padrao) { const em = base.padrao, uid = contas()[em]; if (uid) sess = { uid, email: em }; }
if (sess && sess.uid) auth.currentUser = fazUser(sess.uid, sess.email);
const ouvintes = new Set();
function avisar() { const u = auth.currentUser; ouvintes.forEach(f => setTimeout(() => f(u), 0)); }
function guardar() { try { localStorage.setItem(CH, JSON.stringify(auth.currentUser ? { uid: auth.currentUser.uid, email: auth.currentUser.email } : { uid: '' })); } catch (e) {} }
const erro = code => { const e = new Error(code); e.code = code; return e; };
export function getAuth() { return auth; }
export function onAuthStateChanged(a, fn) { ouvintes.add(fn); setTimeout(() => fn(auth.currentUser), 0); return () => ouvintes.delete(fn); }
export const onIdTokenChanged = onAuthStateChanged;
export async function signInWithEmailAndPassword(a, email, senha) {
  email = String(email || '').trim().toLowerCase();
  if (!email) throw erro('auth/invalid-email'); if (!senha) throw erro('auth/missing-password');
  const uid = contas()[email]; if (!uid) throw erro('auth/invalid-credential');
  auth.currentUser = fazUser(uid, email); guardar(); avisar(); return { user: auth.currentUser };
}
export async function createUserWithEmailAndPassword(a, email, senha) {
  email = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw erro('auth/invalid-email'); if (!senha || senha.length < 6) throw erro('auth/weak-password');
  if (contas()[email]) throw erro('auth/email-already-in-use');
  const uid = 'demo' + Math.random().toString(36).slice(2, 12); extras[email] = uid;
  try { localStorage.setItem(CC, JSON.stringify(extras)); } catch (e) {}
  auth.currentUser = fazUser(uid, email); guardar(); avisar(); return { user: auth.currentUser };
}
export async function signOut() { auth.currentUser = null; guardar(); setTimeout(() => location.reload(), 150); }
export async function sendPasswordResetEmail() {}
export async function updatePassword() {}
export async function reauthenticateWithCredential() { return { user: auth.currentUser }; }
export const EmailAuthProvider = { credential: (e, s) => ({ e, s }), PROVIDER_ID: 'password' };
export async function setPersistence() {}
export const browserLocalPersistence = {}, indexedDBLocalPersistence = {}, inMemoryPersistence = {};
