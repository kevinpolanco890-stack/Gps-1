const firebaseConfig = {
  apiKey: "AIzaSyCi-oYLHDVCd0IIMjqxilvzzyZUqFW28ZQ",
  authDomain: "gps-on-real-time-2090f.firebaseapp.com",
  databaseURL: "https://gps-on-real-time-2090f-default-rtdb.firebaseio.com",
  projectId: "gps-on-real-time-2090f",
  storageBucket: "gps-on-real-time-2090f.firebasestorage.app",
  messagingSenderId: "710464921188",
  appId: "1:710464921188:web:1ed1b4fde2aebc1e668971"
};

const K = 'gps_on_real_time_v2';
const XT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ORD = ['Disponible (Nuevo)','Disponible (Reacondicionado)','En Revisión / Dañado','Desinstalado'];
const CLOUD_COLS = ['gps','sims','veh','tech','companies','invoices','log','ship'];

const ROLES = {
  'Propietario': 'Control total, cuentas y eliminación.',
  'Administrador': 'Gestión completa excepto eliminar cuentas/ajustes críticos.',
  'Operador': 'Alta y edición operativa (GPS, SIMs, vehículos, envíos).',
  'Consulta': 'Solo lectura.'
};
const RK = { 'Consulta': 0, 'Operador': 1, 'Administrador': 2, 'Propietario': 3 };

let fbApp = null, fbAuth = null, fbDb = null;
let rtStarted = false, rtUnsubs = [];
let SYNC_STATUS = { state:'init', msg:'Iniciando…', extra:'', time:'' };
let LAST_ERR_TOAST = '';
let _pendingName = '';
let LAST_SYNC = { cols:{} }, syncing = false, needSync = false;

function setStatus(state, msg, extra){
  SYNC_STATUS = { state, msg, extra: extra || '', time: new Date().toLocaleTimeString() };
  const el = document.getElementById('syncbar');
  if(el){
    el.className = 'syncbar ' + (state === 'ok' ? 'ok' : state === 'err' ? 'err' : 'warn');
    el.innerHTML = `<span>${state==='ok'?'🟢':state==='err'?'🔴':'🟡'} ${esc(msg)}</span><span style="opacity:.75;font-size:11px">${esc(SYNC_STATUS.time)}</span>`;
    el.onclick = diagModal;
  }
}

function showErrOnce(e, prefix){
  const code = (e && (e.code || e.message)) || 'error';
  const key = prefix + code;
  if(LAST_ERR_TOAST !== key){
    LAST_ERR_TOAST = key;
    toast(prefix + ': ' + code);
    setTimeout(() => { LAST_ERR_TOAST = ''; }, 4000);
  }
}

try {
  if(window.firebase){
    fbApp = firebase.initializeApp(firebaseConfig);
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    fbAuth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});
    setStatus('warn','Firebase cargado · esperando sesión');
  } else {
    setStatus('err','Firebase no cargó (revise internet)');
  }
} catch(e){
  console.warn('Firebase init:', e);
  setStatus('err','Error al iniciar Firebase: ' + (e.code || e.message));
}