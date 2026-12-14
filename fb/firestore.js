// Banco local da demonstração: mesma API usada pelo app, dados só neste navegador
const CHAVE = 'demo_frade_db_v1';
const SEED_VER = '4';
let D = new Map();

async function carregar() {
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) {}
  if (salvo && salvo.v === SEED_VER && salvo.docs) { D = new Map(Object.entries(salvo.docs)); return; }
  const { gerarSeed } = await import('./seed.js');
  D = new Map(Object.entries(gerarSeed().docs));
  gravarJa();
}
let _t = null;
function gravarJa() { try { localStorage.setItem(CHAVE, JSON.stringify({ v: SEED_VER, docs: Object.fromEntries(D) })); } catch (e) {} }
function gravar() { clearTimeout(_t); _t = setTimeout(gravarJa, 400); }
window.__demoReset = () => { localStorage.removeItem(CHAVE); localStorage.removeItem('demo_frade_auth'); location.reload(); };
await carregar();

const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const ver = new Map(); let relogio = 1;
const tocar = p => ver.set(p, relogio++);

// ---------- referências ----------
class CollectionReference {
  constructor(path) { this.type = 'collection'; this.path = path; this.id = path.split('/').pop(); }
  withConverter() { return this; }
}
class DocumentReference {
  constructor(path) { this.type = 'document'; this.path = path; const p = path.split('/'); this.id = p.pop(); this.parent = new CollectionReference(p.join('/')); }
  withConverter() { return this; }
}
class Query {
  constructor(coll, cons = []) { this.type = 'query'; this.coll = coll; this.cons = cons; this.path = coll.path; }
}
const autoId = () => { const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < 20; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
const juntar = segs => segs.flatMap(s => String(s).split('/')).filter(Boolean).join('/');

export const CACHE_SIZE_UNLIMITED = -1;
export function persistentLocalCache() { return {}; }
export function persistentMultipleTabManager() { return {}; }
const DB = { type: 'firestore', app: null };
export function getFirestore() { return DB; }
export function initializeFirestore() { return DB; }

export function collection(base, ...segs) {
  const pre = base && base.type === 'document' ? base.path : base && base.type === 'collection' ? base.path : '';
  return new CollectionReference(juntar([pre, ...segs]));
}
export function doc(base, ...segs) {
  if (base && base.type === 'collection') return new DocumentReference(juntar([base.path, segs.length ? segs.join('/') : autoId()]));
  if (base && base.type === 'document') return new DocumentReference(juntar([base.path, ...segs]));
  return new DocumentReference(juntar(segs));
}
export function query(base, ...cons) {
  const q = base.type === 'query' ? new Query(base.coll, [...base.cons]) : new Query(base);
  cons.flat().forEach(c => c && q.cons.push(c)); return q;
}
export const where = (f, op, v) => ({ k: 'where', f, op, v });
export const orderBy = (f, dir = 'asc') => ({ k: 'order', f, dir });
export const limit = n => ({ k: 'limit', n });
export const limitToLast = n => ({ k: 'limitLast', n });
export const startAfter = (...v) => ({ k: 'skip' });
export const documentId = () => '__name__';

// ---------- valores especiais ----------
const FV = Symbol('fv');
export const increment = n => ({ [FV]: 'inc', n });
export const deleteField = () => ({ [FV]: 'del' });
export const arrayUnion = (...a) => ({ [FV]: 'union', a });
export const arrayRemove = (...a) => ({ [FV]: 'remove', a });
export const serverTimestamp = () => ({ [FV]: 'ts' });
const ehFV = v => v && typeof v === 'object' && v[FV];
const ehObj = v => v && typeof v === 'object' && !Array.isArray(v) && !ehFV(v);
function resolver(fv, atual) {
  switch (fv[FV]) {
    case 'inc': return (Number(atual) || 0) + fv.n;
    case 'union': { const a = Array.isArray(atual) ? [...atual] : []; fv.a.forEach(x => { if (!a.some(y => JSON.stringify(y) === JSON.stringify(x))) a.push(clone(x)); }); return a; }
    case 'remove': { const a = Array.isArray(atual) ? atual : []; return a.filter(y => !fv.a.some(x => JSON.stringify(y) === JSON.stringify(x))); }
    case 'ts': return Date.now();
  }
}
function limpar(v) { // tira valores especiais de um objeto novo (set sem merge)
  if (ehFV(v)) return v[FV] === 'del' ? undefined : resolver(v, undefined);
  if (Array.isArray(v)) return v.map(limpar);
  if (v instanceof Date) return v.getTime();
  if (ehObj(v)) { const o = {}; for (const [k, x] of Object.entries(v)) { const r = limpar(x); if (r !== undefined) o[k] = r; } return o; }
  return v;
}
function mesclar(alvo, novo) {
  for (const [k, v] of Object.entries(novo)) {
    if (v === undefined) continue;
    if (ehFV(v)) { if (v[FV] === 'del') delete alvo[k]; else alvo[k] = resolver(v, alvo[k]); }
    else if (ehObj(v) && !(v instanceof Date)) { if (!ehObj(alvo[k])) alvo[k] = {}; mesclar(alvo[k], v); }
    else alvo[k] = limpar(v);
  }
  return alvo;
}
function porCaminho(alvo, caminho, v) {
  const p = caminho.split('.'); let o = alvo;
  for (let i = 0; i < p.length - 1; i++) { if (!ehObj(o[p[i]])) o[p[i]] = {}; o = o[p[i]]; }
  const k = p[p.length - 1];
  if (ehFV(v)) { if (v[FV] === 'del') delete o[k]; else o[k] = resolver(v, o[k]); }
  else o[k] = limpar(v);
}
const pegar = (o, f) => f === '__name__' ? o.__id : f.split('.').reduce((a, k) => a == null ? undefined : a[k], o);

// ---------- gravação ----------
const mudados = new Set();
function aplicar(op) {
  const p = op.ref.path;
  // demonstração: a primeira conta criada vira a gestora do app; as próximas entram pendentes e ela aprova e escolhe o cargo
  if (op.t === 'set' && /^perfis\/demo/.test(p) && op.data && op.data.status === 'pendente' && ![...D.keys()].some(k => /^perfis\/demo/.test(k) && k !== p)) op = { ...op, data: { ...op.data, papel: 'gerente', status: 'ativo', aprovadoEm: Date.now(), aprovadoPor: 'demo' } };
  if (op.t === 'del') { D.delete(p); }
  else if (op.t === 'set') {
    if (op.opt && (op.opt.merge || op.opt.mergeFields)) D.set(p, mesclar(clone(D.get(p)) || {}, op.data));
    else D.set(p, limpar(op.data));
  } else if (op.t === 'upd') {
    if (!D.has(p)) { const e = new Error('No document to update: ' + p); e.code = 'not-found'; throw e; }
    const atual = clone(D.get(p));
    for (const [k, v] of Object.entries(op.data)) porCaminho(atual, k, v);
    D.set(p, atual);
  }
  tocar(p); mudados.add(p);
}
function confirmar() { gravar(); agendarAvisos(); }
export async function setDoc(ref, data, opt) { aplicar({ t: 'set', ref, data, opt }); confirmar(); }
export async function updateDoc(ref, data, ...resto) {
  if (typeof data === 'string') { const o = {}; const a = [data, ...resto]; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; data = o; }
  aplicar({ t: 'upd', ref, data }); confirmar();
}
export async function deleteDoc(ref) { aplicar({ t: 'del', ref }); confirmar(); }
export async function addDoc(coll, data) { const ref = doc(coll); aplicar({ t: 'set', ref, data }); confirmar(); return ref; }
export function writeBatch() {
  const ops = [];
  const b = {
    set(ref, data, opt) { ops.push({ t: 'set', ref, data, opt }); return b; },
    update(ref, data, ...resto) { if (typeof data === 'string') { const o = {}; const a = [data, ...resto]; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; data = o; } ops.push({ t: 'upd', ref, data }); return b; },
    delete(ref) { ops.push({ t: 'del', ref }); return b; },
    async commit() { const copia = new Map(D); try { ops.forEach(aplicar); } catch (e) { D = copia; throw e; } confirmar(); }
  };
  return b;
}
export async function runTransaction(db, fn) {
  const t = { get: r => getDoc(r), set(r, d, o) { aplicar({ t: 'set', ref: r, data: d, opt: o }); return t; }, update(r, d) { aplicar({ t: 'upd', ref: r, data: d }); return t; }, delete(r) { aplicar({ t: 'del', ref: r }); return t; } };
  const res = await fn(t); confirmar(); return res;
}

// ---------- leitura ----------
const META = Object.freeze({ fromCache: false, hasPendingWrites: false, isEqual: () => true });
class DocumentSnapshot {
  constructor(ref, data) { this.ref = ref; this.id = ref.id; this._d = data; this.metadata = META; }
  exists() { return this._d !== undefined; }
  data() { return this._d === undefined ? undefined : clone(this._d); }
  get(f) { return this._d === undefined ? undefined : clone(pegar(this._d, f)); }
}
class QuerySnapshot {
  constructor(q, docs, mudancas) { this.query = q; this.docs = docs; this.size = docs.length; this.empty = !docs.length; this.metadata = META; this._m = mudancas; }
  forEach(fn, ctx) { this.docs.forEach(fn, ctx); }
  docChanges() { return this._m || this.docs.map((d, i) => ({ type: 'added', doc: d, oldIndex: -1, newIndex: i })); }
}
function comparar(a, b) {
  if (a === b) return 0; if (a === undefined || a === null) return -1; if (b === undefined || b === null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a) < String(b) ? -1 : 1;
}
function passa(o, c) {
  const v = pegar(o, c.f), x = c.v;
  switch (c.op) {
    case '==': return v !== undefined && JSON.stringify(v) === JSON.stringify(x);
    case '!=': return v !== undefined && v !== null && JSON.stringify(v) !== JSON.stringify(x);
    case '<': return v !== undefined && v !== null && typeof v === typeof x && comparar(v, x) < 0;
    case '<=': return v !== undefined && v !== null && typeof v === typeof x && comparar(v, x) <= 0;
    case '>': return v !== undefined && v !== null && typeof v === typeof x && comparar(v, x) > 0;
    case '>=': return v !== undefined && v !== null && typeof v === typeof x && comparar(v, x) >= 0;
    case 'in': return v !== undefined && (x || []).some(y => JSON.stringify(y) === JSON.stringify(v));
    case 'not-in': return v !== undefined && v !== null && !(x || []).some(y => JSON.stringify(y) === JSON.stringify(v));
    case 'array-contains': return Array.isArray(v) && v.some(y => JSON.stringify(y) === JSON.stringify(x));
    case 'array-contains-any': return Array.isArray(v) && v.some(y => (x || []).some(z => JSON.stringify(z) === JSON.stringify(y)));
  }
  return true;
}
function rodar(alvo) {
  const coll = alvo.type === 'query' ? alvo.coll : alvo;
  const cons = alvo.type === 'query' ? alvo.cons : [];
  const pre = coll.path + '/', n = coll.path.split('/').length + 1;
  let lista = [];
  for (const [p, o] of D) if (p.startsWith(pre) && p.split('/').length === n) lista.push({ p, o: { ...o, __id: p.slice(pre.length) } });
  for (const c of cons) if (c.k === 'where') lista = lista.filter(x => passa(x.o, c));
  const ords = cons.filter(c => c.k === 'order');
  if (ords.length) {
    lista = lista.filter(x => ords.every(c => pegar(x.o, c.f) !== undefined));
    lista.sort((a, b) => { for (const c of ords) { const r = comparar(pegar(a.o, c.f), pegar(b.o, c.f)); if (r) return c.dir === 'desc' ? -r : r; } return 0; });
  } else lista.sort((a, b) => a.p < b.p ? -1 : 1);
  const lim = cons.find(c => c.k === 'limit'), limL = cons.find(c => c.k === 'limitLast');
  if (lim) lista = lista.slice(0, lim.n); if (limL) lista = lista.slice(-limL.n);
  return lista.map(x => new DocumentSnapshot(new DocumentReference(x.p), D.get(x.p)));
}
export async function getDoc(ref) { return new DocumentSnapshot(ref, D.get(ref.path)); }
export const getDocFromServer = getDoc, getDocFromCache = getDoc;
export async function getDocs(q) { return new QuerySnapshot(q, rodar(q)); }
export const getDocsFromServer = getDocs, getDocsFromCache = getDocs;
export async function getCountFromServer(q) { const n = rodar(q).length; return { data: () => ({ count: n }) }; }
export const getCountFromCache = getCountFromServer;
export const getAggregateFromServer = async (q) => ({ data: () => ({ count: rodar(q).length }) });

// ---------- escutas ----------
const escutas = new Set();
export function onSnapshot(alvo, ...args) {
  let next, erro;
  if (typeof args[0] === 'object' && args[0] && !('next' in args[0]) && typeof args[1] === 'function') args = args.slice(1);
  if (typeof args[0] === 'function') { next = args[0]; erro = args[1]; }
  else if (args[0] && typeof args[0] === 'object') { next = args[0].next; erro = args[0].error; }
  const e = { alvo, next, erro, assin: null, prev: null, vivo: true };
  escutas.add(e);
  setTimeout(() => emitir(e, true), 0);
  return () => { e.vivo = false; escutas.delete(e); };
}
function emitir(e, primeira) {
  if (!e.vivo || typeof e.next !== 'function') return;
  try {
    if (e.alvo.type === 'document') {
      const d = D.get(e.alvo.path), assin = (ver.get(e.alvo.path) || 0) + ':' + (d !== undefined);
      if (!primeira && assin === e.assin) return;
      e.assin = assin; e.next(new DocumentSnapshot(e.alvo, d));
    } else {
      const docs = rodar(e.alvo), assin = docs.map(d => d.id + '@' + (ver.get(d.ref.path) || 0)).join('|');
      if (!primeira && assin === e.assin) return;
      const antes = e.prev || new Map(), agora = new Map(docs.map(d => [d.ref.path, ver.get(d.ref.path) || 0])), m = [];
      docs.forEach((d, i) => { if (!antes.has(d.ref.path)) m.push({ type: 'added', doc: d, oldIndex: -1, newIndex: i }); else if (antes.get(d.ref.path) !== agora.get(d.ref.path)) m.push({ type: 'modified', doc: d, oldIndex: i, newIndex: i }); });
      for (const p of antes.keys()) if (!agora.has(p)) m.push({ type: 'removed', doc: new DocumentSnapshot(new DocumentReference(p), undefined), oldIndex: 0, newIndex: -1 });
      e.assin = assin; e.prev = agora;
      e.next(new QuerySnapshot(e.alvo, docs, m));
    }
  } catch (err) { console.warn('demo onSnapshot', err); if (e.erro) try { e.erro(err); } catch (x) {} }
}
let _av = null;
function agendarAvisos() {
  if (_av) return;
  _av = setTimeout(() => {
    _av = null; const ps = [...mudados]; mudados.clear();
    for (const e of [...escutas]) {
      const base = e.alvo.type === 'document' ? e.alvo.path : (e.alvo.type === 'query' ? e.alvo.coll.path : e.alvo.path) + '/';
      if (ps.some(p => e.alvo.type === 'document' ? p === base : p.startsWith(base))) emitir(e, false);
    }
  }, 0);
}
export function enableIndexedDbPersistence() { return Promise.resolve(); }
export function enableNetwork() { return Promise.resolve(); }
export function disableNetwork() { return Promise.resolve(); }
export function terminate() { return Promise.resolve(); }
export function clearIndexedDbPersistence() { return Promise.resolve(); }
export function waitForPendingWrites() { return Promise.resolve(); }
export const Timestamp = { now: () => ({ toMillis: () => Date.now(), toDate: () => new Date() }), fromMillis: ms => ({ toMillis: () => ms, toDate: () => new Date(ms) }) };
