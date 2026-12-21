// Firebase: an anonymous account per phone, a personal code, invitations, and the shared Andanza
// (live sync, works offline: Firestore keeps a local copy and sends changes when there is connection).
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';
let A, F, auth, db;
let profile = null;           // { name, look, code }

export const ready = () => !!db;
export const me = () => auth?.currentUser?.uid || null;
export const myProfile = () => profile;

const clean = (o) => JSON.parse(JSON.stringify(o));
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join('');
export const normCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const showCode = (c) => (c ? `${c.slice(0, 3)} ${c.slice(3)}` : '');

export async function init() {
  if (db) return;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js'),
  ]);
  A = authMod; F = fsMod;
  const app = appMod.initializeApp(firebaseConfig);
  auth = A.getAuth(app);
  try {
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch { db = F.getFirestore(app); }
  await auth.authStateReady();
  if (me()) {
    try { const s = await F.getDoc(F.doc(db, 'users', me())); profile = s.exists() ? s.data() : null; } catch { profile = null; }
  }
}

// ---------------------------------------------------------------- you
export async function createProfile({ name, look }) {
  if (!me()) await A.signInAnonymously(auth);
  const uid = me();
  let code = profile?.code;
  for (let i = 0; !code && i < 8; i++) {
    const c = newCode();
    const ref = F.doc(db, 'codes', c);
    const s = await F.getDoc(ref);
    if (!s.exists()) { await F.setDoc(ref, { uid, name, look }); code = c; }
  }
  if (!code) throw new Error('No code');
  profile = { name, look, code };
  await F.setDoc(F.doc(db, 'users', uid), { ...profile, createdAt: Date.now() });
  return profile;
}

export function updateProfile({ name, look }) {
  if (!profile) return;
  profile = { ...profile, name, look };
  F.setDoc(F.doc(db, 'users', me()), clean(profile), { merge: true }).catch(warn);
  F.setDoc(F.doc(db, 'codes', profile.code), { uid: me(), name, look }).catch(warn);
}

// ---------------------------------------------------------------- invitations
export async function lookupCode(code) {
  const c = normCode(code);
  if (c.length !== 6) return null;
  const s = await F.getDoc(F.doc(db, 'codes', c));
  return s.exists() ? { ...s.data(), code: c } : null;
}

export async function sendInvite(to, since) {
  const id = `${me()}_${to.uid}`;
  await F.setDoc(F.doc(db, 'invites', id), {
    from: me(), to: to.uid, fromName: profile.name, fromLook: profile.look, toName: to.name, toLook: to.look,
    since: since || '', status: 'pending', createdAt: Date.now(),
  });
  return id;
}
export const cancelInvite = (id) => F.deleteDoc(F.doc(db, 'invites', id));
export const declineInvite = (id) => F.updateDoc(F.doc(db, 'invites', id), { status: 'declined' });

export async function acceptInvite(inv) {
  const ref = F.doc(F.collection(db, 'andanzas'));
  await F.setDoc(ref, {
    members: [inv.from, inv.to],
    profiles: { [inv.from]: { name: inv.fromName, look: inv.fromLook }, [inv.to]: { name: profile.name, look: profile.look } },
    since: inv.since || '', city: null, home: null, createdAt: Date.now(),
  });
  await F.updateDoc(F.doc(db, 'invites', inv.id), { status: 'accepted', aid: ref.id });
  return ref.id;
}

const list = (qs) => qs.docs.map((d) => ({ ...d.data(), id: d.id }));
export const watchIncoming = (cb) => F.onSnapshot(
  F.query(F.collection(db, 'invites'), F.where('to', '==', me()), F.where('status', '==', 'pending')), (qs) => cb(list(qs)), warn);
export const watchOutgoing = (cb) => F.onSnapshot(
  F.query(F.collection(db, 'invites'), F.where('from', '==', me())), (qs) => cb(list(qs)), warn);
// Only Andanzas the server has confirmed (a just-created one is visible locally a moment earlier).
export const watchAndanzas = (cb) => F.onSnapshot(
  F.query(F.collection(db, 'andanzas'), F.where('members', 'array-contains', me())), { includeMetadataChanges: true },
  (qs) => cb(qs.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => ({ ...d.data(), id: d.id }))), warn);

// ---------------------------------------------------------------- one Andanza, live
// Calls onMeta(doc) and onCol(name, items) on every change; returns { sink, close, loaded }.
export function openAndanza(aid, { onMeta, onCol }) {
  const ref = F.doc(db, 'andanzas', aid);
  let pending = 4, resolveLoaded, closed = false;
  const loaded = new Promise((r) => (resolveLoaded = r));
  setTimeout(() => resolveLoaded(), 10000);
  const unsubs = {};
  // A listener that fails (e.g. the server has not seen the new Andanza yet) is retried a few times.
  function listen(key, target, onData, tries = 0) {
    let first = true;
    unsubs[key] = F.onSnapshot(target, (x) => {
      onData(x);
      if (first) { first = false; if (--pending === 0) resolveLoaded(); }
    }, (e) => {
      if (closed) return;
      if (tries < 5) setTimeout(() => !closed && listen(key, target, onData, tries + 1), 600 * (tries + 1));
      else warn(e);
    });
  }
  listen('meta', ref, (s) => s.exists() && onMeta({ ...s.data(), id: s.id }));
  for (const c of ['people', 'places', 'plans']) listen(c, F.collection(ref, c), (qs) => onCol(c, list(qs)));
  const sink = {
    put: (col, id, obj) => F.setDoc(F.doc(ref, col, id), clean(obj)).catch(warn),
    del: (col, id) => F.deleteDoc(F.doc(ref, col, id)).catch(warn),
    meta: (fields) => F.updateDoc(ref, clean(fields)).catch(warn),
    profile: updateProfile,
  };
  return { sink, loaded, close: () => { closed = true; Object.values(unsubs).forEach((u) => u()); } };
}

let onError = null;
export const setErrorHandler = (fn) => (onError = fn);
function warn(e) { console.warn('[cloud]', e); onError && onError(e); }
