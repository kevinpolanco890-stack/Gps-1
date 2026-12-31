const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const $ = s => document.querySelector(s);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset()*6e4).toISOString().slice(0,10); };
const daysAgo = d => d ? Math.floor((new Date(today()) - new Date(d)) / 86400000) : 999;
const isAv = g => g.status.startsWith('Disponible');
const isDFC = w => w.name.trim().toLowerCase() === 'dfc santiago';

const blank = () => ({
  logged:false, quick:false, me:null,
  wh:[{id:'w1',name:'On Real Time'},{id:'w2',name:'DFC Santiago'}],
  gps:[], sims:[], veh:[], tech:[{id:'t_kevin',name:'Kevin',tel:'',zone:'',status:'Activo'}],
  kevin:1, users:[], ship:[], log:[], seq:0, seqInv:0, lastBackup:'',
  invOpts:{gps:1,sims:1,veh:1}, companies:[], invoices:[]
});

let S, tab = 'Panel', cw = 'w1', whMode = 'gps', sel = new Set(), built = false, initDone = false, whF = '';
let histF = { from:'', to:'', type:'', tech:'', q:'' };

try { S = JSON.parse(localStorage.getItem(K)); } catch(e){}
if(!S || !S.wh) S = blank();
['companies','invoices','users','ship','log','gps','sims','veh','tech'].forEach(k => { if(!Array.isArray(S[k])) S[k] = []; });
if(S.me === undefined) S.me = null;
if(!S.invOpts) S.invOpts = { gps:1, sims:1, veh:1 };
if(S.lastBackup === undefined) S.lastBackup = '';
if(!S.kevin){ S.kevin = 1; if(!S.tech.some(t => /^kevin/i.test(t.name))) S.tech.push({id:uid(),name:'Kevin',tel:'',zone:'',status:'Activo'}); }

const wn = id => (S.wh.find(w => w.id === id) || {}).name || '—';
const G = id => S.gps.find(g => g.id === id);
const SM = id => S.sims.find(s => s.id === id);
const V = id => S.veh.find(v => v.id === id);
const TN = id => (S.tech.find(t => t.id === id) || {}).name || '';
const WO = () => S.wh.map(w => [w.id, w.name]);
const TO = () => S.tech.filter(t => t.status === 'Activo').map(t => [t.id, t.name]).concat([['__new','+ Agregar técnico nuevo…']]);
const isNT = f => Array.isArray(f.opts) && f.opts.some(o => o[0] === '__new');
const oh = l => l.map(([v,t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');

function meU(){ return (S.users || []).find(u => u.id === S.me) || null; }
function role(){ return meU() ? meU().role : 'Consulta'; }
function can(perm){
  const r = role();
  if(perm === 'owner') return r === 'Propietario';
  if(perm === 'acc') return r === 'Propietario' || r === 'Administrador';
  if(perm === 'del') return r === 'Propietario' || r === 'Administrador';
  return r !== 'Consulta';
}

function addLog(type, veh, imei, tech, reason, notes, date){
  let by = 'Sistema';
  try { const u = meU(); by = u ? u.name : (S.quick ? 'Modo Rápido' : 'Sistema'); } catch(e){}
  S.log.push({ id:uid(), date:date||today(), type, veh, imei, tech, reason, notes, by });
}

function commit(){
  try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
  syncToCloud();
  app();
}

function toast(m){
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = m;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

function modal(h){
  $('#modal').innerHTML = `<div class="backdrop" onclick="if(event.target===this)closeM()"><div class="sheet">${h}</div></div>`;
}
function closeM(){ $('#modal').innerHTML = ''; }

function saveFile(name, data, mime){
  const blob = new Blob([data], { type: mime || 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- FIRESTORE SYNC ---------- */
function stopRealtime(){
  rtUnsubs.forEach(u => { try { u(); } catch(e){} });
  rtUnsubs = [];
  rtStarted = false;
}

function chunkWriter(){
  let b = fbDb.batch(), ops = 0, promises = [];
  return {
    set: (ref, data) => { b.set(ref, data); ops++; if(ops >= 400){ promises.push(b.commit().catch(e => console.warn('Batch', e))); b = fbDb.batch(); ops = 0; } },
    del: ref => { b.delete(ref); ops++; if(ops >= 400){ promises.push(b.commit().catch(e => console.warn('Batch', e))); b = fbDb.batch(); ops = 0; } },
    commit: async () => { if(ops > 0) promises.push(b.commit()); await Promise.all(promises); }
  };
}

async function syncToCloud(){
  if(S.quick || !fbDb || !fbAuth || !fbAuth.currentUser || !initDone) return;
  if(role() === 'Consulta') return;
  if(syncing){ needSync = true; return; }
  syncing = true;
  try {
    const w = chunkWriter();
    w.set(fbDb.collection('config').doc('main'), {
      wh:S.wh, seq:S.seq, seqInv:S.seqInv, invOpts:S.invOpts, lastBackup:S.lastBackup, kevin:S.kevin
    });
    const nextCols = {};
    CLOUD_COLS.forEach(col => {
      const arr = S[col] || [], prev = LAST_SYNC.cols[col] || {}, cur = {};
      arr.forEach(item => {
        const str = JSON.stringify(item);
        cur[item.id] = str;
        if(prev[item.id] !== str) w.set(fbDb.collection(col).doc(item.id), item);
      });
      Object.keys(prev).forEach(id => { if(!cur[id]) w.del(fbDb.collection(col).doc(id)); });
      nextCols[col] = cur;
    });
    await w.commit();
    CLOUD_COLS.forEach(col => { LAST_SYNC.cols[col] = nextCols[col]; });
    if(SYNC_STATUS.state === 'err') setStatus('ok','Sincronizado con Firestore');
  } catch(e){
    console.warn('Sync error', e);
    setStatus('err','Error al guardar: ' + (e.code || e.message), e.message || '');
    showErrOnce(e,'Guardar');
  }
  syncing = false;
  if(needSync){ needSync = false; syncToCloud(); }
}

function startRealtime(){
  if(S.quick || !fbDb || rtStarted || !fbAuth || !fbAuth.currentUser) return;
  rtStarted = true;
  rtUnsubs.push(fbDb.collection('config').doc('main').onSnapshot(d => {
    if(d.exists){
      const x = d.data();
      ['wh','seq','seqInv','invOpts','lastBackup','kevin'].forEach(k => { if(x[k] !== undefined) S[k] = x[k]; });
      if(!S.wh.find(w => w.id === cw)) cw = S.wh[0]?.id || 'w1';
    }
    try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
    setStatus('ok','Tiempo real activo · config');
    if(built) renderMain();
  }, e => {
    setStatus('err','Error config: ' + (e.code || e.message), e.message || '');
    showErrOnce(e,'Config');
  }));
  rtUnsubs.push(fbDb.collection('users').onSnapshot(snap => {
    S.users = snap.docs.map(d => ({ id:d.id, ...d.data() }));
    const u = meU();
    if(u && u.scopeWh && u.scopeWh !== 'all') cw = u.scopeWh;
    if(built) renderMain();
  }, e => {
    setStatus('err','Error usuarios: ' + (e.code || e.message));
    showErrOnce(e,'Usuarios');
  }));
  CLOUD_COLS.forEach(col => {
    rtUnsubs.push(fbDb.collection(col).onSnapshot(snap => {
      S[col] = snap.docs.map(d => ({ id:d.id, ...d.data() }));
      const cur = {}; S[col].forEach(it => { cur[it.id] = JSON.stringify(it); });
      LAST_SYNC.cols[col] = cur;
      try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
      if(built) renderMain();
    }, e => {
      setStatus('err','Error en ' + col + ': ' + (e.code || e.message));
      showErrOnce(e,col);
    }));
  });
}

async function initCloud(){
  if(S.quick || !fbDb || !fbAuth || !fbAuth.currentUser) return;
  try {
    setStatus('warn','Conectando con Firestore…');
    const cfg = await fbDb.collection('config').doc('main').get();
    if(!cfg.exists){
      const prev = initDone; initDone = true;
      try { await syncToCloud(); } finally { initDone = prev; }
    } else {
      const x = cfg.data();
      ['wh','seq','seqInv','invOpts','lastBackup','kevin'].forEach(k => { if(x[k] !== undefined) S[k] = x[k]; });
    }
    setStatus('ok','Conectado · activando tiempo real');
  } catch(e){
    setStatus('err','Error al leer Firestore: ' + (e.code || e.message), e.message || '');
    showErrOnce(e,'Firestore');
  }
  initDone = true;
  startRealtime();
}

/* ---------- MODAL DIAGNÓSTICO ---------- */
function diagModal(){
  const u = fbAuth && fbAuth.currentUser;
  modal(`<div class="sheet-head"><h3>Estado de conexión</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
   <div class="kv">
    <div><span>Estado</span>${pill(SYNC_STATUS.state==='ok'?'Activo':SYNC_STATUS.state==='err'?'Perdido':'Conectando')}</div>
    <div><span>Mensaje</span><b style="font-size:12.5px">${esc(SYNC_STATUS.msg)}</b></div>
    <div><span>Modo</span><b>${S.quick ? 'Rápido (local)' : 'Nube (Firebase)'}</b></div>
    <div><span>Usuario</span><b style="font-size:12px">${esc(u ? u.email : (S.quick ? 'local' : 'No autenticado'))}</b></div>
    <div><span>UID</span><b class="mono" style="font-size:11px">${esc(u ? u.uid : (S.quick ? 'local' : '—'))}</b></div>
    <div><span>Rol</span><b>${esc(role())}</b></div>
   </div>
   <div class="actions">
    <button class="btn primary" onclick="forceReconnect()">🔄 Reconectar</button>
    <button class="btn" onclick="testFirestore()">🧪 Probar lectura</button>
    <button class="btn ghost full" onclick="closeM()">Cerrar</button>
   </div>`);
}

async function testFirestore(){
  if(S.quick) return toast('Modo Rápido no usa Firestore');
  if(!fbDb) return setStatus('err','Firestore no inicializado'), diagModal();
  try {
    setStatus('warn','Probando Firestore…');
    const t0 = Date.now();
    const d = await fbDb.collection('config').doc('main').get();
    setStatus('ok','Firestore OK (' + (Date.now() - t0) + ' ms)', d.exists ? 'config/main existe' : 'config/main no existe');
  } catch(e){
    setStatus('err','Error Firestore: ' + (e.code || e.message), e.message || '');
  }
  diagModal();
}

async function forceReconnect(){
  if(S.quick) return toast('Estás en Modo Rápido');
  if(!fbDb || !fbAuth || !fbAuth.currentUser) return setStatus('err','Sin sesión de Firebase'), diagModal();
  try {
    stopRealtime();
    try { await fbDb.enableNetwork(); } catch(e){}
    initDone = false;
    await initCloud();
    closeM();
  } catch(e){
    setStatus('err','Fallo al reconectar: ' + (e.code || e.message));
    diagModal();
  }
}