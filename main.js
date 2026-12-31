const ICO = {
  panel:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  box:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>`,
  car:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/></svg>`,
  building:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21V5a2 2 0 012-2h8a2 2 0 012 2v16"/><path d="M16 8h2a2 2 0 012 2v11"/><path d="M4 21h18"/></svg>`,
  more:`<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`
};


// Instalación PWA: registro del Service Worker y ayuda de instalación.
let _installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _installPrompt = e;
});

function initPWA(){
  try {
    const addMeta = (name, content) => {
      if(document.querySelector(`meta[name="${name}"]`)) return;
      const m = document.createElement('meta'); m.name = name; m.content = content; document.head.appendChild(m);
    };
    addMeta('apple-mobile-web-app-capable', 'yes');
    addMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
    addMeta('apple-mobile-web-app-title', 'GPS ON');
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('./sw.js').then(reg => { try { reg.update(); } catch(e){} }).catch(err => console.warn('Service Worker:', err));
    }
  } catch(e){ console.warn('PWA:', e); }
}

async function doInstall(){
  if(_installPrompt){
    _installPrompt.prompt();
    const result = await _installPrompt.userChoice;
    if(result.outcome === 'accepted') toast('App instalada');
    _installPrompt = null;
    return;
  }
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  modal(`<div class="sheet-head"><h3>Instalar app</h3><button class="icon-btn" onclick="closeM()">✕</button></div><p style="font-size:14px;color:var(--text-2);margin:0 0 12px">${isIOS ? 'En <b>Safari</b> toca <b>Compartir</b> → <b>Agregar a pantalla de inicio</b>.' : 'En <b>Chrome</b> toca el menú (⋮) → <b>Instalar app</b> o <b>Agregar a pantalla de inicio</b>.'}</p><div class="actions"><button class="btn primary full" onclick="closeM()">Entendido</button></div>`);
}

initPWA();

function themeIcon(){ return document.documentElement.getAttribute('data-theme') === 'light' ? '🌙' : '☀️'; }
function toggleTheme(){
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('gps_theme', next); } catch(e){}
  renderMain();
}

function openScanner(cb){
  if(!window.Html5Qrcode) return toast('Escáner no cargado');
  const m = document.createElement('div');
  m.id = 'scanModal'; m.className = 'backdrop'; m.style.alignItems = 'center';
  m.innerHTML = `<div class="sheet" style="max-width:420px"><div class="sheet-head"><h3>Escanear</h3><button class="icon-btn" onclick="closeScanner()">✕</button></div><div id="qr-reader"></div></div>`;
  document.body.appendChild(m);
  setTimeout(()=>{
    window._scanner = new Html5Qrcode('qr-reader');
    window._scanner.start({facingMode:'environment'}, {fps:10, qrbox:250}, txt => { closeScanner(); cb(txt.trim()); }, ()=>{}).catch(err => toast('Cámara: '+err));
  }, 180);
}
function closeScanner(){
  if(window._scanner){ try { window._scanner.stop().then(()=>{ try{window._scanner.clear()}catch(e){}; window._scanner=null; }); } catch(e){ window._scanner=null; } }
  document.getElementById('scanModal')?.remove();
}
function scanInto(id, after){
  openScanner(v => {
    const el = document.getElementById(id);
    if(el){ el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); }
    if(after) after();
  });
}

function shell(){
  $('#root').innerHTML = `<header class="topbar">
    <div class="brand">GPS <span>ON</span></div>
    <div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="q" oninput="renderMain()" placeholder="Buscar…"></div>
    <button class="icon-btn" onclick="scanInto('q')">📷</button>
    <button class="icon-btn" onclick="toggleTheme()" id="btnTheme">${themeIcon()}</button>
  </header>
  <div id="syncbar" class="syncbar warn"><span>🟡 Conectando…</span></div>
  <main id="main"></main>
  <nav class="tabbar" id="tabbar"></nav>`;
  setStatus(SYNC_STATUS.state, SYNC_STATUS.msg, SYNC_STATUS.extra);
}

function go(t){ tab = t; const q = $('#q'); if(q) q.value = ''; renderMain(); }
const tabGroup = t => ['Técnicos','Historial','Cuentas'].includes(t) ? 'Más' : t;

function renderMain(){
  const q = ($('#q')?.value || '').trim().toLowerCase();
  const th = document.getElementById('btnTheme'); if(th) th.innerHTML = themeIcon();
  const tabs = [['Panel','panel'],['Almacén','box'],['Vehículos','car'],['Empresas','building'],['Más','more']];
  const tb = $('#tabbar');
  if(tb) tb.innerHTML = tabs.map(([t,ic]) => `<button onclick="go('${t}')" class="${tabGroup(tab)===t&&!q?'on':''}">${ICO[ic]}<span>${t}</span></button>`).join('');
  const views = { Panel:dash, 'Almacén':whV, 'Vehículos':vehV, 'Empresas':compV, 'Más':moreV, 'Técnicos':techV, 'Historial':histV, 'Cuentas':accV };
  const m = $('#main');
  if(m) m.innerHTML = '<div class="page">' + (q ? searchV(q) : (views[tab] || dash)()) + '</div>';
}

function authView(){
  $('#root').innerHTML = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px">
    <div style="width:100%;max-width:360px">
      <div style="text-align:center;margin-bottom:22px">
        <div style="font-size:34px;font-weight:900;font-style:italic">GPS <span style="color:var(--brand)">ON</span></div>
        <div style="font-size:10px;letter-spacing:.4em;color:var(--text-2);font-style:italic">REAL TIME</div>
      </div>
      <div class="card" style="padding:20px">
        <h2 style="margin:0 0 14px;font-size:19px">Iniciar sesión / Crear cuenta</h2>
        <label class="field"><span>Nombre completo</span><input id="a0" class="input"></label>
        <label class="field"><span>Correo</span><input id="a1" type="email" class="input"></label>
        <label class="field"><span>Contraseña</span><input id="a2" type="password" class="input"></label>
        <p id="aerr" style="color:var(--red);font-size:13px;margin:0 0 8px"></p>
        <button class="btn primary block" onclick="doLogin()" style="margin-bottom:8px">Entrar / Registrarse</button>
        <button class="btn ghost block" onclick="enterQuickMode()">Entrar en modo rápido (local)</button>
      </div>
    </div>
  </div>`;
}

function enterQuickMode(){
  stopRealtime();
  initDone = false;
  S.quick = true; S.logged = true; S.me = 'local';
  S.users = [{id:'local',name:'Modo Rápido',email:'',role:'Propietario',scopeWh:'all'}];
  built = false;
  try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
  app();
}

async function doLogin(){
  const name = document.getElementById('a0')?.value.trim() || '';
  const email = document.getElementById('a1').value.trim().toLowerCase();
  const pass = document.getElementById('a2').value;
  const er = m => document.getElementById('aerr').textContent = m;
  if(!email || !pass) return er('Complete correo y contraseña');
  if(pass.length < 6) return er('Mínimo 6 caracteres');
  if(!fbAuth) return er('Firebase no cargó');
  _pendingName = name;
  try {
    try { await fbAuth.signInWithEmailAndPassword(email, pass); }
    catch(e){
      if(e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential'){
        try { await fbAuth.createUserWithEmailAndPassword(email, pass); }
        catch(e2){ return er(e2.code === 'auth/email-already-in-use' ? 'Correo o contraseña incorrectos' : (e2.message||'Error')); }
      } else if(e.code === 'auth/wrong-password'){
        return er('Contraseña incorrecta');
      } else throw e;
    }
  } catch(e){
    if(e.code === 'auth/firebase-app-check-token-is-invalid'){
      return er('Desactiva "Forzar" en Firebase Console → App Check → APIs → Authentication.');
    }
    if(e.code === 'auth/network-request-failed'){
      return er('Error de red: revisa conexión, DNS/VPN o bloqueadores.');
    }
    er(e.message || 'Error de acceso');
  }
}

async function out(){
  stopRealtime();
  S.quick = false; S.logged = false; S.me = null; initDone = false; built = false;
  S.users = (S.users||[]).filter(u => u.id !== 'local');
  try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
  if(fbAuth) await fbAuth.signOut();
  tab = 'Panel'; app();
}

function app(){
  if(fbAuth && fbAuth.currentUser && !S.quick){
    S.logged = true; S.me = fbAuth.currentUser.uid;
  }
  if(!S.logged || (!S.quick && fbAuth && !fbAuth.currentUser)){
    built = false; authView(); return;
  }
  if(!S.wh.find(w => w.id === cw)) cw = S.wh[0].id;
  if(!built){ shell(); built = true; }
  renderMain();
}

if(fbAuth){
  fbAuth.onAuthStateChanged(async user => {
    if(user){
      S.quick = false; S.logged = true; S.me = user.uid;
      S.users = (S.users||[]).filter(u => u.id !== 'local');
      try {
        const ref = fbDb.collection('users').doc(user.uid);
        const snap = await ref.get();
        const nm = _pendingName || user.displayName || (user.email ? user.email.split('@')[0] : 'Usuario');
        _pendingName = '';
        let profile;
        if(!snap.exists){
          let isFirst = false;
          try { const all = await fbDb.collection('users').limit(1).get(); isFirst = all.empty; } catch(_){}
          profile = { name: nm, email: user.email || '', role: isFirst ? 'Propietario' : 'Consulta', scopeWh: 'all' };
          await ref.set(profile);
        } else {
          profile = snap.data();
        }
        const entry = { id:user.uid, ...profile };
        S.users = S.users.some(u => u.id === user.uid) ? S.users.map(u => u.id === user.uid ? entry : u) : S.users.concat([entry]);
        try { localStorage.setItem(K, JSON.stringify(S)); } catch(e){}
      } catch(e){
        console.warn('profile', e);
        setStatus('err','Error perfil: ' + (e.code || e.message));
      }
      stopRealtime();
      await initCloud();
      built = false;
      app();
    } else if(!S.quick){
      stopRealtime(); built = false; initDone = false;
      authView();
    }
  });
}

document.addEventListener('visibilitychange', () => {
  if(!S.quick && !document.hidden && fbDb && fbAuth && fbAuth.currentUser) syncToCloud();
});

window.addEventListener('online', () => {
  setStatus('ok','Conexión restablecida');
  if(!S.quick && fbDb && fbAuth && fbAuth.currentUser) syncToCloud();
});
window.addEventListener('offline', () => setStatus('err','Sin conexión'));

app();