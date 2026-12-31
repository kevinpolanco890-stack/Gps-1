const pill = s => {
  const c = s.startsWith('Disp') || s === 'Activa en GPS' || s === 'Activo' || s === 'Emitida'
    ? 'g' : s === 'Instalado' || s.startsWith('Activo /') ? 'b'
    : s.startsWith('Enviado') || s === 'En tránsito' ? 'y'
    : s === 'Desinstalado' || s === 'Inactivo' || s === 'Perdido' ? 'm' : 'r';
  return `<span class="pill ${c}">${esc(s)}</span>`;
};
const secTitle = t => `<div class="section-title">${t}</div>`;
const statCard = (v,l) => `<div class="stat"><div class="stat-v">${v}</div><div class="stat-l">${l}</div></div>`;
const rowLink = (t,s,ic,act) => `<div class="row" onclick="${act}"><div class="row-ic">${ic}</div><div class="row-main"><div class="row-t">${t}</div>${s?`<div class="row-s">${s}</div>`:''}</div><div class="row-r chev">›</div></div>`;
const rowLog = l => `<div class="row" style="cursor:default;align-items:flex-start"><div class="row-ic">${l.type.startsWith('Instal')?'🔧':l.type.startsWith('Desinst')?'📤':l.type.startsWith('Cambio')?'🔄':l.type.startsWith('Enví')?'📦':l.type.startsWith('Fact')?'🧾':l.type.startsWith('Alta')?'✨':l.type.startsWith('Elimin')?'🗑':'•'}</div><div class="row-main"><div class="row-t" style="font-size:14px">${esc(l.type)}</div><div class="row-s" style="white-space:normal">${esc(l.date)}${l.veh?' · '+esc(l.veh):''}${l.imei?' · '+esc(l.imei):''}${l.tech?' · '+esc(l.tech):''}${l.notes?' · '+esc(l.notes):''}${l.by?' · por '+esc(l.by):''}</div></div></div>`;

function rowGps(g){
  return `<div class="row" onclick="gpsSheet('${g.id}')"><div class="row-ic">${g.status.startsWith('Disponible')?'📦':g.status==='Desinstalado'?'📥':'🛰'}</div><div class="row-main"><div class="row-t mono">${esc(g.imei)}</div><div class="row-s">${esc(g.model)}${g.sim&&SM(g.sim)?' · SIM '+esc(SM(g.sim).num):' · sin SIM'}</div></div><div class="row-r">${pill(g.status)}</div></div>`;
}
function rowGpsSel(g){
  return `<div class="row" onclick="gpsSheet('${g.id}')"><input type="checkbox" style="width:18px;height:18px;accent-color:var(--accent)" onclick="event.stopPropagation();toggleSel('${g.id}',this.checked)" ${sel.has(g.id)?'checked':''}><div class="row-ic">📦</div><div class="row-main"><div class="row-t mono">${esc(g.imei)}</div><div class="row-s">${esc(g.model)}${g.sim&&SM(g.sim)?' · SIM '+esc(SM(g.sim).num):' · sin SIM'}</div></div><div class="row-r">${pill(g.status)}</div></div>`;
}
function rowSim(s){
  const g = S.gps.find(x => x.sim === s.id);
  return `<div class="row" onclick="simSheet('${s.id}')"><div class="row-ic">📱</div><div class="row-main"><div class="row-t">${esc(s.num)}</div><div class="row-s">${esc(s.op)}${g?' · GPS '+esc(g.imei):''}${s.plan?' · '+esc(s.plan):''}</div></div><div class="row-r">${pill(s.status)}</div></div>`;
}
function rowVeh(v){
  const g = v.gps && G(v.gps), c = v.companyId && S.companies.find(x => x.id === v.companyId);
  return `<div class="row" onclick="vehSheet('${v.id}')"><div class="row-ic" style="font-weight:800;font-size:11px;color:var(--brand)">${esc(v.code.replace('VEH-',''))}</div><div class="row-main"><div class="row-t">${esc(v.placa)} · ${esc(v.marca)} ${esc(v.modelo)}</div><div class="row-s">${c?esc(c.name):esc(v.cliente||'—')}${g?' · GPS '+esc(g.imei):' · sin GPS'}</div></div><div class="row-r">${pill(v.status)}</div></div>`;
}
function rowTech(t){
  const n = S.log.filter(l => l.tech === t.name && l.type === 'Instalación').length;
  return `<div class="row" onclick="techSheet('${t.id}')"><div class="row-ic">👷</div><div class="row-main"><div class="row-t">${esc(t.name)}</div><div class="row-s">${esc(t.tel||'—')}${t.zone?' · '+esc(t.zone):''} · ${n} instalaciones</div></div><div class="row-r">${pill(t.status)}</div></div>`;
}
function rowCompany(c){
  const n = S.veh.filter(v => v.companyId === c.id).length;
  const inv = S.invoices.filter(i => i.companyId === c.id).length;
  return `<div class="row" onclick="compDetail('${c.id}')"><div class="row-ic">🏢</div><div class="row-main"><div class="row-t">${esc(c.name)}</div><div class="row-s">${n} vehículo${n===1?'':'s'} · ${inv} factura${inv===1?'':'s'}${c.rnc?' · '+esc(c.rnc):''}</div></div><div class="row-r chev">›</div></div>`;
}

/* ---------- VISTAS PRINCIPALES ---------- */
function dash(){
  const stock = S.gps.filter(isAv).length;
  const vehA = S.veh.filter(v => v.status === 'Activo / Instalado').length;
  const simA = S.sims.filter(s => s.status === 'Disponible').length;
  const ship = S.ship.filter(s => s.status === 'En tránsito').length;
  return `<div class="page-head"><h1>Panel</h1><p class="sub">${esc(meU()?meU().name:'Modo Rápido')} · ${esc(role())} · <span onclick="diagModal()" style="text-decoration:underline;cursor:pointer">${SYNC_STATUS.state==='ok'?'Tiempo real':'Estado sync'}</span></p></div>
  <div class="grid-2" style="margin-bottom:4px">${statCard(stock,'GPS disponibles')}${statCard(vehA,'Vehículos activos')}${statCard(simA,'SIMs disponibles')}${statCard(ship,'En tránsito')}</div>
  ${alerts()}
  ${secTitle('Acciones rápidas')}
  <div class="quick"><button class="btn primary" onclick="newVeh()">+ Vehículo</button><button class="btn" onclick="newGps()">+ GPS</button><button class="btn" onclick="newCompany()">+ Empresa</button><button class="btn" onclick="backup()">💾 Respaldo</button></div>
  ${secTitle('Últimos movimientos')}
  <div class="card">${S.log.slice(-5).reverse().map(rowLog).join('')||'<div class="empty">Sin registros</div>'}</div>`;
}

function alerts(){
  const A = [];
  const sinSim = S.gps.filter(g => isAv(g) && !g.sim);
  if(sinSim.length) A.push({ i:'📵', t:sinSim.length+' GPS disponibles sin SIM', a:"go('Almacén')" });
  const sinGPS = S.veh.filter(v => !v.gps);
  if(sinGPS.length) A.push({ i:'🚗', t:sinGPS.length+' vehículos sin GPS', a:"go('Vehículos')" });
  S.wh.forEach(w => {
    const low = S.gps.filter(g => g.wh === w.id && isAv(g)).length;
    if(low < 3) A.push({ i:'⚠️', t:'Stock bajo en '+w.name, a:`cw='${w.id}';go('Almacén')` });
  });
  if(!A.length) return '';
  return `${secTitle('Requiere atención')}<div class="card" style="margin-bottom:4px">${A.map(x => `<div class="row" onclick="${x.a}"><div class="row-ic">${x.i}</div><div class="row-main"><div class="row-t" style="font-size:14px;font-weight:500">${esc(x.t)}</div></div><div class="row-r chev">›</div></div>`).join('')}</div>`;
}

function whV(){
  const u = meU();
  if(u && u.scopeWh && u.scopeWh !== 'all' && S.wh.find(w => w.id === u.scopeWh)) cw = u.scopeWh;
  const w = S.wh.find(x => x.id === cw) || S.wh[0];
  return `<div class="page-head"><h1>Almacén</h1><p class="sub">${esc(w.name)}</p></div>
  <div class="seg" style="margin-bottom:10px">${S.wh.filter(x => !u || !u.scopeWh || u.scopeWh === 'all' || x.id === u.scopeWh).map(x => `<button class="${x.id===cw?'on':''}" onclick="cw='${x.id}';whF='';renderMain()">${esc(x.name)}</button>`).join('')}</div>
  <div class="seg" style="margin-bottom:14px"><button class="${whMode==='gps'?'on':''}" onclick="whMode='gps';renderMain()">GPS</button><button class="${whMode==='sim'?'on':''}" onclick="whMode='sim';renderMain()">SIMs</button></div>
  ${whMode==='gps'?gpsWhHTML(w):simWhHTML(w)}`;
}

function gpsWhHTML(w){
  const all = S.gps.filter(g => g.wh === w.id && g.status !== 'Instalado' && g.status !== 'Enviado a Santo Domingo');
  const avail = all.filter(isAv), des = all.filter(g => g.status === 'Desinstalado'), oth = all.filter(g => !isAv(g) && g.status !== 'Desinstalado');
  const tr = S.ship.filter(s => s.status === 'En tránsito' && s.from === w.id), d = isDFC(w);
  return `<div class="grid-3" style="margin-bottom:10px">${statCard(avail.length,'Disponibles')}${statCard(des.length,'Desinstalados')}${statCard(oth.length,'Revisión')}</div>
  <div class="quick" style="margin-bottom:6px"><button class="btn primary" onclick="invMenu('${w.id}')">🖨 Inventario</button>${d?`<button class="btn" onclick="sendSD()">📦 Enviar SD</button>`:`<button class="btn" onclick="newWh()">+ Almacén</button>`}</div>
  <div class="chips" style="margin-top:8px"><button class="chip ${!whF?'on':''}" onclick="whF='';renderMain()">Todos</button>${ORD.map(s => `<button class="chip ${whF===s?'on':''}" onclick="whF='${s}';renderMain()">${s.replace('Disponible (','').replace(')','').replace('En Revisión / ','')}</button>`).join('')}</div>
  ${secTitle('Disponibles y en revisión')}
  ${(avail.concat(oth).filter(g => !whF || g.status === whF).length) ? `<div class="card">${avail.concat(oth).filter(g => !whF || g.status === whF).map(g => d && isAv(g) ? rowGpsSel(g) : rowGps(g)).join('')}</div>` : '<div class="empty">Sin dispositivos</div>'}
  ${des.length ? `${secTitle('Desinstalados')}<div class="card">${des.map(rowGps).join('')}</div>` : ''}
  ${tr.length ? `${secTitle('En tránsito a Santo Domingo')}<div class="card">${tr.map(s => { const g = G(s.gps); return `<div class="row" onclick="shipSheet('${s.id}')"><div class="row-ic">📦</div><div class="row-main"><div class="row-t mono">${esc(g.imei)}</div><div class="row-s">${esc(g.model)} · ${esc(s.date)} · ${esc(s.carrier)}</div></div><div class="row-r chev">›</div></div>`; }).join('')}</div>` : ''}`;
}

function toggleSel(id, ck){ if(ck) sel.add(id); else sel.delete(id); }

function simWhHTML(w){
  const gpsIds = new Set(S.gps.filter(g => g.wh === w.id).map(g => g.id));
  const list = S.sims.filter(s => {
    const g = S.gps.find(x => x.sim === s.id);
    return g ? gpsIds.has(g.id) : (s.status === 'Disponible' || s.status === 'Suspendida');
  });
  return `<div class="quick" style="margin-bottom:10px"><button class="btn primary" onclick="newSim()">+ Nueva SIM</button><button class="btn" onclick="go('Panel')">Volver</button></div>${secTitle('SIMs del almacén ('+list.length+')')}${list.length?`<div class="card">${list.map(rowSim).join('')}</div>`:'<div class="empty">Sin SIMs</div>'}`;
}

function vehV(){
  return `<div class="page-head"><h1>Vehículos</h1><p class="sub">${S.veh.length} registrados</p></div><div class="quick" style="margin-bottom:10px"><button class="btn primary" onclick="newVeh()">+ Nuevo vehículo</button><button class="btn" onclick="go('Empresas')">Empresas</button></div>${S.veh.length?`<div class="card">${S.veh.map(rowVeh).join('')}</div>`:'<div class="empty">Sin vehículos</div>'}`;
}
function compV(){
  return `<div class="page-head"><h1>Empresas</h1><p class="sub">${S.companies.length} empresa(s) · ${S.invoices.length} factura(s)</p></div><div class="quick" style="margin-bottom:10px"><button class="btn primary" onclick="newCompany()">+ Nueva empresa</button><button class="btn" onclick="go('Vehículos')">Vehículos</button></div>${S.companies.length?`<div class="card">${S.companies.map(rowCompany).join('')}</div>`:'<div class="empty">Crea una empresa para agrupar vehículos y facturas.</div>'}`;
}
function moreV(){
  return `<div class="page-head"><h1>Más</h1><p class="sub">${esc(meU()?meU().name:'Modo Rápido')} · ${esc(role())}</p></div>
  ${secTitle('Gestión')}<div class="card" style="margin-bottom:10px">${rowLink('Técnicos',S.tech.length+' registrados','👷',"go('Técnicos')")}${rowLink('Historial',S.log.length+' movimientos','🕘',"go('Historial')")}${can('acc')?rowLink('Cuentas',S.users.length+' usuarios','👤',"go('Cuentas')"):''}</div>
  ${secTitle('Datos')}<div class="card" style="margin-bottom:10px">${rowLink('Respaldo y exportación','Excel / JSON','💾','backup()')}${can('owner')?rowLink('Cargar datos de prueba','Solo propietario','🧪','demo()'):''}</div>
  ${secTitle('Sistema')}<div class="card" style="margin-bottom:10px">${rowLink('Estado de conexión','Firebase · Firestore','📡','diagModal()')}${rowLink('Tema',themeIcon(),'🎨','toggleTheme()')}${rowLink('Instalar como app','PWA / APK','📲','doInstall()')}${rowLink('Cerrar sesión','','🚪','out()')}</div>`;
}
function backHead(t, s){ return `<div class="page-head"><button class="btn ghost sm" onclick="go('Más')" style="margin-bottom:10px">‹ Más</button><h1>${t}</h1><p class="sub">${s}</p></div>`; }
function techV(){
  return `${backHead('Técnicos',S.tech.length+' registrados')}<div class="quick" style="margin-bottom:10px"><button class="btn primary" onclick="newTech()">+ Nuevo técnico</button><button class="btn" onclick="go('Más')">Volver</button></div>${S.tech.length?`<div class="card">${S.tech.map(rowTech).join('')}</div>`:'<div class="empty">Sin técnicos</div>'}`;
}

function histFilt(){
  let L = S.log.slice().reverse();
  if(histF.from) L = L.filter(l => l.date >= histF.from);
  if(histF.to) L = L.filter(l => l.date <= histF.to);
  if(histF.type) L = L.filter(l => l.type === histF.type);
  if(histF.tech) L = L.filter(l => l.tech === histF.tech);
  if(histF.q){ const q = histF.q.toLowerCase(); L = L.filter(l => [l.veh,l.imei,l.tech,l.reason,l.notes,l.by].some(x => String(x||'').toLowerCase().includes(q))); }
  return L;
}
function histListHTML(){
  const L = histFilt();
  return L.length ? `<div class="card">${L.map(rowLog).join('')}</div>` : '<div class="empty">Sin registros</div>';
}
function histV(){
  const types = [...new Set(S.log.map(l => l.type))].sort();
  const techs = [...new Set(S.log.map(l => l.tech).filter(Boolean))].sort();
  return `${backHead('Historial',histFilt().length+' de '+S.log.length+' registros')}
  <div class="card" style="padding:12px;margin-bottom:10px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <label class="field" style="margin:0"><span>Desde</span><input type="date" class="input" value="${histF.from}" onchange="histF.from=this.value;renderMain()"></label>
      <label class="field" style="margin:0"><span>Hasta</span><input type="date" class="input" value="${histF.to}" onchange="histF.to=this.value;renderMain()"></label>
      <label class="field" style="margin:0"><span>Tipo</span><select class="select" onchange="histF.type=this.value;renderMain()"><option value="">Todos</option>${types.map(t=>`<option ${histF.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="field" style="margin:0"><span>Técnico</span><select class="select" onchange="histF.tech=this.value;renderMain()"><option value="">Todos</option>${techs.map(t=>`<option ${histF.tech===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label>
    </div>
    <label class="field" style="margin:8px 0 0"><span>Buscar</span><input class="input" value="${esc(histF.q)}" oninput="histF.q=this.value;document.getElementById('histList').innerHTML=histListHTML()"></label>
    <div class="actions" style="margin-top:10px"><button class="btn ghost full" onclick="exportHist()">Exportar Excel</button></div>
  </div><div id="histList">${histListHTML()}</div>`;
}

function accV(){
  if(!can('acc')) return '<div class="empty">Sin permiso</div>';
  const mr = RK[role()], lo = u => RK[u.role] < mr;
  return `${backHead('Cuentas',S.users.length+' usuarios')}
  <div class="quick" style="margin-bottom:10px"><button class="btn primary" onclick="newAcc()">+ Nueva cuenta</button><button class="btn" onclick="go('Más')">Volver</button></div>
  ${secTitle('Roles')}<div class="card" style="padding:12px;margin-bottom:10px;font-size:12.5px;color:var(--text-2)">${Object.entries(ROLES).map(([r,d])=>`<div style="padding:3px 0"><b style="color:var(--text)">${r}:</b> ${d}</div>`).join('')}</div>
  ${secTitle('Usuarios')}<div class="card">${S.users.map(u=>`<div class="row" style="cursor:default"><div class="row-ic">👤</div><div class="row-main"><div class="row-t">${esc(u.name)}</div><div class="row-s">${esc(u.email)}${u.scopeWh&&u.scopeWh!=='all'?' · Almacén: '+esc(wn(u.scopeWh)):''}</div></div><div class="row-r"><span class="pill y">${esc(u.role)}</span></div></div><div style="display:flex;gap:6px;padding:0 14px 12px;flex-wrap:wrap">${lo(u)?`<button class="btn sm" onclick="accRole('${u.id}')">Cambiar rol</button>`:''}${lo(u)?`<button class="btn sm" onclick="accWh('${u.id}')">Almacén</button>`:''}${u.id===S.me?`<button class="btn sm" onclick="accPw('${u.id}')">Mi contraseña</button>`:''}${lo(u)?`<button class="btn sm danger" onclick="accDel('${u.id}')">Eliminar perfil</button>`:''}</div>`).join('')}</div>`;
}

function searchV(q){
  const m = (...a) => a.some(x => String(x||'').toLowerCase().includes(q));
  const cs = S.companies.filter(c => m(c.name, c.rnc));
  const vs = S.veh.filter(v => m(v.placa, v.vin, v.code, v.cliente, v.marca, v.modelo) || (v.gps && G(v.gps) && m(G(v.gps).imei)));
  const gs = S.gps.filter(g => m(g.imei, g.model) || (g.sim && SM(g.sim) && m(SM(g.sim).num)));
  const ss = S.sims.filter(s => m(s.num, s.iccid));
  const sec = (t, rows) => rows.length ? `${secTitle(t+' ('+rows.length+')')}<div class="card">${rows.join('')}</div>` : '';
  return `<div class="page-head"><h1>Resultados</h1><p class="sub">"${esc(q)}"</p></div>`
    + sec('Empresas', cs.map(rowCompany))
    + sec('Vehículos', vs.map(rowVeh))
    + sec('GPS', gs.map(rowGps))
    + sec('SIMs', ss.map(rowSim));
}

/* ---------- HOJAS / DETALLE ---------- */
function gpsSheet(id){
  const g = G(id); if(!g) return;
  const mv = g.status !== 'Instalado' && g.status !== 'Enviado a Santo Domingo';
  modal(`<div class="sheet-head"><h3 class="mono" style="font-size:17px">${esc(g.imei)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>Modelo</span><b>${esc(g.model)}</b></div><div><span>Almacén</span><b>${esc(wn(g.wh))}</b></div><div><span>Estado</span>${pill(g.status)}</div><div><span>SIM</span><b>${g.sim&&SM(g.sim)?esc(SM(g.sim).num):'—'}</b></div></div>
  <div class="actions">${mv?(g.sim?`<button class="btn" onclick="unSim('${g.id}')">Quitar SIM</button>`:`<button class="btn primary" onclick="asSim('${g.id}')">Asignar SIM</button>`):''}${isAv(g)||g.status==='Desinstalado'?`<button class="btn" onclick="trf('${g.id}')">Transferir</button>`:''}${mv?`<button class="btn" onclick="stF('${g.id}')">Cambiar estado</button>`:''}<button class="btn" onclick="hist('g','${g.id}')">Historial</button>${mv?`<button class="btn danger full" onclick="delGps('${g.id}')">Eliminar GPS</button>`:''}</div>`);
}

function simSheet(id){
  const s = SM(id); if(!s) return;
  const g = S.gps.find(x => x.sim === s.id);
  modal(`<div class="sheet-head"><h3>${esc(s.num)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>Operadora</span><b>${esc(s.op)}</b></div><div><span>ICCID</span><b class="mono" style="font-size:12px">${esc(s.iccid)}</b></div>${s.plan?`<div><span>Plan</span><b>${esc(s.plan)}</b></div>`:''}<div><span>Estado</span>${pill(s.status)}</div><div><span>GPS</span><b class="mono">${g?esc(g.imei):'—'}</b></div></div>
  <div class="actions">${s.status==='Activa en GPS'?`<button class="btn ghost full" onclick="closeM()">Cerrar</button>`:`<button class="btn danger full" onclick="delSim('${s.id}')">Eliminar SIM</button>`}</div>`);
}

function vehSheet(id){
  const v = V(id); if(!v) return;
  const g = v.gps && G(v.gps), c = v.companyId && S.companies.find(x => x.id === v.companyId), s = g && g.sim && SM(g.sim);
  modal(`<div class="sheet-head"><h3>${esc(v.code)} · ${esc(v.placa)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>Vehículo</span><b>${esc(v.marca)} ${esc(v.modelo)} ${esc(v.anio||'')}</b></div>${c?`<div><span>Empresa</span><b>${esc(c.name)}</b></div>`:`<div><span>Cliente</span><b>${esc(v.cliente||'—')}</b></div>`}<div><span>VIN</span><b class="mono" style="font-size:12px">${esc(v.vin)}</b></div><div><span>Estado</span>${pill(v.status)}</div>${g?`<div><span>GPS</span><b class="mono">${esc(g.imei)}</b></div>`:''}${g?`<div><span>SIM</span><b>${s?esc(s.num):'—'}</b></div>`:''}</div>
  <div class="actions">${g?`<button class="btn" onclick="closeM();swap('${v.id}')">Cambiar GPS</button><button class="btn" onclick="closeM();unin('${v.id}')">Desinstalar</button>`:`<button class="btn primary full" onclick="closeM();inst('${v.id}')">Instalar GPS</button>`}<button class="btn ghost" onclick="closeM();hist('v','${v.id}')">Historial</button><button class="btn danger" onclick="closeM();delVeh('${v.id}')">Eliminar</button></div>`);
}

function techSheet(id){
  const t = S.tech.find(x => x.id === id); if(!t) return;
  const n = k => S.log.filter(l => l.tech === t.name && l.type === k).length;
  modal(`<div class="sheet-head"><h3>${esc(t.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>Teléfono</span><b>${esc(t.tel||'—')}</b></div><div><span>Zona</span><b>${esc(t.zone||'—')}</b></div><div><span>Estado</span>${pill(t.status)}</div><div><span>Instalaciones</span><b>${n('Instalación')}</b></div><div><span>Desinstalaciones</span><b>${n('Desinstalación')}</b></div></div>
  <div class="actions"><button class="btn" onclick="closeM();tgT('${t.id}')">${t.status==='Activo'?'Marcar Inactivo':'Marcar Activo'}</button><button class="btn" onclick="closeM();techReport('${t.id}')">Ver movimientos</button></div>`);
}

function shipSheet(id){
  const s = S.ship.find(x => x.id === id); if(!s) return;
  const g = G(s.gps);
  modal(`<div class="sheet-head"><h3>Envío a Santo Domingo</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>GPS</span><b class="mono">${esc(g.imei)}</b></div><div><span>Modelo</span><b>${esc(g.model)}</b></div><div><span>Fecha</span><b>${esc(s.date)}</b></div><div><span>Mensajero</span><b>${esc(s.carrier)}</b></div><div><span>Guía / Nota</span><b>${esc(s.note)}</b></div><div><span>Estado</span>${pill(s.status)}</div></div>
  <div class="actions"><button class="btn primary" onclick="closeM();recv('${s.id}')">✅ Confirmar recepción</button><button class="btn" onclick="closeM();ret('${s.id}')">↩️ Devolver al origen</button><button class="btn ghost full" onclick="closeM()">Cerrar</button></div>`);
}

function hist(k, id){
  const x = k === 'g' ? G(id) : V(id); if(!x) return;
  const L = S.log.filter(l => k === 'g' ? (l.imei||'').includes(x.imei) : l.veh === x.code).reverse();
  modal(`<div class="sheet-head"><h3>Historial</h3><button class="icon-btn" onclick="closeM()">✕</button></div><div class="card">${L.map(rowLog).join('')||'<div class="empty">Sin registros</div>'}</div>`);
}
function techReport(id){
  const t = S.tech.find(x => x.id === id); if(!t) return;
  const L = S.log.filter(l => l.tech === t.name).reverse();
  modal(`<div class="sheet-head"><h3>${esc(t.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div><div class="card">${L.map(rowLog).join('')||'<div class="empty">Sin registros</div>'}</div>`);
}

/* ---------- FORMULARIOS / ALTAS ---------- */
function form(title, F, ok, lab='Confirmar', msg='', perm){
  const need = perm || (lab === 'Eliminar' ? 'del' : 'write');
  if(!can(need)) return toast('Sin permiso para esta acción');
  const h = F.map((f,i) => {
    const t = f.t || 'text'; let el;
    if(t === 'select'){
      el = `<select id="f${i}" class="select">${oh((f.r?[['','— Seleccione —']]:[]).concat(f.opts))}</select>`;
      if(f.search) el = `<input id="s${i}" class="input" style="margin-bottom:6px" placeholder="Buscar…">` + el;
      if(isNT(f)) el += `<input id="n${i}" class="input hidden" style="margin-top:6px" placeholder="Nombre del nuevo técnico">`;
    } else if(t === 'textarea') el = `<textarea id="f${i}" class="textarea" rows="2"></textarea>`;
    else el = `<input id="f${i}" class="input" type="${t}" value="${esc(f.val||'')}">`;
    if(f.scan && t !== 'select' && t !== 'textarea') el = `<div style="display:flex;gap:8px">${el}<button type="button" class="icon-btn" style="flex:0 0 42px;height:42px" onclick="scanInto('f${i}')">📷</button></div>`;
    return `<label class="field"><span>${f.l}${f.r?' *':''}</span>${el}</label>`;
  }).join('');
  modal(`<div class="sheet-head"><h3>${title}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>${msg?`<p style="font-size:13px;color:var(--text-2);margin:0 0 12px">${msg}</p>`:''}${h}<p id="err" style="color:var(--red);font-size:13px;margin:0 0 8px"></p><div class="actions"><button class="btn ghost" onclick="closeM()">Cancelar</button><button class="btn primary" id="okb">${lab}</button></div>`);
  $('#okb').onclick = async () => {
    const v = F.map((f,i) => $('#f'+i).value.trim());
    const mi = F.findIndex((f,i) => f.r && !v[i]);
    if(mi >= 0) return $('#err').textContent = 'Complete: ' + F[mi].l;
    const e = await ok(v);
    if(e) return $('#err').textContent = e;
    closeM(); commit();
  };
}

function newWh(){ form('Nuevo almacén',[{l:'Nombre',r:1}],v=>{ if(S.wh.some(w=>w.name.toLowerCase()===v[0].toLowerCase())) return 'Ya existe'; S.wh.push({id:uid(),name:v[0]}); }); }
function newGps(){ form('Nuevo GPS',[{l:'IMEI',r:1,scan:1},{l:'Modelo',r:1},{l:'Almacén',t:'select',r:1,opts:WO()},{l:'Estado',t:'select',opts:[['Disponible (Nuevo)','Disponible (Nuevo)'],['Disponible (Reacondicionado)','Disponible (Reacondicionado)'],['Desinstalado','Desinstalado']]},{l:'Observaciones',t:'textarea'}],v=>{ if(S.gps.some(g=>g.imei===v[0])) return 'IMEI ya existe'; S.gps.push({id:uid(),imei:v[0],model:v[1],wh:v[2],status:v[3],sim:null,notes:v[4]}); addLog('Alta GPS','',v[0],'','',wn(v[2])); }); }
function newSim(){ form('Nueva SIM',[{l:'Número',r:1},{l:'ICCID',r:1,scan:1},{l:'Operadora',t:'select',opts:['Claro','Altice','Viva','Otra'].map(x=>[x,x])},{l:'Plan'},{l:'Estado',t:'select',opts:[['Disponible','Disponible'],['Suspendida','Suspendida']]}],v=>{ if(S.sims.some(s=>s.iccid===v[1])) return 'ICCID ya existe'; S.sims.push({id:uid(),num:v[0],iccid:v[1],op:v[2],plan:v[3],status:v[4]}); }); }
function newTech(){ form('Nuevo técnico',[{l:'Nombre',r:1},{l:'Teléfono',t:'tel'},{l:'Zona'}],v=>{ S.tech.push({id:uid(),name:v[0],tel:v[1],zone:v[2],status:'Activo'}); }); }
function tgT(id){ const t=S.tech.find(x=>x.id===id); if(t){ t.status = t.status==='Activo'?'Inactivo':'Activo'; commit(); } }
function newCompany(){ form('Nueva empresa',[{l:'Nombre',r:1},{l:'RNC'},{l:'Teléfono',t:'tel'},{l:'Correo',t:'email'},{l:'Dirección',t:'textarea'}],v=>{ if(!v[0]) return 'Nombre requerido'; S.companies.push({id:uid(),name:v[0],rnc:v[1],tel:v[2],email:v[3],address:v[4]}); addLog('Alta empresa','','','','',v[0]); },'Crear empresa'); }
function newVeh(){
  form('Nuevo vehículo',[{l:'Empresa (opcional)',t:'select',opts:[['','— Sin empresa —']].concat(S.companies.map(c=>[c.id,c.name]))},{l:'Marca',r:1},{l:'Modelo',r:1},{l:'Año',t:'number'},{l:'Color'},{l:'Placa',r:1},{l:'Chasis / VIN',r:1,scan:1},{l:'Tipo',t:'select',opts:['Carro','Yipeta','Furgoneta','Motor','Camión','Maquinaria'].map(x=>[x,x])},{l:'Ubicación / Relay'},{l:'Cliente'},{l:'Teléfono',t:'tel'}],v=>{
    if(S.veh.some(o=>o.placa.toLowerCase()===v[5].toLowerCase())) return 'Placa ya registrada';
    if(S.veh.some(o=>o.vin.toLowerCase()===v[6].toLowerCase())) return 'VIN ya registrado';
    const company = v[0] ? S.companies.find(c=>c.id===v[0]) : null;
    const cliente = v[9] || (company ? company.name : '');
    if(!company && !cliente) return 'Indica empresa o cliente';
    const code = 'VEH-' + String(++S.seq).padStart(3,'0');
    S.veh.push({id:uid(),code,marca:v[1],modelo:v[2],anio:v[3],color:v[4],placa:v[5],vin:v[6],tipo:v[7],loc:v[8],cliente,tel:v[10],status:'Desinstalado',gps:null,companyId:v[0]||null});
    addLog('Alta vehículo',code,'','','','Cliente: '+cliente);
  });
}

/* ---------- OPERACIONES ---------- */
function asSim(id){
  const a = S.sims.filter(s => s.status === 'Disponible');
  if(!a.length) return toast('No hay SIMs disponibles');
  form('Asignar SIM',[{l:'SIM',t:'select',r:1,opts:a.map(s=>[s.id,s.num+' · '+s.op])}],v=>{
    const g = G(id), s = SM(v[0]);
    g.sim = s.id; s.status = 'Activa en GPS'; addLog('Asignación SIM','',g.imei,'','',s.num);
  });
}
function unSim(id){
  form('Quitar SIM',[{l:'La SIM pasa a',t:'select',opts:[['Disponible','Disponible'],['Suspendida','Suspendida']]}],v=>{
    const g = G(id), s = SM(g.sim);
    if(!s) return;
    s.status = v[0]; g.sim = null; addLog('Retiro SIM','',g.imei,'','',s.num+' → '+v[0]);
  });
}
function trf(id){
  const g = G(id);
  form('Transferir almacén',[{l:'Destino',t:'select',r:1,opts:S.wh.filter(w=>w.id!==g.wh).map(w=>[w.id,w.name])},{l:'Responsable',r:1}],v=>{
    const f = wn(g.wh); g.wh = v[0]; addLog('Transferencia','',g.imei,v[1],'',f+' → '+wn(v[0]));
  });
}
function stF(id){
  const g = G(id);
  form('Cambiar estado',[{l:'Estado',t:'select',opts:ORD.concat(['Perdido']).map(x=>[x,x])}],v=>{
    g.status = v[0]; addLog('Cambio estado','',g.imei,'','',v[0]);
  });
}
function delGps(id){
  form('Eliminar GPS',[],()=>{
    const g = G(id);
    S.gps = S.gps.filter(x=>x.id!==id);
    addLog('Eliminación GPS','',g.imei);
  },'Eliminar','Se eliminará el GPS.');
}
function delSim(id){
  form('Eliminar SIM',[],()=>{
    const s = SM(id); if(!s) return;
    const g = S.gps.find(x=>x.sim===id); if(g) g.sim = null;
    S.sims = S.sims.filter(x=>x.id!==id);
    addLog('Eliminación SIM','','','','',s.num);
  },'Eliminar','Se eliminará la SIM.');
}
function delVeh(id){
  form('Eliminar vehículo',[],()=>{
    const v = V(id); if(!v) return;
    const g = v.gps && G(v.gps); if(g){ g.status = 'Desinstalado'; g.sim = null; }
    S.veh = S.veh.filter(x=>x.id!==id);
    addLog('Eliminación vehículo',v.code);
  },'Eliminar','Se eliminará el vehículo.');
}
function inst(id){
  const v = V(id); if(!v) return;
  const av = S.gps.filter(isAv);
  if(!av.length) return toast('No hay GPS disponibles');
  const opts = av.map(g => [g.id, g.imei + ' · ' + g.model]);
  form('Instalar GPS',[{l:'GPS disponible',t:'select',r:1,opts},{l:'Técnico',t:'select',r:1,opts:TO()}],vArr=>{
    const g = G(vArr[0]), tech = S.tech.find(t=>t.id===vArr[1]);
    g.status = 'Instalado'; g.wh = 'w1'; v.gps = g.id; v.status = 'Activo / Instalado';
    addLog('Instalación',v.code,g.imei,tech?tech.name:'','','');
  });
}
function unin(id){
  const v = V(id); if(!v || !v.gps) return;
  const g = G(v.gps);
  form('Desinstalar GPS',[{l:'Técnico',t:'select',r:1,opts:TO()},{l:'Motivo'}],vArr=>{
    const tech = S.tech.find(t=>t.id===vArr[0]);
    if(g){ g.status = 'Desinstalado'; g.wh = 'w1'; }
    v.gps = null; v.status = 'Desinstalado';
    addLog('Desinstalación',v.code,g?g.imei:'',tech?tech.name:'',vArr[1],'');
  });
}
function swap(id){
  const v = V(id); if(!v) return;
  const av = S.gps.filter(g => isAv(g) || g.status === 'Desinstalado');
  if(!av.length) return toast('No hay GPS disponibles para cambio');
  form('Cambiar GPS',[{l:'Nuevo GPS',t:'select',r:1,opts:av.map(g=>[g.id,g.imei+' · '+g.status])},{l:'Técnico',t:'select',r:1,opts:TO()}],vArr=>{
    const old = v.gps && G(v.gps);
    if(old){ old.status = 'Desinstalado'; old.sim = null; }
    const ng = G(vArr[0]), tech = S.tech.find(t=>t.id===vArr[1]);
    ng.status = 'Instalado'; v.gps = ng.id; v.status = 'Activo / Instalado';
    addLog('Cambio de GPS',v.code,ng.imei,tech?tech.name:'','','');
  });
}

/* ---------- ENVÍOS DFC SANTIAGO → SANTO DOMINGO ---------- */
function sendSD(){
  if(!sel.size) return toast('Marca al menos un GPS disponible');
  form('Enviar a Santo Domingo',[{l:'Mensajero',r:1},{l:'Guía / Nota',r:1}],v=>{
    sel.forEach(id => {
      const g = G(id); if(!g) return;
      g.status = 'Enviado a Santo Domingo';
      S.ship.push({ id:uid(), gps:id, from:'w2', date:today(), carrier:v[0], note:v[1], status:'En tránsito' });
      addLog('Envío a Santo Domingo','',g.imei,'','',v[0]+' '+v[1]);
    });
    sel.clear();
  });
}
function recv(id){
  const s = S.ship.find(x=>x.id===id); if(!s) return;
  const g = G(s.gps);
  s.status = 'Recibido';
  if(g){ g.wh = 'w1'; g.status = 'Disponible (Nuevo)'; }
  addLog('Recepción en Santo Domingo','',g?g.imei:'','','','');
  commit();
}
function ret(id){
  const s = S.ship.find(x=>x.id===id); if(!s) return;
  const g = G(s.gps);
  s.status = 'Devuelto';
  if(g){ g.wh = 'w2'; g.status = 'Disponible (Reacondicionado)'; }
  addLog('Devolución a Santiago','',g?g.imei:'','','','');
  commit();
}

/* ---------- EMPRESAS / FACTURAS / INVENTARIOS ---------- */
function compDetail(id){
  const c = S.companies.find(x=>x.id===id); if(!c) return;
  const vs = S.veh.filter(v=>v.companyId===id);
  const invs = S.invoices.filter(i=>i.companyId===id).sort((a,b)=>b.date.localeCompare(a.date));
  modal(`<div class="sheet-head"><h3>${esc(c.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv">${c.rnc?`<div><span>RNC</span><b>${esc(c.rnc)}</b></div>`:''}${c.tel?`<div><span>Teléfono</span><b>${esc(c.tel)}</b></div>`:''}${c.email?`<div><span>Correo</span><b>${esc(c.email)}</b></div>`:''}</div>
  ${secTitle('Vehículos ('+vs.length+')')}<div class="card" style="margin-bottom:12px">${vs.length?vs.map(v=>`<div class="row" onclick="closeM();vehSheet('${v.id}')"><div class="row-main"><div class="row-t">${esc(v.code)} · ${esc(v.placa)}</div><div class="row-s">${esc(v.marca)} ${esc(v.modelo)}</div></div><div class="row-r chev">›</div></div>`).join(''):'<div class="empty">Sin vehículos</div>'}</div>
  <div class="actions" style="margin-bottom:12px"><button class="btn primary" onclick="closeM();invoiceModal('${id}')">🧾 Nueva factura</button><button class="btn" onclick="closeM();companyInventoryMenu('${id}')">📦 Inventario</button><button class="btn ghost full" onclick="closeM();editCompany('${id}')">Editar empresa</button><button class="btn danger full" onclick="closeM();deleteCompany('${id}')">Eliminar empresa</button></div>
  ${secTitle('Facturas ('+invs.length+')')}<div class="card">${invs.length?invs.map(i=>`<div class="row" onclick="closeM();invoiceView('${i.id}')"><div class="row-ic">🧾</div><div class="row-main"><div class="row-t">#${esc(i.number)}</div><div class="row-s">${esc(i.date)}</div></div><div class="row-r"><b>$${Number(i.total||0).toFixed(2)}</b></div></div>`).join(''):'<div class="empty">Sin facturas</div>'}</div>`);
}
function deleteCompany(id){
  if(!can('del')) return toast('Sin permiso');
  const c = S.companies.find(x=>x.id===id); if(!c) return;
  form('Eliminar empresa',[],()=>{
    S.companies = S.companies.filter(x=>x.id!==id);
    S.veh.forEach(v=>{ if(v.companyId===id) v.companyId = null; });
    S.invoices = S.invoices.filter(i=>i.companyId!==id);
    addLog('Eliminación empresa','','','','',c.name);
  },'Eliminar','Se eliminará '+esc(c.name)+' y sus facturas.');
}

function editCompany(id){
  const c = S.companies.find(x=>x.id===id); if(!c) return;
  form('Editar empresa',[{l:'Nombre',r:1,val:c.name},{l:'RNC / Cédula',val:c.rnc||''},{l:'Teléfono',t:'tel',val:c.tel||''},{l:'Correo',t:'email',val:c.email||''},{l:'Dirección',t:'textarea',val:c.address||''}],v=>{
    c.name=v[0].trim(); c.rnc=v[1]; c.tel=v[2]; c.email=v[3]; c.address=v[4];
    addLog('Edición empresa','','','','',c.name);
  },'Guardar');
}

function companyInventoryMenu(companyId){
  const c = S.companies.find(x=>x.id===companyId)||{name:'Empresa'};
  modal(`<div class="sheet-head"><h3>Inventario · ${esc(c.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div><div class="actions"><button class="btn primary" onclick="closeM();invPrintCompany('${companyId}')">🖨 Imprimir / PDF</button><button class="btn" onclick="closeM();invExcelCompany('${companyId}')">📊 Excel</button><button class="btn ghost full" onclick="closeM()">Cerrar</button></div>`);
}

function invExcelCompany(companyId){
  const c = S.companies.find(x=>x.id===companyId)||{name:'Empresa'};
  const vs = S.veh.filter(v=>v.companyId===companyId);
  if(!vs.length) return toast('Sin vehículos');
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(vs.map(v=>{ const g=v.gps&&G(v.gps), sim=g&&g.sim&&SM(g.sim); return {Codigo:v.code,Placa:v.placa,Marca:v.marca,Modelo:v.modelo,IMEI:g?g.imei:'',SIM:sim?sim.num:'',Estado:v.status}; }));
  XLSX.utils.book_append_sheet(wb,ws,'Inventario');
  saveFile('inventario-'+c.name.replace(/\s+/g,'_')+'-'+today()+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),XT);
}

function invoiceModal(companyId){
  window._invCompany = companyId;
  window._invNum = 'F-' + String((S.seqInv||0)+1).padStart(4,'0');
  window._invDraft = { items:[{desc:'Servicio GPS mensual', qty:1, price:0}] };
  invoiceRender();
}
function invoiceRender(){
  const c = S.companies.find(x=>x.id===window._invCompany) || {name:''};
  const items = window._invDraft.items;
  const total = items.reduce((a,i)=>a+(Number(i.qty)||0)*(Number(i.price)||0),0);
  const rows = items.map((it,idx)=>`<div style="display:grid;grid-template-columns:1fr 55px 85px 30px;gap:6px;margin-bottom:6px">
    <input class="input" value="${esc(it.desc)}" oninput="invDraftSet(${idx},'desc',this.value)" placeholder="Descripción">
    <input class="input" type="number" value="${esc(it.qty)}" oninput="invDraftSet(${idx},'qty',this.value)">
    <input class="input" type="number" step="0.01" value="${esc(it.price)}" oninput="invDraftSet(${idx},'price',this.value)">
    <button class="icon-btn" onclick="invDraftDel(${idx})">✕</button></div>`).join('');
  modal(`<div class="sheet-head"><h3>Factura · ${esc(c.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <label class="field"><span>Número</span><input id="invNum" class="input" value="${esc(window._invNum)}" oninput="window._invNum=this.value"></label>
  <label class="field"><span>Fecha</span><input id="invDate" type="date" class="input" value="${today()}"></label>
  ${rows}<button class="btn sm" onclick="invDraftAdd()" style="margin-bottom:10px">+ Línea</button>
  <div style="text-align:right;font-weight:700;margin-bottom:10px">Total: $${total.toFixed(2)}</div>
  <label class="field"><span>Notas</span><textarea id="invNotes" class="textarea"></textarea></label>
  <div class="actions"><button class="btn ghost" onclick="closeM()">Cancelar</button><button class="btn primary" onclick="invoiceSave()">Guardar</button></div>`);
}
function invDraftSet(idx, k, val){ window._invDraft.items[idx][k] = k==='desc'?val:(Number(val)||0); invoiceRender(); }
function invDraftAdd(){ window._invDraft.items.push({desc:'',qty:1,price:0}); invoiceRender(); }
function invDraftDel(idx){ window._invDraft.items.splice(idx,1); if(!window._invDraft.items.length) window._invDraft.items.push({desc:'',qty:1,price:0}); invoiceRender(); }
function invoiceSave(){
  const num = ($('#invNum').value||'').trim(), date = $('#invDate').value||today(), notes = ($('#invNotes').value||'').trim();
  if(!num) return toast('Número requerido');
  if(S.invoices.some(i=>i.number===num)) return toast('Número ya existe');
  const items = window._invDraft.items.filter(i=>String(i.desc||'').trim());
  if(!items.length) return toast('Agrega al menos una línea');
  const total = items.reduce((a,i)=>a+(Number(i.qty)||0)*(Number(i.price)||0),0);
  S.seqInv = (S.seqInv||0) + 1;
  S.invoices.push({id:uid(),companyId:window._invCompany,number:num,date,items,total,notes,status:'Emitida',by:meU()?meU().name:'—'});
  addLog('Factura '+num,'','','','','',date);
  closeM(); commit(); toast('Factura guardada');
}
function invoiceView(id){
  const inv = S.invoices.find(i=>i.id===id); if(!inv) return;
  const c = S.companies.find(x=>x.id===inv.companyId) || {name:'—'};
  const rows = inv.items.map(i=>`<tr><td>${esc(i.desc)}</td><td>${i.qty}</td><td>$${Number(i.price).toFixed(2)}</td><td>$${(i.qty*i.price).toFixed(2)}</td></tr>`).join('');
  modal(`<div class="sheet-head"><h3>Factura #${esc(inv.number)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
  <div class="kv"><div><span>Empresa</span><b>${esc(c.name)}</b></div><div><span>Fecha</span><b>${esc(inv.date)}</b></div><div><span>Total</span><b>$${Number(inv.total).toFixed(2)}</b></div></div>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px"><thead><tr><th>Desc</th><th>Cant</th><th>Precio</th><th>Sub</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="actions"><button class="btn primary" onclick="invoicePrint('${id}')">🖨 Imprimir</button><button class="btn danger" onclick="invoiceDelete('${id}')">Eliminar</button></div>`);
}
function invoicePrint(id){
  const inv = S.invoices.find(i=>i.id===id); if(!inv) return;
  const c = S.companies.find(x=>x.id===inv.companyId) || {name:'—'};
  const rows = inv.items.map(i=>`<tr><td>${esc(i.desc)}</td><td>${i.qty}</td><td>$${Number(i.price).toFixed(2)}</td><td>$${(i.qty*i.price).toFixed(2)}</td></tr>`).join('');
  $('#pr').innerHTML = `<h1>GPS ON REAL TIME</h1><h2>Factura #${esc(inv.number)}</h2><p>Fecha: ${esc(inv.date)} · Empresa: ${esc(c.name)}</p><table><thead><tr><th>Desc</th><th>Cant</th><th>Precio</th><th>Sub</th></tr></thead><tbody>${rows}</tbody></table><p style="text-align:right;font-weight:700">Total: $${Number(inv.total).toFixed(2)}</p>`;
  setTimeout(()=>window.print(), 120);
}
function invoiceDelete(id){
  const inv = S.invoices.find(i=>i.id===id); if(!inv) return;
  form('Eliminar factura',[],()=>{ S.invoices = S.invoices.filter(i=>i.id!==id); addLog('Eliminación factura',inv.number); },'Eliminar','Eliminar factura #'+esc(inv.number));
}

function invMenu(whId){
  const w = S.wh.find(x=>x.id===whId) || {name:'Almacén'};
  modal(`<div class="sheet-head"><h3>Inventario · ${esc(w.name)}</h3><button class="icon-btn" onclick="closeM()">✕</button></div><div class="actions"><button class="btn primary" onclick="closeM();invPrint('${whId}')">🖨 PDF</button><button class="btn" onclick="closeM();invExcel('${whId}')">📊 Excel</button></div>`);
}
function invPrint(whId){
  const w = S.wh.find(x=>x.id===whId) || {name:'Almacén'};
  const gs = S.gps.filter(g=>g.wh===whId);
  const rows = gs.map(g=>`<tr><td>${esc(g.imei)}</td><td>${esc(g.model)}</td><td>${esc(g.status)}</td><td>${g.sim&&SM(g.sim)?esc(SM(g.sim).num):'—'}</td></tr>`).join('');
  $('#pr').innerHTML = `<h1>GPS ON REAL TIME</h1><h2>Inventario · ${esc(w.name)}</h2><p>Fecha: ${esc(today())} · Equipos: ${gs.length}</p><table><thead><tr><th>IMEI</th><th>Modelo</th><th>Estado</th><th>SIM</th></tr></thead><tbody>${rows}</tbody></table>`;
  setTimeout(()=>window.print(), 120);
}
function invExcel(whId){
  const w = S.wh.find(x=>x.id===whId) || {name:'Almacén'};
  const gs = S.gps.filter(g=>g.wh===whId);
  if(!gs.length) return toast('Sin equipos');
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(gs.map(g=>({IMEI:g.imei,Modelo:g.model,Estado:g.status,SIM:g.sim&&SM(g.sim)?SM(g.sim).num:'',Notas:g.notes||''})));
  XLSX.utils.book_append_sheet(wb, ws, 'Inventario');
  saveFile('inventario-'+w.name.replace(/\s+/g,'_')+'-'+today()+'.xlsx', XLSX.write(wb,{bookType:'xlsx',type:'array'}), XT);
}
function invPrintCompany(companyId){
  const c = S.companies.find(x=>x.id===companyId) || {name:'Empresa'};
  const vs = S.veh.filter(v=>v.companyId===companyId);
  const rows = vs.map(v=>{ const g=v.gps&&G(v.gps), s=g&&g.sim&&SM(g.sim); return `<tr><td>${esc(v.code)}</td><td>${esc(v.placa)}</td><td>${esc(v.marca)} ${esc(v.modelo)}</td><td>${g?esc(g.imei):'—'}</td><td>${s?esc(s.num):'—'}</td></tr>`; }).join('');
  $('#pr').innerHTML = `<h1>GPS ON REAL TIME</h1><h2>Inventario · ${esc(c.name)}</h2><p>Fecha: ${esc(today())} · Vehículos: ${vs.length}</p><table><thead><tr><th>Código</th><th>Placa</th><th>Vehículo</th><th>IMEI</th><th>SIM</th></tr></thead><tbody>${rows}</tbody></table>`;
  setTimeout(()=>window.print(), 120);
}

/* ---------- HISTORIAL EXPORT ---------- */
function exportHist(){
  const L = histFilt(); if(!L.length) return toast('No hay registros');
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(L.map(l=>({Fecha:l.date,Operación:l.type,Vehículo:l.veh||'',IMEI:l.imei||'',Técnico:l.tech||'',Notas:l.notes||'',Por:l.by||''})));
  XLSX.utils.book_append_sheet(wb, ws, 'Historial');
  saveFile('historial-'+today()+'.xlsx', XLSX.write(wb,{bookType:'xlsx',type:'array'}), XT);
}

/* ---------- RESPALDO / DEMO / CUENTAS ---------- */
function backup(){
  modal(`<div class="sheet-head"><h3>Respaldo y exportación</h3><button class="icon-btn" onclick="closeM()">✕</button></div>
    <div class="actions">
      <button class="btn primary" onclick="exportAllExcel()">📊 Exportar todo a Excel</button>
      <button class="btn" onclick="exportBackupJSON()">💾 Respaldo JSON</button>
      <button class="btn ghost full" onclick="document.getElementById('impJson').click()">📂 Restaurar JSON</button>
      <input type="file" id="impJson" accept=".json,application/json" class="hidden" onchange="importBackupJSON(this)">
    </div>
    <p style="font-size:12px;color:var(--text-2);margin-top:12px">Último respaldo: ${esc(S.lastBackup||'Nunca')}</p>
    <p style="font-size:12px;color:var(--text-3);margin-top:6px">Los archivos se descargan en tu dispositivo.</p>`);
}
function demo(){
  if(S.gps.some(g=>g.imei==='358000000000001')) return toast('Demo ya cargada');
  const c1 = uid(), g1 = uid(), s1 = uid(), v1 = uid();
  S.companies.push({id:c1,name:'Transporte Demo SRL',rnc:'131-00000-1',tel:'809-555-0200',email:'',address:''});
  S.sims.push({id:s1,num:'809-555-1001',iccid:'8901000001',op:'Claro',plan:'M2M 1GB',status:'Activa en GPS'});
  S.gps.push({id:g1,imei:'358000000000001',model:'NT20',wh:'w1',status:'Instalado',sim:s1,notes:''});
  S.seq++; S.veh.push({id:v1,code:'VEH-001',marca:'Toyota',modelo:'Hilux',anio:'2020',color:'Blanco',placa:'A123456',vin:'JTFDEMO0001',tipo:'Yipeta',loc:'Relay',cliente:'Transporte Demo SRL',tel:'809-555-0200',status:'Activo / Instalado',gps:g1,companyId:c1});
  addLog('Instalación','VEH-001','358000000000001','Kevin','','Demo');
  commit(); toast('Demo cargada');
}

function allowedRoles(){
  return Object.keys(RK).filter(r=>RK[r] < RK[role()]).map(r=>[r,r+' · '+ROLES[r]]);
}

function newAcc(){
  const options = allowedRoles();
  if(!options.length) return toast('No tienes permiso para crear cuentas');
  form('Nueva cuenta',[{l:'Nombre completo',r:1},{l:'Correo',t:'email',r:1},{l:'Contraseña (mín. 6)',t:'password',r:1},{l:'Rol',t:'select',r:1,opts:options}],async v=>{
    if(!allowedRoles().some(o=>o[0]===v[3])) return 'Rol no permitido';
    const email=v[1].toLowerCase();
    if(S.users.some(u=>(u.email||'').toLowerCase()===email)) return 'Ya existe esa cuenta';
    if(v[2].length<6) return 'Contraseña muy corta';
    if(!fbApp || !fbDb) return 'Firebase no está disponible';
    let secondary=null;
    try {
      secondary=firebase.initializeApp(firebaseConfig,'gps_secondary_'+Date.now());
      const credential=await secondary.auth().createUserWithEmailAndPassword(email,v[2]);
      await fbDb.collection('users').doc(credential.user.uid).set({name:v[0],email,role:v[3],scopeWh:'all'});
    } catch(e){ return e.message || 'No se pudo crear la cuenta'; }
    finally { if(secondary){ try{ await secondary.delete(); }catch(e){} } }
  },'Crear cuenta','','acc');
}

function accRole(id){
  const u=S.users.find(x=>x.id===id); if(!u || RK[u.role]>=RK[role()]) return toast('No puedes modificar esa cuenta');
  form('Cambiar rol',[{l:'Rol',t:'select',r:1,opts:allowedRoles()}],async v=>{
    if(!allowedRoles().some(o=>o[0]===v[0])) return 'Rol no permitido';
    if(!fbDb) return 'Firebase no está disponible';
    await fbDb.collection('users').doc(id).update({role:v[0]});
    u.role=v[0];
  },'Guardar','','acc');
}

function accWh(id){
  const u=S.users.find(x=>x.id===id); if(!u || RK[u.role]>=RK[role()]) return toast('No puedes modificar esa cuenta');
  const options=[['all','Todos los almacenes']].concat(S.wh.map(w=>[w.id,w.name]));
  form('Almacén asignado a '+esc(u.name),[{l:'Almacén visible',t:'select',r:1,opts:options}],async v=>{
    if(!fbDb) return 'Firebase no está disponible';
    await fbDb.collection('users').doc(id).update({scopeWh:v[0]});
    u.scopeWh=v[0];
  },'Guardar','El filtro de almacén se guarda en el perfil. Las reglas de Firestore todavía deben reforzarse para hacerlo cumplir en el servidor.','acc');
}

function accPw(id){
  if(id!==S.me || !fbAuth || !fbAuth.currentUser) return toast('Solo puedes cambiar tu propia contraseña desde tu sesión');
  form('Nueva contraseña',[{l:'Contraseña (mín. 6)',t:'password',r:1}],async v=>{
    if(v[0].length<6) return 'Contraseña muy corta';
    try { await fbAuth.currentUser.updatePassword(v[0]); toast('Contraseña actualizada'); }
    catch(e){ return e.code==='auth/requires-recent-login'?'Por seguridad, cierra sesión e inicia sesión de nuevo antes de cambiar la contraseña.':(e.message||'No se pudo cambiar la contraseña'); }
  },'Guardar','','acc');
}

function accDel(id){
  const u=S.users.find(x=>x.id===id); if(!u || RK[u.role]>=RK[role()]) return toast('No puedes eliminar ese perfil');
  form('Eliminar perfil',[],async()=>{
    if(!fbDb) return 'Firebase no está disponible';
    await fbDb.collection('users').doc(id).delete();
    S.users=S.users.filter(x=>x.id!==id);
  },'Eliminar','Esto elimina el perfil de la aplicación, pero no elimina la cuenta de Firebase Authentication.','acc');
}

function exportAllExcel(){
  const wb=XLSX.utils.book_new();
  const add=(name,arr)=>{if(arr.length){const ws=XLSX.utils.json_to_sheet(arr);XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31));}};
  add('GPS',S.gps.map(g=>({IMEI:g.imei,Modelo:g.model,Almacen:wn(g.wh),Estado:g.status,SIM:g.sim&&SM(g.sim)?SM(g.sim).num:'',Notas:g.notes||''})));
  add('SIMs',S.sims.map(s=>({Numero:s.num,ICCID:s.iccid,Operadora:s.op,Plan:s.plan||'',Estado:s.status})));
  add('Vehiculos',S.veh.map(v=>({Codigo:v.code,Placa:v.placa,Marca:v.marca,Modelo:v.modelo,Anio:v.anio||'',VIN:v.vin,Cliente:v.cliente||'',GPS:v.gps&&G(v.gps)?G(v.gps).imei:'',Estado:v.status})));
  add('Empresas',S.companies.map(c=>({Nombre:c.name,RNC:c.rnc||'',Telefono:c.tel||'',Correo:c.email||'',Direccion:c.address||''})));
  add('Facturas',S.invoices.map(i=>({Numero:i.number,Fecha:i.date,Total:i.total,Estado:i.status})));
  add('Tecnicos',S.tech.map(t=>({Nombre:t.name,Telefono:t.tel||'',Zona:t.zone||'',Estado:t.status})));
  add('Historial',S.log.map(l=>({Fecha:l.date,Operacion:l.type,Vehiculo:l.veh||'',IMEI:l.imei||'',Tecnico:l.tech||'',Motivo:l.reason||'',Notas:l.notes||'',Por:l.by||''})));
  if(!wb.SheetNames.length) return toast('No hay datos para exportar');
  saveFile('gps-on-todo-'+today()+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),XT);
}

function exportBackupJSON(){
  const data=JSON.stringify({version:1,exportedAt:new Date().toISOString(),data:S},null,2);
  S.lastBackup=today(); addLog('Respaldo JSON','','','','',''); commit();
  saveFile('gps-on-respaldo-'+today()+'.json',data,'application/json');
}

function importBackupJSON(input){
  const file=input.files&&input.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=()=>{
    try {
      const parsed=JSON.parse(reader.result), data=parsed.data||parsed;
      if(!data || !Array.isArray(data.wh)) return toast('Archivo JSON inválido');
      const keepMe=S.me, keepLogged=S.logged, keepQuick=S.quick;
      S=Object.assign(blank(),data); S.me=keepMe; S.logged=keepLogged; S.quick=keepQuick; S.lastBackup=today();
      commit(); closeM(); toast('Respaldo restaurado');
    } catch(e){ toast('No se pudo leer el JSON'); }
  };
  reader.readAsText(file);
}
