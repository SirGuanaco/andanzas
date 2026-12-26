// Firebase: an anonymous account per phone, a personal code, invitations, and the shared Andanza
// (live sync, works offline: Firestore keeps a local copy and sends changes when there is connection).
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';
let A, F, auth, db;
let mine = [];                 // ids of your open Andanzas
let profile = null;           // { name, look, code }

export const ready = () => !!db;
export const me = () => auth?.currentUser?.uid || null;
export const myProfile = () => profile;

const clean = (o) => JSON.parse(JSON.stringify(o));
const ALPHABET = 'ACDEFHJKMNPQRTUVWXY34679';        // nothing that looks like something else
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
    const ref = F.doc(db, 'users', me());
    let s = null;
    try { s = await F.getDocFromCache(ref); } catch { /* not kept on this phone yet */ }
    if (!s?.exists()) s = await F.getDoc(ref);        // without a connection this throws: better "sin conexión" than asking who you are again
    profile = s.exists() ? s.data() : null;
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
  for (const id of mine) F.updateDoc(F.doc(db, 'andanzas', id), { [`profiles.${me()}`]: clean({ name, look }) }).catch(warn);        // you are the same in all your worlds
}

// ---------------------------------------------------------------- invitations
export async function lookupCode(code) {
  const c = normCode(code);
  if (c.length !== 6) return null;
  // Older codes may have a Z that reads like a 2, or an S like a 5: try those readings too.
  const twin = { Z: '2', 2: 'Z', S: '5', 5: 'S' };
  let tries = [c];
  [...c].forEach((ch, i) => { if (twin[ch] && tries.length < 16) tries = tries.concat(tries.map((t) => t.slice(0, i) + twin[ch] + t.slice(i + 1))); });
  for (const t of tries) { const s = await F.getDoc(F.doc(db, 'codes', t)); if (s.exists()) return { ...s.data(), code: t }; }
  return null;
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

// Your own world: an Andanza with you in both seats, so the same access rules protect it.
export const isSolo = (a) => a.members[0] === a.members[1];
export async function createSolo(since) {
  const ref = F.doc(F.collection(db, 'andanzas'));
  await F.setDoc(ref, { members: [me(), me()], profiles: { [me()]: { name: profile.name, look: profile.look } }, since, city: null, home: null, createdAt: Date.now() });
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
  (qs) => { const l = qs.docs.filter((d) => !d.metadata.hasPendingWrites && !d.data().closed).map((d) => ({ ...d.data(), id: d.id })); mine = l.map((a) => a.id); cb(l); }, warn);

// ---------------------------------------------------------------- one Andanza, live
// Calls onMeta(doc) and onCol(name, items) on every change; returns { sink, close, loaded }.
const COLS = ['people', 'places', 'plans', 'stuff', 'photos', 'paint'];
export function openAndanza(aid, { onMeta, onCol }) {
  const ref = F.doc(db, 'andanzas', aid);
  let pending = 1 + COLS.length, resolveLoaded, closed = false;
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
  for (const c of COLS) listen(c, F.collection(ref, c), (qs) => onCol(c, list(qs)));
  const sink = {
    put: (col, id, obj) => F.setDoc(F.doc(ref, col, id), clean(obj)).catch(warn),
    merge: (col, id, obj) => F.setDoc(F.doc(ref, col, id), clean(obj), { merge: true }).catch(warn),        // adds to what is there
    patch: (col, id, fields) => F.updateDoc(F.doc(ref, col, id), clean(fields)).catch(warn),
    del: (col, id) => F.deleteDoc(F.doc(ref, col, id)).catch(warn),
    meta: (fields) => F.updateDoc(ref, clean(fields)).catch(warn),
    profile: updateProfile,
  };
  return { sink, loaded, close: () => { closed = true; Object.values(unsubs).forEach((u) => u()); } };
}

// ---------------------------------------------------------------- deleting for real
// Deletes everything inside an Andanza and leaves it blank and closed for both.
export async function wipeAndanza(aid) {
  const ref = F.doc(db, 'andanzas', aid);
  for (const c of [...COLS, 'cities']) {        // cities: maps kept by older versions
    const qs = await F.getDocs(F.collection(ref, c));
    for (let i = 0; i < qs.docs.length; i += 400) { const b = F.writeBatch(db); qs.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); }
  }
  await F.updateDoc(ref, { profiles: {}, since: '', city: null, home: null, house: null, world: null, closed: true });
}
// Deletes your own worlds, your profile, your code, your invitations and the account itself.
// While it runs, the world closing under your feet must not reload the page.
let leaving = false;
export const isLeaving = () => leaving;
export async function deleteAccount() {
  leaving = true;
  try { await deleteAll(); } catch (e) { leaving = false; throw e; }
}
async function deleteAll() {
  const uid = me();
  const all = await F.getDocs(F.query(F.collection(db, 'andanzas'), F.where('members', 'array-contains', uid)));
  for (const d of all.docs) if (isSolo(d.data()) && !d.data().closed) await wipeAndanza(d.id);
  for (const f of ['from', 'to']) { const qs = await F.getDocs(F.query(F.collection(db, 'invites'), F.where(f, '==', uid))); for (const d of qs.docs) await F.deleteDoc(d.ref); }
  if (profile?.code) await F.deleteDoc(F.doc(db, 'codes', profile.code));
  await F.deleteDoc(F.doc(db, 'users', uid));
  profile = null;
  await A.deleteUser(auth.currentUser);
}

let onError = null;
export const setErrorHandler = (fn) => (onError = fn);
function warn(e) { console.warn('[cloud]', e); onError && onError(e); }
