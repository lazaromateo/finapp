// Finapp · pantallas
var BOOT = window.BOOT;
var MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
var DIAS = ["L","M","X","J","V","S","D"];
function $(id){return document.getElementById(id);}
function each(sel,fn){Array.prototype.forEach.call(document.querySelectorAll(sel),fn);}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function eur(v){var s=Math.abs(v).toFixed(2).split(".");return (v<-0.004?"−":"")+s[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+s[1]+" €";}
// sin decimales, salvo importes pequeños que los tienen (12,90 € no debe leerse como 13 €)
function eurC(v){return Math.abs(v)<100&&Math.abs(v-Math.round(v))>0.004?eur(v):eur0(v);}
function eur0(v){return (v<-0.5?"−":"")+Math.round(Math.abs(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".")+" €";}
function pad(n){return String(n).padStart(2,"0");}
function iso(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function today(){return iso(new Date());}
function ymOf(f){return f.slice(0,7);}
function monthLabel(ym){var p=ym.split("-");return MESES[+p[1]-1]+" "+p[0];}
function addMonths(ym,k){var p=ym.split("-").map(Number);var d=new Date(p[0],p[1]-1+k,1);return d.getFullYear()+"-"+pad(d.getMonth()+1);}
function lastDay(y,m){return new Date(y,m,0).getDate();}
function uid(){return "a"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function clone(o){return JSON.parse(JSON.stringify(o));}

// ---------- Estado: TODOS los movimientos son tuyos ----------
var TX = BOOT.tx || [];
var S = BOOT.settings || null;
var BK = BOOT.meta.backup || {};
TX.forEach(function(r){if(!r.p)r.p=[];});

var ICONS=[["hipoteca","🏠"],["supermercado","🛒"],["alimentaci","🍽️"],["comidas","🍽️"],["almuerzo","🥪"],["gasolina","⛽"],["vehícul","🚗"],["parking","🅿️"],["transporte","🚌"],["viaje","✈️"],["cine","🎬"],["concierto","🎤"],["ocio","🎳"],["fiesta","🎉"],["regalo","🎁"],["ropa","👕"],["calzado","👟"],["cuidado","💈"],["salud","🩺"],["farmacia","💊"],["deporte","🏋️"],["electricidad","💡"],["agua","💧"],["comunidad","🏢"],["seguro","🛡️"],["teléfono","📱"],["plataforma","📺"],["online","🛍️"],["compras","🛍️"],["electrónica","💻"],["videojuego","🎮"],["libro","📚"],["formación","🎓"],["mobiliario","🛋️"],["hogar","🧰"],["falla","🎆"],["boda","💍"],["tasas","🧾"],["negocio","💼"],["inversión","📈"],["salario","💶"],["bonus","💶"],["intereses","🏦"],["venta","🏷️"],["premio","🏆"],["transferencia","🔁"],["ingreso","💰"]];
function guessIcon(c){var l=c.toLowerCase();for(var i=0;i<ICONS.length;i++)if(l.indexOf(ICONS[i][0])>=0)return ICONS[i][1];return "•";}

function ensureSettings(){
  var created=!S;
  if(!S) S={cats:[],alias:{},wallets:[],people:[],recurring:[],icloud:false};
  S.alias=S.alias||{};setTimeout(function(){try{inferCatRules();}catch(e){}},50);if(!S.ui||!S.ui.walColV14){(S.wallets||[]).forEach(function(w){if(["#3DDC84","#5AA9F7","#34D399","#3D7BEA","#2E4FC0","#9B5CF6"].indexOf(w.col)>=0)delete w.col;});S.ui=S.ui||{};S.ui.walColV14=true;}if(!S.ui.walColV16){(S.wallets||[]).forEach(function(w){if(["#3D7BEA","#2E4FC0","#9B5CF6"].indexOf(w.col)>=0)delete w.col;});S.ui.walColV16=true;}if(!S.cloud)S.cloud=S.icloud?"siempre":"off";S.ui=S.ui||{};S.ui.cal=S.ui.cal||"open";S.ui.txView=S.ui.txView||"lista";S.notDup=S.notDup||[];S.people=S.people||[];S.recurring=S.recurring||[];S.cats=S.cats||[];S.wallets=S.wallets||[];
  var have={};S.cats.forEach(function(c){have[c.name]=1;});
  var sign={};TX.forEach(function(r){if(r.t==="gasto")sign[r.c]=(sign[r.c]||0)-1;else if(r.t==="ingreso")sign[r.c]=(sign[r.c]||0)+1;else sign[r.c]=sign[r.c]||0;});
  var changed=created;
  Object.keys(sign).forEach(function(c){if(!have[c]){S.cats.push({name:c,type:sign[c]>0?"ingreso":"gasto",icon:guessIcon(c),hidden:/^Transferencia/.test(c)});have[c]=1;changed=true;}});
  if(!have["Inversión"]){S.cats.push({name:"Inversión",type:"gasto",icon:"📈",hidden:false});changed=true;}
  var wn={};S.wallets.forEach(function(w){wn[w.name]=1;});
  Array.from(new Set(TX.map(function(r){return r.w;}))).forEach(function(w){if(!wn[w]){S.wallets.push({name:w,icon:/indexa/i.test(w)?"📈":/revolut/i.test(w)?"💳":"🏦",inTotal:true,inv:/indexa/i.test(w),hidden:false});wn[w]=1;changed=true;}});
  return changed;
}
function catObj(name){for(var i=0;i<S.cats.length;i++)if(S.cats[i].name===name)return S.cats[i];return {name:name,icon:guessIcon(name),type:"gasto"};}
function walletObj(name){for(var i=0;i<S.wallets.length;i++)if(S.wallets[i].name===name)return S.wallets[i];return {name:name,icon:"🏦",inTotal:true};}
function short(w){return w.replace(/^Cuenta /,"");}
function aliasOf(c){var k=0;while(S.alias[c]&&k<20){c=S.alias[c];k++;}return c;}
function byId(id){for(var i=0;i<TX.length;i++)if(TX[i].id===id)return TX[i];return null;}

var _all=null;
function ALL(){if(!_all){_all=TX.slice().sort(function(x,y){return x.f<y.f?1:x.f>y.f?-1:0;});}return _all;}

// ---------- Guardar al momento (puente con Scriptable) ----------
var Q=[],seq=0,waiting={},bridgeDown=false,quietSeq={};
window.__drain=function(){if(!Q.length)return "";var o=JSON.stringify(Q);Q=[];return o;};   // Scriptable recoge los mensajes cada 250 ms
function send(msg){if(window.HOST)return HOST.handle(msg);Q.push(msg);}
window.send=send;
// commit: aplica los cambios aquí y los guarda en el móvil al momento.
function commit(upsert,remove,settings,quiet,link){
  upsert=upsert||[];remove=remove||[];
  var rm={};remove.forEach(function(id){rm[id]=1;});
  if(remove.length)TX=TX.filter(function(r){return !rm[r.id];});
  upsert.forEach(function(r){var i=-1;for(var k=0;k<TX.length;k++)if(TX[k].id===r.id){i=k;break;}if(i>=0)TX[i]=r;else TX.push(r);});
  _all=null;DATAV++;
  var s=++seq;
  if(quiet)quietSeq[s]=1;
  waiting[s]=setTimeout(function(){delete waiting[s];toast("⚠️ No se ha podido guardar");},5000);
  send({op:"apply",seq:s,upsert:clone(upsert),remove:remove,settings:settings?clone(S):null,link:link||null});
  if(!quiet&&upsert.length&&upsert.length<5)budgetAlert(upsert);
}
window.__ack=function(o){clearTimeout(waiting[o.seq]);delete waiting[o.seq];if(o.info){BK=o.info;BK.where=o.info.where;}
  var q=quietSeq[o.seq];delete quietSeq[o.seq];
  if(o.info&&o.info.errors&&o.info.errors.length)toast("⚠️ Guardado, pero falló una copia");else if(!q)toast("Guardado ✓");
  if(current==="set")renderSet();};
window.__bridgeDown=function(){bridgeDown=true;toast("⚠️ No se puede guardar: cierra y vuelve a abrir",6000);};
window.__fail=function(msg,s){if(s){clearTimeout(waiting[s]);delete waiting[s];}toast("⚠️ "+msg);};
function twoTap(btn,label,fn){if(btn.dataset.armed){fn();return;}btn.dataset.armed=1;var old=btn.innerHTML;btn.innerHTML=label;setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.innerHTML=old;}},3000);}
function toast(t,ms){var el=$("toast");if(el.classList.contains("on")){el.classList.remove("on");void el.offsetWidth;}el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove("on");},ms||2200);}

// ---------- Recurrentes ----------
function nextDate(r,after){
  var p=after.split("-").map(Number),y=p[0],m=p[1];
  for(var k=0;k<30;k++){
    var mm=m+k,yy=y+Math.floor((mm-1)/12);mm=((mm-1)%12)+1;
    if(r.freq==="anual"&&mm!==Number(r.month))continue;
    var d=yy+"-"+pad(mm)+"-"+pad(Math.min(Number(r.day),lastDay(yy,mm)));
    if(d>after)return d;
  }
  return null;
}
function dayBefore(f){return iso(new Date(new Date(f+"T12:00:00").getTime()-864e5));}
function makeTx(o){ // o: {type,a,w,w2,c,n,f,p,rec}
  var out=[],a=Math.abs(Number(o.a)||0),base={f:o.f,n:o.n||"",p:o.p||[],src:o.rec?"rec":"app",rec:o.rec||null};
  if(o.type==="transferencia"){
    var link=uid(),inv=walletObj(o.w2).inv;
    out.push(Object.assign({},base,{id:uid(),w:o.w,a:-a,c:inv?"Inversión":"Transferencia saliente",t:inv?"inversion":"interna",n:o.n||("A "+short(o.w2)),link:link}));
    out.push(Object.assign({},base,{id:uid(),w:o.w2,a:a,c:"Transferencia entrante",t:"interna",n:o.n||("Desde "+short(o.w)),link:link}));
  } else {
    var g=o.type==="gasto";
    out.push(Object.assign({},base,{id:uid(),w:o.w,a:g?-a:a,c:o.c,t:g?(o.c==="Inversión"?"inversion":"gasto"):"ingreso"}));
  }
  return out;
}
// recurrentes agrupados por familia, con lo que suponen al mes
function recMonthly(r){var a=Math.abs(Number(r.a)||0);return r.freq==="anual"?a/12:a;}
function recByFamily(){
  if(!S.recurring.length)return '<div class="card"><div class="empty">Ninguno todavía. Aquí van la nómina, la hipoteca, Indexa, Spotify…</div><button class="more" id="addR">+ Nuevo recurrente</button></div>';
  var G={},tot={gasto:0,ingreso:0,inv:0};
  S.recurring.forEach(function(r,i){
    var k=r.type==="transferencia"?"__tr":(r.c==="Inversión"?"dinero":catGroup(r.c));
    (G[k]=G[k]||{k:k,rows:[],m:0}).rows.push({r:r,i:i});
    if(r.active){var m=recMonthly(r);G[k].m+=m;if(r.type==="ingreso")tot.ingreso+=m;else if(k==="dinero")tot.inv+=m;else if(r.type==="gasto")tot.gasto+=m;}
  });
  var keys=Object.keys(G).sort(function(a,b){return G[b].m-G[a].m;});
  var h='<div class="card recsum"><div class="rs"><span>Gastos fijos</span><b>'+eur(tot.gasto)+'</b><small>al mes</small></div>'+(tot.inv?'<div class="rs"><span>Inversión</span><b>'+eur(tot.inv)+'</b><small>al mes</small></div>':'')+(tot.ingreso?'<div class="rs"><span>Ingresos fijos</span><b class="pos">'+eur(tot.ingreso)+'</b><small>al mes</small></div>':'')+'</div>';
  keys.forEach(function(k){var g=G[k],lk=k==="__tr"?{n:"Transferencias",ico:"arrows-left-right",col:GROUPS.dinero}:groupLook(k);
    g.rows.sort(function(a,b){return recMonthly(b.r)-recMonthly(a.r);});
    h+='<div class="card recg" style="--gc:'+lk.col+'"><div class="rgh">'+tile(lk.ico,lk.col)+'<b>'+esc(lk.n)+'</b><span>'+eur(g.m)+'<small>/mes</small></span></div>'+
      g.rows.map(function(o){var r=o.r,nx=nextDate(r,r.last||dayBefore(r.start||today())),nm=(r.n||r.c||"Transferencia").split(" - ");
        return '<div class="recr'+(r.active?"":" off")+'" data-ri="'+o.i+'">'+(r.type==="transferencia"?tile("arrows-left-right",GROUPS.dinero):catIco(r.c))+
          '<div class="rm"><b>'+esc(nm[0])+'</b><small>'+esc(nm[1]||r.c||"")+'</small><small class="rw">'+(r.active?(nx?'Próximo '+Number(nx.slice(8))+' '+MESES[+nx.slice(5,7)-1].slice(0,3).toLowerCase():''):'En pausa')+' · '+(r.freq==="anual"?'cada año':'día '+r.day)+' · '+esc(short(r.w))+(r.type==="transferencia"?" → "+esc(short(r.w2)):"")+'</small></div>'+
          '<div class="ra '+(r.type==="ingreso"?"pos":"")+'">'+eur(Math.abs(Number(r.a)))+'</div></div>';}).join("")+'</div>';});
  return h+'<button class="btn sec" id="addR">+ Nuevo recurrente</button>';
}
function plRenameCat(from,to){if(!S.plan)return;[S.plan.base].concat(Object.keys(S.plan.months||{}).map(function(k){return S.plan.months[k];})).forEach(function(m){m.lines.forEach(function(l){if((l.cats||[]).indexOf(from)>=0){l.cats=l.cats.filter(function(c){return c!==from&&c!==to;}).concat([to]);}});});}
function renameCatAll(from,to){plRenameCat(from,to);
  if(from===to||!S.cats.some(function(c){return c.name===from;}))return [];
  var changed=[],exists=S.cats.some(function(c){return c.name===to;});
  Object.keys(S.alias).forEach(function(k){if(S.alias[k]===from)S.alias[k]=to;});S.alias[from]=to;delete S.alias[to];
  TX.forEach(function(x){if(x.c===from){var r=clone(x);r.c=to;changed.push(r);}});
  S.recurring.forEach(function(r){if(r.c===from)r.c=to;});
  (S.budgets||[]).forEach(function(b){if(b.c===from)b.c=to;});
  (S.ui.catRules||[]).forEach(function(q){if(q.to===from)q.to=to;});
  if(exists)S.cats=S.cats.filter(function(c){return c.name!==from;});else S.cats.forEach(function(c){if(c.name===from){c.name=to;c.ico=null;}});
  _cm={};return changed;
}
// 1.12: «Hogar» pasa a llamarse «Casa», «Compra de vehículo» pasa a «Coche» y la familia «Seguros e impuestos» se une a «Hogar»
function migrate112(){
  if(S.ui.mig112||!TX.length)return;
  var ch=renameCatAll("Hogar","Casa").concat(renameCatAll("Compra de vehículo","Coche"));
  S.cats.forEach(function(c){if(c.g==="facturas")c.g="casa";});
  S.ui.mig112=true;commit(ch,[],true,true);
}
function runRecurring(){
  var t=today(),gen=[];
  S.recurring.forEach(function(r){
    if(!r.active)return;
    var d=nextDate(r,r.last||dayBefore(r.start||t)),guard=0;
    while(d&&d<=t&&guard<60){
      makeTx({type:r.type,a:r.a,w:r.w,w2:r.w2,c:r.c,n:r.n,f:d,p:[],rec:r.id}).forEach(function(x){gen.push(x);});
      r.last=d;guard++;d=nextDate(r,d);
    }
  });
  return gen;
}

// =================== ICONOS (baldosa de color + dibujo) ===================
var ACC="#3DDC84";
var GROUPS={comida:"#F5A04A",coche:"#5AA9F7",casa:"#2EC4B6",facturas:"#F2C94C",ocio:"#A98BFA",compras:"#F472B6",salud:"#F87171",personal:"#38BDF8",dinero:"#34D399",ingresos:"#3DDC84",otros:"#94A3B8"};
var CATMAP=[ ["negocio","briefcase","personal"],// [texto (minúsculas, sin tildes), dibujo, familia] — el orden importa: lo más concreto primero
 ["almuerzo","coffee","comida"],["merienda","coffee","comida"],["cafe","coffee","comida"],["comidas y cenas","fork-knife","comida"],["restaurante","fork-knife","comida"],["cena","fork-knife","comida"],["alimentacion","carrot","comida"],["supermercado","shopping-cart","comida"],
 ["gasolina","gas-pump","coche"],["mantenimiento de vehiculo","wrench","coche"],["compra de vehiculo","car-profile","coche"],["coche","car-profile","coche"],["seguro vehiculo","shield-check","coche"],["vehiculo","car-profile","coche"],["coche","car-profile","coche"],["parking","road-horizon","coche"],["peaje","road-horizon","coche"],["taxi","taxi","coche"],["tren","train","coche"],["transporte","bus","coche"],
 ["hipoteca","key","casa"],["alquiler","key","casa"],["comunidad","buildings","casa"],["seguro de hogar","umbrella","casa"],["mobiliario","armchair","casa"],["hogar","house-line","casa"],["casa","house","casa"],
 ["electricidad","lightning","casa"],["luz","lightning","casa"],["agua","drop","casa"],["telefono","wifi-high","casa"],["internet","wifi-high","casa"],["plataforma","monitor-play","ocio"],["seguro de vida","heartbeat","casa"],["impuesto","scales","casa"],["tasas","scales","casa"],["seguro","shield-check","casa"],["factura","receipt","casa"],
 ["cine","film-strip","ocio"],["concierto","microphone-stage","ocio"],["videojuego","game-controller","ocio"],["fiesta","confetti","ocio"],["celebraci","confetti","ocio"],["falla","fire","ocio"],["viaje","airplane-tilt","ocio"],["libro","book-open","ocio"],["musica","music-notes","ocio"],["ocio","ticket","ocio"],
 ["ropa","t-shirt","compras"],["calzado","sneaker","compras"],["electronica","device-mobile","compras"],["online","package","compras"],["regalo","gift","compras"],["compra","shopping-bag","compras"],
 ["farmacia","pill","salud"],["dentista","tooth","salud"],["psicolog","heartbeat","salud"],["salud","first-aid","salud"],["medic","first-aid","salud"],["cuidado personal","scissors","salud"],["peluquer","scissors","salud"],["deporte","barbell","salud"],["gimnasio","barbell","salud"],
 ["formacion","graduation-cap","personal"],["curso","graduation-cap","personal"],["boda","heart","personal"],["negocio","briefcase","personal"],["mascota","paw-print","personal"],["bebe","baby","personal"],
 ["transferencia entrante","arrow-fat-line-down","dinero"],["transferencia saliente","arrow-fat-line-up","dinero"],["transferencia","arrows-left-right","dinero"],["inversion","trend-up","dinero"],["intereses","percent","dinero"],["ahorro","piggy-bank","dinero"],["ajust","sliders-horizontal","otros"],["saldo","sliders-horizontal","otros"],
 ["salario neto","coins","ingresos"],["salario","money","ingresos"],["nomina","money","ingresos"],["extra","star","ingresos"],["bonus","star","ingresos"],["premio","trophy","ingresos"],["venta","tag","ingresos"],["reembolso","hand-coins","ingresos"],["otros ingresos","hand-coins","ingresos"],["ingreso","hand-coins","ingresos"]
];
var ICON_CHOICES=["hamburger","coffee","fork-knife","carrot","shopping-cart","beer-stein","wine","gas-pump","wrench","car-profile","shield-check","road-horizon","bus","train","taxi","motorcycle","bicycle","key","buildings","umbrella","armchair","house-line","hammer","plant",
 "lightning","drop","wifi-high","monitor-play","heartbeat","scales","receipt","film-strip","microphone-stage","game-controller","confetti","fire","airplane-tilt","book-open","music-notes","ticket","camera","paint-brush","t-shirt","sneaker","device-mobile","laptop","package","gift","shopping-bag",
 "pill","tooth","first-aid","scissors","barbell","graduation-cap","heart","briefcase","paw-print","baby","cigarette","trend-up","percent","piggy-bank","arrows-left-right","money","coins","star","trophy","tag","hand-coins","bank","credit-card","users-three","wallet","dots-three-circle"];
var COLOR_CHOICES=[GROUPS.comida,GROUPS.coche,GROUPS.casa,GROUPS.facturas,GROUPS.ocio,GROUPS.compras,GROUPS.salud,GROUPS.personal,GROUPS.ingresos,GROUPS.otros];
function ICO(k){return '<svg class="ico" viewBox="0 0 256 256"><use href="#i-'+k+'"/></svg>';}
function rgba(hex,a){var h=String(hex).replace("#","");if(!/^[0-9a-f]{3,6}$/i.test(h))return "var(--soft)";if(h.length===3)h=h.replace(/(.)/g,"$1$1");var n=parseInt(h,16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")";}
var _tc={};
function tile(k,col){var key=k+"|"+col;return _tc[key]||(_tc[key]='<span class="ti" style="color:'+col+';background:'+rgba(col,0.16)+'">'+ICO(k)+'</span>');}
var _cm={};
function catLook(name){
  var c=catObj(name);
  if(!_cm[name]){var l=String(name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""),m=null;for(var i=0;i<CATMAP.length&&!m;i++)if(l.indexOf(CATMAP[i][0])>=0)m=CATMAP[i];_cm[name]=m||[null,"dots-three-circle","otros"];}
  var m2=_cm[name];
  return {k:c.ico||m2[1],col:c.col||(c.type==="ingreso"?GROUPS.ingresos:GROUPS[m2[2]])};
}
function catIco(name){var o=catLook(name);return tile(o.k,o.col);}
// Colores de cuentas: Openbank y Trade azul oscuro, Revolut morado, Indexa azul aún más oscuro
var WCOL={openbank:"#4FA3FF",revolut:"#A66BFF",indexa:"#3346B0"};
function walLook(w){var n=(w.name||"").toLowerCase();return {k:w.ico||(w.inv?"chart-line-up":/revolut|tarjeta|card/.test(n)?"credit-card":/conjunta|compartid/.test(n)?"users-three":/efectivo|cash/.test(n)?"money":/ahorro/.test(n)?"piggy-bank":"bank"),
  col:w.col||(/indexa/.test(n)||w.inv?WCOL.indexa:/revolut/.test(n)?WCOL.revolut:/openbank|trade/.test(n)?WCOL.openbank:ACC)};}
function wCol(name){return walLook(walletObj(name)).col;}
function walIco(w){var o=walLook(w);return tile(o.k,o.col);}
// Selector de icono y color para categorías y cuentas
function iconPicker(cur,col){
  return '<label class="f">Icono y color</label><div class="ipv" id="ipv">'+tile(cur,col)+'</div><div class="cpk" id="cpk">'+COLOR_CHOICES.map(function(c){return '<button data-col="'+c+'" style="background:'+c+'" class="'+(c===col?"on":"")+'"></button>';}).join("")+'</div><div class="ipk" id="ipk">'+ICON_CHOICES.map(function(k){return '<button data-ik="'+k+'" class="'+(k===cur?"on":"")+'">'+ICO(k)+'</button>';}).join("")+'</div>';
}
function bindPicker(state){
  function prev(){$("ipv").innerHTML=tile(state.k,state.col);}
  each("#ipk [data-ik]",function(b){b.onclick=function(){state.k=b.dataset.ik;each("#ipk button",function(x){x.classList.toggle("on",x===b);});prev();};});
  each("#cpk [data-col]",function(b){b.onclick=function(){state.col=b.dataset.col;each("#cpk button",function(x){x.classList.toggle("on",x===b);});prev();};});
}

// =================== PRESUPUESTOS ===================
// Límite mensual por categoría (o para todo el gasto del mes). Avisa al pasar del 80 % y del 100 %.
var bud={ym:ymOf(today())};
function budSpent(cat,ym){var s=0;(bucket("")[ym]||[]).forEach(function(r){if(r.t==="gasto"&&(cat==="__total"||r.c===cat))s-=r.a;});return Math.round(s*100)/100;}
function budAvg(cat,ym,n){var t=0;for(var k=1;k<=n;k++)t+=budSpent(cat,addMonths(ym,-k));return t/n;}
function budName(c){return c==="__total"?"Todo el gasto del mes":c;}
function budIco(c){return c==="__total"?tile("wallet",ACC):catIco(c);}
function budColor(p){return p>=1?"var(--bad)":p>=0.8?"#F2C94C":"var(--good)";}
function budRow(b,i,ym,compact){
  var sp=budSpent(b.c,ym),p=b.a>0?sp/b.a:0,cur=ym===ymOf(today()),dim=lastDay(+ym.slice(0,4),+ym.slice(5)),day=cur?+today().slice(8):dim;
  var note;
  if(p>=1)note='<span class="neg">Te has pasado '+eur0(sp-b.a)+'</span>';
  else if(cur){var proj=sp/day*dim,left=b.a-sp,dl=dim-day+1;note=proj>b.a*1.02?'<span style="color:#F2C94C">A este ritmo acabarás en '+eur0(proj)+'</span>':'Quedan '+eur0(left)+' · '+eur(left/dl).replace(",00","")+'/día';}
  else note=ym<ymOf(today())?'Sobraron '+eur0(b.a-sp):'Quedan '+eur0(b.a-sp);
  return '<div class="bud" data-b="'+i+'">'+budIco(b.c)+'<div class="bm"><div class="r"><b>'+esc(budName(b.c))+'</b><span>'+eur0(sp)+' <small>de '+eur0(b.a)+'</small></span></div><div class="bbar"><i style="width:'+Math.min(100,p*100).toFixed(1)+'%;background:'+budColor(p)+'"></i>'+(cur?'<u style="left:'+(day/dim*100).toFixed(1)+'%"></u>':'')+'</div>'+(compact?'':'<small>'+note+'</small>')+'</div></div>';
}
function renderBud(){if(S.plan)return renderPlan();return renderBudOld();}
function renderBudOld(){
  S.budgets=S.budgets||[];
  var ym=bud.ym,h=hdr('Presupuestos')+'<div class="navr"><button id="bp">‹</button><div class="lbl">'+monthLabel(ym)+'</div><button id="bn">›</button></div><div class="pcont">';
  if(!S.budgets.length){
    var ms=ymOf(today()),sug=S.cats.filter(function(c){return c.type==="gasto"&&!c.hidden;}).map(function(c){return {c:c.name,v:budAvg(c.name,ms,3)};}).filter(function(x){return x.v>20;}).sort(function(a,b){return b.v-a.v;}).slice(0,5);
    h+='<div class="card bempty">'+tile("chart-pie-slice",ACC)+'<h3>Ponle límite a tu mes</h3><p>Elige qué quieres vigilar y te aviso cuando llegues al 80 % y al 100 %. La rayita de cada barra marca el día del mes en el que estás.</p><button class="btn" id="budAdd">Crear presupuesto</button></div>';
    if(sug.length)h+='<div class="card"><h2>Tus gastos más grandes (media de 3 meses)</h2>'+sug.map(function(x){return '<div class="set" data-sb="'+esc(x.c)+'">'+catIco(x.c)+'<div class="nm">'+esc(x.c)+'<small>Media '+eur0(x.v)+' al mes</small></div><div class="go">＋</div></div>';}).join("")+'</div>';
  } else {
    var tb=S.budgets.filter(function(b){return b.c==="__total";})[0],lim=tb?tb.a:S.budgets.reduce(function(s,b){return s+b.a;},0),sp=tb?budSpent("__total",ym):S.budgets.reduce(function(s,b){return s+budSpent(b.c,ym);},0),p=lim?sp/lim:0;
    var cur=ym===ymOf(today()),dim=lastDay(+ym.slice(0,4),+ym.slice(5)),day=cur?+today().slice(8):dim;
    h+='<div class="card"><h2>'+(tb?"Todo el gasto del mes":"Suma de tus presupuestos")+'</h2><div class="big '+(p>=1?"neg":"")+'">'+(p>=1?"−"+eur0(sp-lim).replace("−",""):eur0(lim-sp))+'</div><div class="sub" style="margin:2px 0 8px">'+(p>=1?"por encima de "+eur0(lim):"te quedan de "+eur0(lim))+(cur&&p<1?" · "+(dim-day+1)+" días para acabar el mes":"")+'</div><div class="bbar big2"><i style="width:'+Math.min(100,p*100).toFixed(1)+'%;background:'+budColor(p)+'"></i>'+(cur?'<u style="left:'+(day/dim*100).toFixed(1)+'%"></u>':'')+'</div></div>';
    var order=S.budgets.map(function(b,i){return {b:b,i:i,p:b.a?budSpent(b.c,ym)/b.a:0};}).sort(function(x,y){return y.p-x.p;});
    h+='<div class="card"><h2>Por categoría</h2>'+order.map(function(o){return budRow(o.b,o.i,ym);}).join("")+'<button class="more" id="budAdd">＋ Añadir presupuesto</button></div>';
  }
  $("v-bud").innerHTML=h+'</div>';
  $("bp").onclick=function(){turnBud(-1);};$("bn").onclick=function(){turnBud(1);};
  if($("budAdd"))$("budAdd").onclick=function(){openBudget(-1);};
  each("#v-bud [data-b]",function(el){el.onclick=function(){openBudget(+el.dataset.b);};});
  each("#v-bud [data-sb]",function(el){el.onclick=function(){openBudget(-1,el.dataset.sb);};});
  bindSearch("#v-bud");
}
function openBudget(i,preCat){
  S.budgets=S.budgets||[];
  var b=i>=0?S.budgets[i]:{c:preCat||null,a:0},cat=b.c,ms=ymOf(today());
  var used=S.budgets.map(function(x){return x.c;});
  var h='';
  if(i<0){
    var u=catUsage(),cs=S.cats.filter(function(c){return c.type==="gasto"&&!c.hidden&&used.indexOf(c.name)<0;}).sort(function(x,y){return (u[y.name]||0)-(u[x.name]||0);});
    h+='<label class="f">¿Qué quieres vigilar?</label><div class="grid" id="bCats">'+(used.indexOf("__total")<0?'<button data-c="__total" class="'+(cat==="__total"?"on":"")+'"><i>'+tile("wallet",ACC)+'</i>Todo el mes</button>':'')+cs.map(function(c){return '<button data-c="'+esc(c.name)+'" class="'+(c.name===cat?"on":"")+'"><i>'+catIco(c.name)+'</i>'+esc(c.name)+'</button>';}).join("")+'</div>';
  } else h+='<div class="bhd">'+budIco(cat)+'<b>'+esc(budName(cat))+'</b></div>';
  h+='<label class="f">Límite al mes</label><input class="amt" id="bA" inputmode="decimal" placeholder="0 €" value="'+(b.a?String(b.a).replace(".",","):"")+'"><div id="bHint"></div>';
  if(i>=0)h+='<button class="btn danger" id="bDel">Quitar presupuesto</button>';
  openSheet(i>=0?"Presupuesto":"Nuevo presupuesto",h,function(){
    var a=parseFloat(($("bA").value||"").replace(/\./g,"").replace(",","."));
    if(!cat){toast("Elige una categoría");return false;}
    if(!(a>0)){toast("Pon un límite");return false;}
    if(i>=0)S.budgets[i].a=Math.round(a*100)/100;else S.budgets.push({c:cat,a:Math.round(a*100)/100});
    commit([],[],true);rerender();
  });
  function hint(){
    var el=$("bHint");if(!cat){el.innerHTML="";return;}
    var m3=budAvg(cat,ms,3),last=budSpent(cat,addMonths(ms,-1)),r10=function(v){return Math.max(10,Math.ceil(v/10)*10);};
    el.innerHTML='<div class="sub" style="margin:6px 0 4px">Media de los últimos 3 meses: <b>'+eur0(m3)+'</b> · el mes pasado: <b>'+eur0(last)+'</b></div><div class="pp">'+[[r10(m3),"Tu media"],[r10(m3*0.9),"Ahorrar un 10 %"],[r10(m3*0.8),"Ahorrar un 20 %"]].map(function(o){return '<button data-ba="'+o[0]+'">'+o[1]+' · '+eur0(o[0])+'</button>';}).join("")+'</div>';
    each("#bHint [data-ba]",function(x){x.onclick=function(){$("bA").value=x.dataset.ba;};});
  }
  each("#bCats button",function(x){x.onclick=function(){cat=x.dataset.c;each("#bCats button",function(y){y.classList.toggle("on",y===x);});hint();};});
  if($("bDel"))$("bDel").onclick=function(){twoTap($("bDel"),"Toca otra vez para quitarlo",function(){S.budgets.splice(i,1);commit([],[],true);closeSheet();rerender();});};
  hint();
}
// Aviso al guardar un gasto que acerca o pasa un presupuesto
function budgetAlert(rows){
  if(!S.budgets||!S.budgets.length)return;
  var msg=null;
  rows.forEach(function(r){if(r.t!=="gasto")return;var ym=ymOf(r.f);
    S.budgets.forEach(function(b){if(b.c!=="__total"&&b.c!==r.c)return;var p=budSpent(b.c,ym)/b.a;
      if(p>=1)msg="⚠️ "+budName(b.c)+": te has pasado del presupuesto ("+eur0(budSpent(b.c,ym))+" de "+eur0(b.a)+")";
      else if(p>=0.8&&!msg)msg="🟡 "+budName(b.c)+": llevas el "+Math.round(p*100)+" % del presupuesto";});});
  if(msg)setTimeout(function(){toast(msg,4500);},1300);
}
function homeBudgets(){
  if(!S.budgets||!S.budgets.length)return "";
  var ym=ymOf(today()),o=S.budgets.map(function(b,i){return {b:b,i:i,p:b.a?budSpent(b.c,ym)/b.a:0};}).sort(function(x,y){return y.p-x.p;}).slice(0,3);
  return '<div class="card" id="homeBud"><h2>Presupuestos de este mes</h2>'+o.map(function(x){return budRow(x.b,x.i,ym,true);}).join("")+'</div>';
}

// ================= PLAN DEL MES =================
// «Mes estándar» con tus importes de siempre; cada mes empieza como copia y lo ajustas.
// Estructura (grupos, nombres, colores, orden, qué se descuenta) = común a todos los meses.
// Importes y notas = de cada mes (o del estándar). Nada de esto lo toca una actualización.
var PL_BLOCKS=[
 {k:"casa",n:"Casa",acc:"",col:"#F59E42"},{k:"comida",n:"Comida",acc:"",col:"#F2C94C"},{k:"inv",n:"Inversión",acc:"",col:"#3B82F6"},{k:"aho",n:"Ahorro",acc:"",col:"#2ED07A"},
 {k:"gas",n:"Mis gastos",acc:"",col:"#38BDF8"},{k:"ind",n:"Personal",acc:"",col:"#D946EF"}];
var PL_COLORS=["#F59E42","#F2C94C","#2ED07A","#34D399","#38BDF8","#3B82F6","#8B5CF6","#D946EF","#F472B6","#F87171","#A3A3A3","#14B8A6"];
// estructura de partida, sin importes: los pone cada uno (y quedan solo en su móvil)
var PL_SEED=[
 ["hip","Hipoteca o alquiler","casa",["Factura hipoteca","Alquiler"]],["ibi","Seguros e impuestos","casa",["Tasas e Impuestos","Factura seguro de hogar","Factura seguro de vida"]],
 ["luz","Luz","casa",["Factura de electricidad"]],["agu","Agua","casa",["Factura de agua"]],["com","Comunidad","casa",["Factura gastos comunidad"]],
 ["sup","Comida","comida",["Supermercado"]],["idx","Inversión","inv",["Inversión"]],["aho","Ahorro","aho",[],1],
 ["cen","Cenas, restaurantes, cine…","gas",["Comidas y cenas fuera","Cine","Ocio y entretenimiento","Concierto","Fiestas y celebraciones"]],
 ["alm","Almuerzos","gas",["Almuerzos y meriendas"]],["gym","Gimnasio","gas",["Deporte y gimnasio"]],["seg","Seguro coche","gas",["Seguro vehículo"]],["gso","Gasolina","gas",["Gasolina"]],
 ["mov","Móvil e internet","gas",["Factura de teléfono e internet"]],["rop","Ropa, ocio, regalos…","ind",["Ropa","Calzado","Regalo","Salud y bienestar","Compras","Cuidado personal","Electrónica","Videojuegos"]]];
var plan={edit:null};
function plCopy(o){return JSON.parse(JSON.stringify(o));}
function plBlocks(){return (S.plan&&S.plan.blocks)||PL_BLOCKS;}
// primer plan: la nómina se toma del último cobro; los importes empiezan a 0
function planInit(){
  if(S.plan){planMigrate();return;}
  if(!TX.length)return;
  var nom=ALL().filter(function(r){return r.a>0&&/^salario/i.test(r.c);})[0];
  var base={inc:[{id:"nomi",n:"Nómina",a:nom?nom.a:0,cats:["Salario","Salario neto"]}],lines:PL_SEED.map(function(q){return {id:q[0],n:q[1],b:q[2],a:0,cats:q[3]||[],kw:[],ap:!!q[4]};})};
  S.plan={v:2,blocks:plCopy(PL_BLOCKS),base:base,months:{},assign:{},learn:{}};
  planMigrate();commit([],[],true,true);
}
// migraciones: solo AÑADEN lo que falte; nunca cambian importes, nombres ni asignaciones tuyas
var PL_FIXED=["hip","ibi","luz","agu","com","idx","cla","gym","seg","spo","mov","fal"];
function planMigrate(){
  var P=S.plan,ch=false;
  if(!P.blocks){P.blocks=plCopy(PL_BLOCKS);ch=true;}
  ["assign","learn","months","mon","st","carry","occ","skip"].forEach(function(k){if(!P[k]){P[k]={};ch=true;}});
  // «cargo fijo»: se añade a las líneas que no lo tienen (no cambia nada tuyo)
  [P.base].concat(Object.keys(P.months).map(function(k){return P.months[k];})).forEach(function(m){m.lines.forEach(function(l){if(l.fx===undefined){l.fx=PL_FIXED.indexOf(l.id)>=0;ch=true;}});});
  if((P.v||1)<4){
    // las notas tipo «Dentista 60 · Regalo 40» pasan a desglose (mismo contenido, ahora editable)
    Object.keys(P.months).forEach(function(k){var m=P.months[k];
      m.inc.forEach(function(i){if(i.id==="extra"&&!(i.cats||[]).length&&!i.kw)i.kw=["extra"];});
      m.lines.forEach(function(l){if(!l.note||l.items)return;var ps=l.note.split(" · ").map(function(t){return /^(.+?) (\d+(?:[.,]\d+)?)$/.exec(t.trim());});
        if(ps.length&&ps.every(Boolean)){l.items=ps.map(function(q){return {n:q[1],a:parseFloat(q[2].replace(",","."))};});delete l.note;}});});
    P.v=4;ch=true;}
  if(P.v<5){
    // lo que se sumó a mano en la 1.21 («25+25») vuelve a su importe: el cargo del mes anterior ya se arrastra solo
    Object.keys(P.carry).forEach(function(k){var m=P.months[k];Object.keys(P.carry[k]).forEach(function(id){if(P.carry[k][id]!=="si")return;var l=m&&m.lines.filter(function(x){return x.id===id;})[0],q=l&&/^([\d.,]+)\+[\d.,]+$/.exec(l.f||"");
      if(q){l.a=parseEur(q[1]);delete l.f;delete P.carry[k][id];}else P.carry[k][id]="no";});});
    // líneas que se pagan una vez al mes por un importe parecido: pasan a «Llega cada mes»
    var c0=ymOf(today()),by={};ALL().forEach(function(r){if(!plIsExp(r)||r.f<addMonths(c0,-4)+"-01")return;var id=plLineFor(r,P.base);if(id.indexOf("__")===0)return;var c=ymOf(r.f);((by[id]=by[id]||{})[c]=by[id][c]||[]).push(-r.a);});
    P.base.lines.forEach(function(l){if(l.fx||l.ap||!(l.a>0)||!by[l.id]||plCov(c0)[l.id])return;var n=0;for(var k=1;k<=4;k++)if((by[l.id][addMonths(c0,-k)]||[]).filter(function(v){return v>=l.a*0.75&&v<=l.a*1.25;}).length===1)n++;
      if(n>=3){[P.base].concat(Object.keys(P.months).map(function(k){return P.months[k];})).forEach(function(m){m.lines.forEach(function(x){if(x.id===l.id)x.fx=true;});});}});
    P.v=5;ch=true;}
  if(ch)commit([],[],true,true);
}
function planOf(ym){return S.plan&&S.plan.months[ym]||null;}
function plBlock(k){return plBlocks().filter(function(b){return b.k===k;})[0]||{k:k,n:"Sin grupo",acc:"",col:"#94A3B8"};}
function plExists(P,id){return id==="__imp"||id==="__aho"||P.lines.some(function(l){return l.id===id;});}
function plLineFor(r,P){
  if(!P)return null;
  var a=S.plan.assign[r.id];if(a&&plExists(P,a))return a;
  var n=normN(r.n||""),lk=S.plan.learn[n];if(lk&&plExists(P,lk))return lk;
  for(var i=0;i<P.lines.length;i++){var l=P.lines[i];if((l.kw||[]).some(function(k){return k&&n.indexOf(normN(k))>=0;}))return l.id;}
  for(var j=0;j<P.lines.length;j++){if((P.lines[j].cats||[]).indexOf(r.c)>=0)return P.lines[j].id;}
  return "__imp";
}
// El mes del plan empieza el día que cobras: una nómina cobrada del 15 en adelante abre el mes siguiente.
// Si no hay nómina en la segunda quincena, el mes empieza el día 1. La fecha se puede fijar a mano (S.plan.st).
var _pst={};
function plPays(){
  if(_pst.tx===TX&&_pst.n===TX.length&&_pst.v===DATAV&&_pst.p===S.plan)return _pst;
  var cats={},exp=0;((S.plan&&S.plan.base.inc)||[]).forEach(function(i){(i.cats||[]).forEach(function(c){cats[c]=1;});if((i.cats||[]).length)exp=Math.max(exp,Number(i.a)||0);});
  var pay={};TX.forEach(function(r){if(r.a>0&&cats[r.c]&&r.a>=exp*0.5&&+r.f.slice(8,10)>=15){var m=addMonths(ymOf(r.f),1);if(!pay[m]||r.f<pay[m])pay[m]=r.f;}});
  _pst={tx:TX,n:TX.length,v:DATAV,p:S.plan,pay:pay};return _pst;
}
function plStart(ym){var st=S.plan&&S.plan.st&&S.plan.st[ym];return st||plPays().pay[ym]||ym+"-01";}
function plPer(f){var m=ymOf(f),n=addMonths(m,1);if(f>=plStart(n))return n;return f<plStart(m)?addMonths(m,-1):m;}
function plNow(){return plPer(today());}
function plHasEnd(ym){var n=addMonths(ym,1);return !!((S.plan.st&&S.plan.st[n])||plPays().pay[n]);}
// último día del mes del plan; si aún no has cobrado la siguiente nómina, el día en que sueles cobrar
function plEnd(ym){
  var n=addMonths(ym,1);if(plHasEnd(ym)||ym<plNow())return addDays(plStart(n),-1);
  var p=plPays().pay,ds=Object.keys(p).sort().slice(-7).map(function(k){return +p[k].slice(8,10);}).sort(function(a,b){return a-b;});
  var last=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate(),d=ds.length?Math.min(last,ds[Math.floor(ds.length/2)]):last,e=ym+"-"+pad(d);
  return e<today()?ym+"-"+pad(last):e;
}
function plRange(ym){if(ym>plNow()&&plStart(ym)===ym+"-01"&&!(S.plan.st&&S.plan.st[ym]))return "desde la nómina de "+plMonthName(addMonths(ym,-1));return fmtDayShort(plStart(ym))+' – '+(ym>=plNow()&&!plHasEnd(ym)?'próxima nómina':fmtDayShort(plEnd(ym)));}
function plMoved(r){var m=S.plan&&S.plan.mon&&S.plan.mon[r.id];return m&&m!==plPer(r.f)?m:null;}
function plMonthOf(r){var m=S.plan&&S.plan.mon&&S.plan.mon[r.id];return m||plPer(r.f);}
// a qué ingreso previsto corresponde un cobro (nómina, paga extra…)
function plIncFor(r,P){
  var a=S.plan.assign[r.id];if(a==="__xinc"||a==="__noinc")return null;
  if(a&&a.indexOf("inc:")===0&&P.inc.some(function(i){return "inc:"+i.id===a;}))return a.slice(4);
  var n=normN(r.n||""),x=P.inc.filter(function(i){return (i.cats||[]).indexOf(r.c)>=0;})[0]||P.inc.filter(function(i){return (i.kw||[]).some(function(k){return k&&n.indexOf(normN(k))>=0;});})[0];
  return x?x.id:null;
}
function plNext(ym){return addMonths(ym,1);}
function plMonthName(ym){return MESES[+ym.slice(5,7)-1].toLowerCase();}
function plEnsure(ym){if(!planOf(ym)){S.plan.months[ym]=plCopy({inc:S.plan.base.inc,lines:S.plan.base.lines});}return planOf(ym);}
function plIsExp(r){return r.t==="gasto"||r.t==="inversion";}
var _pmb={};
function plRowsOf(ym){
  if(_pmb.all!==ALL()||_pmb.v!==DATAV||_pmb.p!==S.plan){_pmb={all:ALL(),v:DATAV,p:S.plan,m:{}};_pmb.all.forEach(function(r){var a=plPer(r.f),b=plMonthOf(r);(_pmb.m[a]=_pmb.m[a]||[]).push(r);if(b!==a)(_pmb.m[b]=_pmb.m[b]||[]).push(r);});}
  return _pmb.m[ym]||[];
}
// última vez que se pagó algo de una línea (en los últimos 200 días)
var _pll={};
function plLast(P,l){
  if(_pll.v!==DATAV||_pll.n!==TX.length||_pll.p!==S.plan)_pll={v:DATAV,n:TX.length,p:S.plan,m:{}};
  if(_pll.m[l.id]!==undefined)return _pll.m[l.id];var A=ALL(),t=today(),lo=addDays(t,-200);
  var h=[];for(var i=0;i<A.length&&A[i].f>=lo&&h.length<3;i++)if(A[i].f<=t&&A[i].a<0&&A[i].t==="gasto"&&plLineFor(A[i],P)===l.id)h.push(A[i]);
  if(!h.length)return _pll.m[l.id]=null;
  // el día habitual es el central de las tres últimas veces
  var d=h.map(function(r){return +r.f.slice(8,10);}).sort(function(a,b){return a-b;});return _pll.m[l.id]={f:h[0].f,a:h[0].a,c:h[0].c,n:h[0].n,w:h[0].w,day:d[Math.floor(d.length/2)]};
}
// Los cargos que llegan cada mes sin día fijo (línea con «Llega cada mes» que no es un recurrente) son uno por mes natural.
// Está pagado si hay un movimiento de esa línea en ese mes, o uno marcado para él. Si se borra ese movimiento, vuelve a estar pendiente.
var _cov={},_oix={};
// categoría de un recurrente; una transferencia a una cuenta de inversión cuenta como «Inversión»
function recCat(r){return r.type==="transferencia"?(walletObj(r.w2).inv?"Inversión":null):r.c;}
function plCov(ym){
  if(_cov.v!==DATAV||_cov.p!==S.plan)_cov={v:DATAV,p:S.plan,m:{}};if(_cov.m[ym])return _cov.m[ym];
  var o={},P=plP(ym);S.recurring.forEach(function(r){var c=recCat(r);if(!r.active||r.type==="ingreso"||!c)return;var id=plLineFor({id:"",n:r.n||"",c:c},P);if(id.indexOf("__")!==0)(o[id]=o[id]||[]).push(r);});return _cov.m[ym]=o;
}
function plFloat(l,ym){return !!l.fx&&!l.ap&&!plCov(ym)[l.id];}
function plOccs(){
  if(_oix.v===DATAV&&_oix.p===S.plan&&_oix.n===TX.length)return _oix;
  _oix={v:DATAV,p:S.plan,n:TX.length,m:{},k:{}};var A=ALL(),lo=addMonths(ymOf(today()),-5)+"-01";
  for(var i=0;i<A.length&&A[i].f>=lo;i++){var r=A[i];if(!plIsExp(r))continue;var k=S.plan.occ[r.id];if(k){_oix.k[k]=r;continue;}
    var c=ymOf(r.f),id=plLineFor(r,plP(c));if(id.indexOf("__")===0)continue;var L=_oix.m[id]=_oix.m[id]||{};(L[c]=L[c]||[]).push(r);}
  return _oix;
}
function plPaid(id,cal,a){var X=plOccs();if(X.k[id+"|"+cal])return true;var L=X.m[id]||{};
  function n(c){return (L[c]||[]).filter(function(r){return -r.a>=a*0.4&&-r.a<=a*2.5;}).length;}
  return n(cal)>0||n(addMonths(cal,1))>1;}
// cargos sin pagar de una línea en un mes del plan: el suyo y, si no llegó, el del mes anterior
function plPend(l,ym){
  var now=plNow(),out=[],sk=S.plan.skip||{};if(ym<now||!plFloat(l,ym))return out;
  [-2,-1,0].forEach(function(d){var c=addMonths(ym,d),k=l.id+"|"+c,s=sk[k],q=d?plP(c).lines.filter(function(x){return x.id===l.id;})[0]:l;
    if(!q||!q.fx||!(q.a>0)||s==="no"||(s&&s!==ym)||plPaid(l.id,c,q.a))return;
    if(!s&&d){if(d<-1||ym!==now||((S.plan.carry||{})[ym]||{})[l.id]==="no")return;var r=plLast(plP(ym),l);if(!r||r.f<addDays(plStart(now),-75))return;}   // del mes anterior, solo lo que se paga con regularidad
    out.push({key:k,cal:c,a:Number(q.a)});});
  return out;
}
// ¿queda algún recurrente de esta línea por llegar antes de la próxima nómina?
function plRecUp(ym,id){if(ym>plNow())return true;var e=plEnd(ym);return (plCov(ym)[id]||[]).some(function(r){var d=nextDate(r,r.last||dayBefore(r.start||today()));return d&&d<=e;});}
function planCalc(ym){
  var P=planOf(ym);if(!P)return null;
  var L={},now=plNow();P.lines.forEach(function(l){L[l.id]={l:l,spent:0,tx:[],pend:[],eff:0};});
  L.__imp={l:{id:"__imp",n:"Imprevistos del mes"},spent:0,tx:[]};L.__aho={l:{id:"__aho",n:"Sale del ahorro"},spent:0,tx:[]};
  var xinc=0,xincTx=[],incTx=[],outTx=[],inTx=[];
  var got={};
  plRowsOf(ym).forEach(function(r){var rm=plPer(r.f),pm=plMonthOf(r);
    if(pm!==ym){if(rm===ym)outTx.push(r);return;}
    if(rm!==ym)inTx.push(r);
    if(plIsExp(r)){var o=L[plLineFor(r,P)]||L.__imp;o.spent+=-r.a;o.tx.push(r);}
    else if(r.t==="ingreso"){if(S.plan.assign[r.id]==="__noinc")return;var k=plIncFor(r,P);
      if(k==null){xinc+=r.a;xincTx.push(r);}else{(got[k]=got[k]||{a:0,tx:[]}).a+=r.a;got[k].tx.push(r);incTx.push(r);}}});
  var incPlan=0,planned=0,gastado=L.__imp.spent,apart=0,byB={};
  P.inc.forEach(function(i){incPlan+=got[i.id]?got[i.id].a:(Number(i.a)||0);});
  P.lines.forEach(function(l){var o=L[l.id],bb=byB[l.b]=byB[l.b]||{plan:0,done:0};planned+=Number(l.a)||0;bb.plan+=l.a;
    if(l.ap){apart+=l.a;bb.done+=l.a;return;}
    gastado+=o.spent;bb.done+=o.spent;
    // lo ya pagado cuenta por lo que costó de verdad; lo que falta, por lo previsto
    var a=Number(l.a)||0;
    if(ym<now)o.eff=o.spent;
    else if(plFloat(l,ym)){o.pend=plPend(l,ym);o.eff=o.pend.reduce(function(s,x){return s+x.a;},o.spent);}
    else if(plCov(ym)[l.id])o.eff=plRecUp(ym,l.id)?Math.max(a,o.spent):o.spent;
    else o.eff=Math.max(a,o.spent);
    o.eff=Math.round(o.eff*100)/100;});
  var tope=incPlan+xinc,calc=tope-planned,real=tope-gastado-apart;
  var outSum=outTx.filter(plIsExp).reduce(function(s,r){return s-r.a;},0);
  return {ym:ym,P:P,L:L,got:got,incPlan:incPlan,xinc:xinc,xincTx:xincTx,incTx:incTx,tope:tope,planned:planned,calc:calc,gastado:gastado,apart:apart,real:real,
    desv:real-calc,byB:byB,imp:L.__imp.spent,aho:L.__aho.spent,outTx:outTx,outSum:outSum,inTx:inTx,
    porAsignar:calc,result:real};
}
function plLineName(P,id){if(id==="__imp")return "Imprevistos del mes";if(id==="__aho")return "Sale del ahorro";var l=P&&P.lines.filter(function(x){return x.id===id;})[0];return l?l.n:"—";}
function plLineColor(P,id){if(id==="__imp")return "#F2C94C";if(id==="__aho")return "#2ED07A";var l=P&&P.lines.filter(function(x){return x.id===id;})[0];return l?plBlock(l.b).col:"#94A3B8";}
function plOptions(P,cur){
  return plBlocks().map(function(b){var ls=P.lines.filter(function(l){return l.b===b.k&&!l.ap;});if(!ls.length)return "";
    return '<optgroup label="'+esc(b.n)+'">'+ls.map(function(l){return '<option value="'+l.id+'"'+(cur===l.id?" selected":"")+'>'+esc(l.n)+'</option>';}).join("")+'</optgroup>';}).join("")+
    '<optgroup label="Fuera del plan"><option value="__imp"'+(cur==="__imp"?" selected":"")+'>⚠️ Imprevistos del mes</option><option value="__aho"'+(cur==="__aho"?" selected":"")+'>🟢 Sale del ahorro</option></optgroup>';
}
function plState(sp,a){if(a<=0)return sp>0?"bad":"none";var p=sp/a;return p>1.0001?"bad":p>=0.85?"warn":"ok";}
function plDayLeft(ym){if(ym!==plNow())return null;return Math.max(0,Math.round((new Date(plEnd(ym)+"T12:00:00")-new Date(today()+"T12:00:00"))/864e5));}
function plPct(ym){var l=plDayLeft(ym);if(l==null)return null;var d=Math.round((new Date(today()+"T12:00:00")-new Date(plStart(ym)+"T12:00:00"))/864e5)+1;return d/(d+l)*100;}
function plSigned(v){return (v>0.004?"+":v<-0.004?"−":"")+eur(Math.abs(v));}
function plNote(l){return (l.items||[]).map(function(x){return x.n+" "+xNum(x.a);}).concat(l.note?[l.note]:[]).join(" · ");}
// ---------- el mes en un número: lo que entró menos lo que se va ----------
function plP(ym){return planOf(ym)||S.plan.base;}
function plIsInv(l){return (l.cats||[]).indexOf("Inversión")>=0;}
// resultado del mes. Meses cerrados: lo real. Mes en curso y siguientes: lo pagado más lo que queda por pagar.
function plFlow(ym){
  var now=plNow(),C=planOf(ym)?planCalc(ym):null,P=plP(ym),inc=C?C.tope:P.inc.reduce(function(s,i){return s+(Number(i.a)||0);},0),sav=0,inv=0,gas=0,paid=0;
  P.lines.forEach(function(l){var a=Number(l.a)||0;if(l.ap){sav+=a;return;}var t=C?C.L[l.id].eff:a;if(plIsInv(l))inv+=t;else{gas+=t;paid+=C?C.L[l.id].spent:0;}});
  if(C){gas+=C.imp;paid+=C.imp;}
  function r2(v){return Math.round(v*100)/100;}
  return {C:C,inc:r2(inc),sav:r2(sav+inv),gas:r2(gas),paid:r2(paid),left:r2(gas-paid),end:r2(inc-sav-inv-gas)};
}
function plHeroHTML(F,ym){
  var m=plMonthName(ym),cur=ym===plNow(),z=Math.abs(F.end)<0.5,ok=z||F.end>0;
  function row(t,v,id,sub){return '<'+(id?'button id="'+id+'"':'div')+' class="pfl'+(id?' ed':'')+'"><span>'+t+(sub?'<small>'+sub+'</small>':'')+'</span><b>'+v+'</b>'+(id?ICO("caret-right"):'')+'</'+(id?'button':'div')+'>';}
  return '<div class="pft">'+(z?'En '+m+' vas justo':ok?'En '+m+' te '+(cur?'sobran':'sobrarían'):'En '+m+' te '+(cur?'faltan':'faltarían'))+'</div><div class="pfv '+(ok?"ok":"bad")+'">'+(z?'0 €':(F.end>0?"+":"−")+eur(Math.abs(F.end)))+'</div>'+
    '<div class="pfm">'+(ok?'Llegas con lo que ha entrado, sin tocar el ahorro.':'Tendrías que tirar de ahorro para llegar.')+'</div><div class="pfr">'+
    row(cur?'Ha entrado':'Entrará','+'+eur(F.inc),F.C?'pfI':'')+
    row('Ahorro e inversión','−'+eur(F.sav))+row('Gastos','−'+eur(F.gas),'',cur?eur0(F.paid)+' pagados · '+eur0(F.left)+' por pagar':'')+'</div>';
}
function plWhen(o,ym){return o.pend.length>1?plMonthName(o.pend[0].cal)+" y "+plMonthName(o.pend[1].cal):o.pend.length&&o.pend[0].cal<ym?"el de "+plMonthName(o.pend[0].cal):"";}
function plRowsHTML(C,ym){
  var h='',now=plNow();
  plBlocks().concat([{k:"__x",n:"Sin grupo",col:"#94A3B8"}]).forEach(function(b){
    var ls=C.P.lines.filter(function(l){return (b.k==="__x"?!plBlocks().some(function(y){return y.k===l.b;}):l.b===b.k)&&(C.L[l.id].eff>0.004||C.L[l.id].spent>0.004);});if(!ls.length)return;var sum=0;
    var body=ls.map(function(l){var o=C.L[l.id],q=Math.round((o.eff-o.spent)*100)/100,done=!l.ap&&q<0.5,rc=ym===now&&!done&&!!plCov(ym)[l.id],it=ym===now&&o.pend.length?pendItem(l,o.pend[0],ym):null,sub=[];if(!l.ap)sum+=q;
      if(l.ap)sub.push("se aparta al cobrar");
      else if(!done){if(o.spent>0.004&&!plFloat(l,ym))sub.push(eurC(o.spent)+" de "+eurC(o.eff));var w=plWhen(o,ym);if(w)sub.push(w);if(rc)sub.push("se apunta solo");}
      var nt=done?"":plNote(l);
      return '<div class="plw'+(done?" done":"")+'"><button class="plm" data-pq="'+l.id+'"><span class="n">'+(rc?'<i class="mk rc">'+ICO("repeat")+'</i>':'')+'<span>'+esc(l.n)+(sub.length||nt?'<small>'+esc(sub.concat(nt?[nt]:[]).join(" · "))+'</small>':'')+'</span></span>'+
        '<b>'+(l.ap?xNum(l.a)+' €':done?'<em>✓</em>':xNum(q)+' €')+'</b></button>'+(it?payBtn(it):'')+'</div>';}).join("");
    h+='<div class="card plg" style="--bc:'+b.col+'"><div class="plgh"><i></i><b>'+esc(b.n)+(b.acc?'<small>'+esc(b.acc)+'</small>':'')+'</b><span>'+(sum>=0.5?eur0(sum):'✓')+'</span></div>'+body+'</div>';});
  var ex="",nx=plMonthName(plNext(ym));
  function er(id,t,sub,v){return '<div class="plw"><button class="plm" data-px="'+id+'"><span class="n"><span>'+t+'<small>'+sub+'</small></span></span><b>'+v+'</b></button></div>';}
  if(C.L.__imp.tx.length)ex+=er("__imp","Imprevistos","no estaban en el plan","−"+eur(C.imp));
  if(C.L.__aho.tx.length)ex+=er("__aho","Pagado con ahorro","no cuenta en el mes",eur(C.aho));
  if(C.outTx.length)ex+=er("__out","Pasados a "+nx,"cuentan en "+nx,eur(C.outSum));
  return h+(ex?'<div class="card plg" style="--bc:#94A3B8"><div class="plgh"><i></i><b>Fuera del plan</b></div>'+ex+'</div>':'');
}
function plLive(){
  var ym=bud.ym,C=planOf(ym)?planCalc(ym):null;if(!C||!$("plRes"))return;
  $("plRes").innerHTML=plHeroHTML(plFlow(ym),ym);$("plBody").innerHTML=plRowsHTML(C,ym);
  if($("pfI"))$("pfI").onclick=function(){plIncSheet(ym);};
  each("#plBody [data-pq]",function(b){b.onclick=function(){if(window._lpDone&&Date.now()-window._lpDone<700)return;plQuick(ym,b.dataset.pq);};});
  each("#plBody [data-px]",function(b){b.onclick=function(){plLineSheet(ym,b.dataset.px,"mes");};});
}
function plIncSheet(ym){
  var C=planCalc(ym),nx=plMonthName(plNext(ym));
  openPanel("Lo que "+(ym===plNow()?"ha entrado":"entrará"),'<div class="card pls">'+C.P.inc.map(function(i){var g=C.got[i.id],df=g?g.a-i.a:0;
      return '<div class="pli"><span>'+esc(i.n)+(g&&Math.abs(df)>=0.5?'<small>previsto '+eur(i.a)+' · <i class="'+(df<0?'neg':'pos')+'">'+plSigned(df)+'</i></small>':'')+'</span><b>'+eur(g?g.a:i.a)+'</b>'+(g?'<small class="pos">✓ cobrado</small>':'<small>previsto</small>')+'</div>'+(g&&!(i.cats||[]).length?g.tx.map(function(r){return plIncRow(r,C,ym,nx);}).join(""):'');}).join("")+
    C.xincTx.map(function(r){return plIncRow(r,C,ym,nx);}).join("")+'</div>');
  each("#sheet [data-mi]",function(s){s.onchange=function(){var id=s.dataset.mi;if(s.value==="__next"){S.plan.mon[id]=plNext(ym);plEnsure(plNext(ym));delete S.plan.assign[id];toast("Pasado al plan de "+nx);}else if(s.value==="__back"){delete S.plan.mon[id];toast("Devuelto a su mes");}else S.plan.assign[id]=s.value;commit([],[],true,true);plLive();plIncSheet(ym);};});
}
// ---------- acciones rápidas de una línea ----------
function plUndo(txt,snap,ids){toastU(txt,function(){S.plan=JSON.parse(snap);commit([],ids||[],true,true);flip(rerender);});}
function plQuick(ym,id){
  var C=planCalc(ym),o=C.L[id];if(!o)return;var l=o.l,q=Math.round((o.eff-o.spent)*100)/100,x=o.pend[0],k=x&&ym===plNow()?pendItem(l,x,ym):null,nx=plMonthName(plNext(ym)),has=!l.ap&&q>=0.5,v=x?x.a:q,de=x&&o.pend.length>1?" de "+plMonthName(x.cal):"",a=[];
  function set(i,ic,col,t,sub){return '<div class="set" id="'+i+'">'+tile(ic,col)+'<div class="nm">'+t+(sub?'<small>'+sub+'</small>':'')+'</div></div>';}
  if(k)a.push(set("pqP","check-circle",ACC,"Ya me lo han cobrado","Se apunta hoy: "+eur(-k.a)));
  if(has)a.push(set("pqN","arrow-right","#5AC8FA","Dejarlo para "+nx,"Los "+eur(v)+de+" cuentan en el mes siguiente"));
  if(has)a.push(set("pqZ","x-circle","#F87171",x?"No va a llegar":"Este mes ya no lo gasto","Quita los "+eur(v)+de+" de "+plMonthName(ym)));
  openPanel(esc(l.n),'<div class="pqh"><b>'+eur(l.ap?l.a:has?q:o.spent)+'</b><span>'+(l.ap?'apartado al cobrar':has?'por pagar':'pagado')+'</span></div>'+
    (a.length?'<div class="card mn">'+a.join("")+'</div>':'')+
    '<div class="card mn plform"><div class="set"><div class="nm">Previsto en '+plMonthName(ym)+'</div><label class="plin"><input inputmode="decimal" id="pqA" value="'+(l.a?fmtIn(l.a):"")+'" placeholder="0">€</label></div>'+
    '<div class="set" id="pqM"><div class="nm">Movimientos y más ajustes<small>'+(o.tx.length?o.tx.length+(o.tx.length===1?' movimiento · ':' movimientos · ')+eur(o.spent):'Nada pagado todavía')+'</small></div><div class="go">›</div></div></div>');
  function trim(){l.a=Math.round(o.spent*100)/100;delete l.f;}
  if($("pqP"))$("pqP").onclick=function(){closeSheet();payFc(k);};
  if($("pqN"))$("pqN").onclick=function(){var sn=JSON.stringify(S.plan),n=plNext(ym);plEnsure(n);
    if(x)S.plan.skip[x.key]=n;
    else{trim();var t=xFind(n,id);if(!t){t=plCopy(l);t.a=0;delete t.items;delete t.note;planOf(n).lines.push(t);}
      var b=Number(t.a)||0;if(b>0)t.f=xNum(b).replace(/\./g,"")+"+"+xNum(q).replace(/\./g,"");else delete t.f;t.a=Math.round((b+q)*100)/100;}
    commit([],[],true,true);closeSheet();renderPlan();plUndo(eur(v)+" pasados a "+nx,sn);};
  if($("pqZ"))$("pqZ").onclick=function(){var sn=JSON.stringify(S.plan);if(x)S.plan.skip[x.key]="no";else trim();commit([],[],true,true);closeSheet();renderPlan();plUndo("Quitado de "+plMonthName(ym),sn);};
  $("pqA").onchange=function(){var v=parseEur(this.value);if(isNaN(v))v=0;l.a=Math.max(0,Math.round(v*100)/100);delete l.f;commit([],[],true,true);plLive();plQuick(ym,id);};
  $("pqM").onclick=function(){plLineSheet(ym,id,"mes");};
}
function plIncRow(r,C,ym,nx){var from=plPer(r.f)!==ym,cur=plIncFor(r,C.P),v=cur==null?"__xinc":"inc:"+cur;
  function op(k,t){return '<option value="'+k+'"'+(k===v?" selected":"")+'>'+esc(t)+'</option>';}
  return '<div class="pli x"><span>'+esc((r.n||r.c).replace(/^Trabajo - /,""))+'<small>'+fmtDayShort(r.f)+' · '+esc(r.c)+(from?' · ↩ de '+plMonthName(plPer(r.f)):'')+'</small></span><b class="pos">+'+eur(r.a)+'</b><select class="plmv" data-mi="'+r.id+'">'+op("__xinc","Extra")+C.P.inc.filter(function(i){return !(i.cats||[]).length;}).map(function(i){return op("inc:"+i.id,i.n);}).join("")+(from?op("__back","Devolver a "+plMonthName(plPer(r.f))):op("__next","A "+nx))+op("__noinc","No contar")+'</select></div>';}
function plFab(){return !!(S.plan&&(plan.edit||plan.tab==="tab"));}
function renderPlan(){
  if(S.plan&&!plan.edit){var n0=plNow();if(bud.ym<n0)bud.ym=n0;if(plan.from&&plan.from<n0)plan.from=n0;}   // del plan solo importan este mes y los siguientes
  if(current==="bud")$("fab").classList.toggle("gone",plFab());
  // al cobrar empieza un mes nuevo: si estabas en el mes en curso, pasa solo al siguiente
  if(S.plan&&!plan.edit){var pn=plNow();if(bud.auto!==pn){if(!bud.auto||bud.ym===bud.auto)bud.ym=pn;bud.auto=pn;}if(!planOf(pn)){plEnsure(pn);commit([],[],true,true);}}
  var ym=bud.ym,h=hdr('Plan');
  if(plan.edit){$("v-bud").innerHTML=h+planEditHTML(ym);bindPlanEdit(ym);return;}
  h+='<div class="seg pltabs" id="plTab"><button data-pt="plan" class="'+(!plan.tab||plan.tab==="plan"?"on":"")+'">Mes</button><button data-pt="tab" class="'+(plan.tab==="tab"?"on":"")+'">Tabla</button><button data-pt="cua" class="'+(plan.tab==="cua"?"on":"")+'">Cuadre'+(cuaPending()?'<i class="cdot"></i>':'')+'</button></div>';
  if(plan.tab==="cua"){renderCuadre(h);return;}
  if(plan.tab==="tab"){renderTabla(h);return;}
  h+='<div class="navr"><button id="bp">‹</button><button class="lbl plper" id="plPer">'+monthLabel(ym)+'<small>'+plRange(ym)+'</small></button><button id="bn">›</button></div><div class="pcont">';
  var C=planCalc(ym);
  if(!C){var prev=planOf(addMonths(ym,-1));
    h+='<div class="card plnew">'+tile("target",ACC)+'<b>Aún no hay plan para '+esc(monthLabel(ym).toLowerCase())+'</b><div class="sub">Empieza con los importes de tu mes estándar y luego ajusta lo que cambie este mes.</div><button class="btn" id="plNew">Crear desde el mes estándar</button>'+(prev?'<button class="btn sec" id="plCopy">Copiar el de '+esc(plMonthName(addMonths(ym,-1)))+'</button>':'')+'</div>';
    h+='<button class="more" id="plEd">'+ICO("pencil-simple")+' Ver la tabla de meses</button>';
  } else {
    h+='<div class="card pfl0" id="plRes"></div><div id="plBody"></div>';
  }
  var pk=[ym,"plan"].join("|");$("v-bud").innerHTML=h+'</div>';$("v-bud").classList.toggle("still",pk===window._plKey);window._plKey=pk;
  $("bp").disabled=ym<=plNow();$("bp").onclick=function(){turnBud(-1);};$("bn").onclick=function(){turnBud(1);};
  if($("plNew"))$("plNew").onclick=function(){plEnsure(ym);commit([],[],true,true);renderPlan();toast("Plan creado ✓",2200);};
  if($("plCopy"))$("plCopy").onclick=function(){var p=plCopy(planOf(addMonths(ym,-1)));p.lines.forEach(function(l){delete l.note;});S.plan.months[ym]=p;commit([],[],true,true);renderPlan();toast("Plan copiado ✓");};
  if($("plEd"))$("plEd").onclick=function(){plan.tab="tab";plan.from=ym;plSwap();};
  if(C)plLive();
  setTimeout(function(){if(current==="bud")$("fab").classList.add("mini");},0);
  $("plPer").onclick=function(){plMonthSheet(ym);};
  bindPlTabs();
  bindSearch("#v-bud");
}
// ================= TABLA DE MESES (como el Excel) =================
// Columnas: mes estándar y los meses siguientes. Tocas una celda y escribes; admite cuentas (4×50).
var xs=null,xUndo=[],_xT=null;
function xR(v){return xNum(Math.round(v));}   // sin decimales, redondeado
function xNum(v){return eurIn(v).replace(/,00$/,"");}
function xEval(str){
  var t=String(str).replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/,/g,".").replace(/[+\-*\/.]+$/,"");
  if(!t)return 0;var tk=t.match(/\d+\.?\d*|\.\d+|[+\-*\/]/g);if(!tk||tk.join("")!==t)return null;
  var i=0;function num(){var g=1;while(tk[i]==="-"||tk[i]==="+"){if(tk[i]==="-")g=-g;i++;}var n=parseFloat(tk[i++]);return isNaN(n)?NaN:g*n;}
  function prod(){var v=num();while(tk[i]==="*"||tk[i]==="/"){var o=tk[i++],b=num();v=o==="*"?v*b:v/b;}return v;}
  var v=prod();while(tk[i]==="+"||tk[i]==="-"){var o=tk[i++],b=prod();v=o==="+"?v+b:v-b;}
  return isFinite(v)?Math.round(v*100)/100:null;
}
function xCols(){var w=Math.min(window.innerWidth,1100)-24-128,n=Math.max(2,Math.min(7,Math.floor(w/76)-1)),o=["base"];for(var i=0;i<n;i++)o.push(addMonths(plan.from,i));return o;}
function xVis(){return plan.tab==="tab"?xCols():[bud.ym];}
function xT(col){return col==="base"?S.plan.base:planOf(col)||S.plan.base;}
function xFind(col,id){var T=xT(col);return id.indexOf("inc:")===0?T.inc.filter(function(i){return "inc:"+i.id===id;})[0]:T.lines.filter(function(l){return l.id===id;})[0];}
function xAny(id){var inc=id.indexOf("inc:")===0,ms=[S.plan.base].concat(Object.keys(S.plan.months).sort().map(function(k){return S.plan.months[k];}));
  for(var i=0;i<ms.length;i++){var f=(inc?ms[i].inc:ms[i].lines).filter(function(x){return (inc?"inc:":"")+x.id===id;})[0];if(f)return f;}return null;}
function xTot(col){
  var T=xT(col),pl=0,by={};T.lines.forEach(function(l){var a=Number(l.a)||0;pl+=a;by[l.b]=(by[l.b]||0)+a;});
  var inc=T.inc.reduce(function(s,i){return s+(Number(i.a)||0);},0),x=0,got={};
  if(col!=="base"&&planOf(col)){var C=planCalc(col);inc=C.incPlan;x=C.xinc;got=C.got;}
  return {inc:inc+x,x:x,pl:pl,by:by,left:Math.round((inc+x-pl)*100)/100,got:got};
}
function xLeft(v){return Math.abs(v)<0.5?'<b class="ok">0 ✓</b>':'<b class="'+(v>0?"warn":"neg")+'">'+(v>0?"+":"−")+xR(Math.abs(v))+'</b>';}
function xCell(col,id,tot){
  var o=xFind(col,id),b=xFind("base",id),virt=col!=="base"&&!planOf(col),c="xc";
  if(col==="base")c+=" bs";else if(virt)c+=" vt";else if(o&&(!b||Math.abs(o.a-b.a)>=0.005))c+=" df";
  if(!o||!o.a)c+=" z";
  if(xs&&xs.col===col&&xs.id===id)c+=" sel";
  var sub="";if(o){if(o.f)sub=o.f;else if((o.items||[]).length)sub=o.items.length+(o.items.length===1?" cosa":" cosas");var g=tot.got[id.slice(4)];if(id.indexOf("inc:")===0&&g)sub='<i class="'+(g.a<o.a-0.5?"neg":"pos")+'">✓ '+(Math.abs(g.a-o.a)<0.005?"cobrado":xNum(g.a))+'</i>';if(xNum(o.a).length>7)c+=" lg";}
  return '<button class="'+c+'" data-xc="'+col+'" data-xi="'+id+'"><b>'+(o?xNum(o.a):"–")+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
}
function xRows(cols){var ids=[],inc=[],by={};cols.forEach(function(c){var T=xT(c);T.lines.forEach(function(l){if(!by[l.id]){by[l.id]=l;ids.push(l.id);}});T.inc.forEach(function(i){if(inc.indexOf("inc:"+i.id)<0){inc.push("inc:"+i.id);by["inc:"+i.id]=i;}});});return {ids:ids,inc:inc,by:by};}
function xHTML(){
  var cols=xCols(),R=xRows(cols),T={},now=plNow(),n0=cols.length-1;cols.forEach(function(c){T[c]=xTot(c);});
  function row(cls,head,cell){return '<div class="xr '+cls+'">'+head+cols.map(cell).join("")+'</div>';}
  var h='<div class="xt" style="--n:'+cols.length+'"><div class="xhd">'+
    row("h",'<div class="xnav"><button id="xP" aria-label="Meses anteriores">‹</button><button id="xN" aria-label="Meses siguientes">›</button></div>',function(c){return c==="base"?'<div class="xm bs"><b>Estándar</b></div>':'<button class="xm'+(c===now?" now":"")+'" data-xm="'+c+'"><b>'+MESES[+c.slice(5,7)-1].slice(0,3)+'</b><small>'+(c===now?"en curso":c.slice(0,4))+'</small></button>';})+
    row("lf",'<span class="xn">Sin asignar</span>',function(c){return '<div class="xl" data-xl="'+c+'">'+xLeft(T[c].left)+'</div>';})+'</div>';
  h+='<div class="card xb" style="--bc:var(--acc)">'+row("g",'<span class="xn"><i></i>Ingresos</span>',function(c){return '<div class="xs" data-xsi="'+c+'">'+xR(T[c].inc)+'</div>';})+
    R.inc.map(function(id){return row("l",'<span class="xn">'+esc(R.by[id].n)+'</span>',function(c){return xCell(c,id,T[c]);});}).join("")+
    (cols.some(function(c){return T[c].x>0.004;})?row("l",'<span class="xn">Extras cobrados</span>',function(c){return '<div class="xc ro">'+(T[c].x>0.004?'<b>'+xNum(T[c].x)+'</b>':'')+'</div>';}):'')+'</div>';
  plBlocks().concat([{k:"__x",n:"Sin grupo",col:"#94A3B8"}]).forEach(function(b){
    var ls=R.ids.filter(function(id){var k=R.by[id].b;return b.k==="__x"?!plBlocks().some(function(y){return y.k===k;}):k===b.k;});if(!ls.length)return;
    h+='<div class="card xb" style="--bc:'+b.col+'">'+row("g",'<span class="xn"><i></i><span>'+esc(b.n)+(b.acc?'<small>'+esc(b.acc)+'</small>':'')+'</span></span>',function(c){return '<div class="xs" data-xs="'+b.k+'|'+c+'">'+xNum(T[c].by[b.k]||0)+'</div>';})+
      ls.map(function(id){return row("l",'<button class="xn" data-xe="'+id+'"><u>'+esc(R.by[id].n)+'</u></button>',function(c){return xCell(c,id,T[c]);});}).join("")+'</div>';});
  return h+'</div>';
}
function renderTabla(h){
  if(!plan.from)plan.from=bud.ym<plNow()?bud.ym:plNow();
  h+='<div class="pcont">'+xHTML()+'<div class="xft"><button class="chip" id="xAdd">'+ICO("plus-bold")+'Nueva línea</button><button class="chip" id="xOrg">'+ICO("pencil-simple")+'Organizar</button></div>'+
    '<div class="cuhint">Toca un importe para cambiarlo; puedes escribir cuentas, como 4×50. En verde, lo que cambia respecto al mes estándar. Toca el nombre de un mes para copiarlo de otro o cambiar el día en que empieza.</div></div>';
  $("v-bud").innerHTML=h;var pk="tab";$("v-bud").classList.toggle("still",pk===window._plKey);window._plKey=pk;
  bindPlTabs();bindSearch("#v-bud");xBind();
  $("xAdd").onclick=function(){xClose();var l={id:"l"+uid().slice(0,8),n:"Nueva línea",b:(plBlocks()[plBlocks().length-1]||{}).k,a:0,cats:[],kw:[],fx:false},n0=plNow();
    S.plan.base.lines.push(plCopy(l));Object.keys(S.plan.months).forEach(function(k){if(k>=n0)S.plan.months[k].lines.push(plCopy(l));});commit([],[],true,true);renderPlan();plLineSheet(plan.from,l.id,"base",true);};
  $("xOrg").onclick=function(){xClose();plan.edit="base";plSwap();};
}
function xBind(){
  each("#v-bud [data-xi]",function(b){b.onclick=function(){xSel(b.dataset.xc,b.dataset.xi);};});
  each("#v-bud [data-xe]",function(b){b.onclick=function(){xClose();plLineSheet(plan.from,b.dataset.xe,S.plan.base.lines.some(function(l){return l.id===b.dataset.xe;})?"base":"mes");};});
  each("#v-bud [data-xm]",function(b){b.onclick=function(){xClose();plMonthSheet(b.dataset.xm);};});
  $("xP").disabled=plan.from<=plNow();$("xP").onclick=function(){xTurn(-1);};$("xN").onclick=function(){xTurn(1);};
}
// cambiar de meses: solo se mueven las columnas, la de nombres y la estándar se quedan
function xMv(){return [].slice.call(document.querySelectorAll("#v-bud .xt .xr>:nth-child(n+3)"));}
function xDrag(dx,back){var v=document.querySelector("#v-bud .xt");if(!v)return;v.classList.toggle("bk",!!back);v.style.setProperty("--dx",(dx*0.4).toFixed(1)+"px");v.style.setProperty("--do",String(1-Math.min(0.55,Math.abs(dx)/260)));}
function xTurn(k){
  if(k<0&&plan.from<=plNow()){xDrag(0,true);return;}
  var v=document.querySelector("#v-bud .xt");if(!v||v._t)return;v._t=1;xClose();
  v.classList.add("bk");v.style.setProperty("--dx",(k>0?-46:46)+"px");v.style.setProperty("--do","0");
  setTimeout(function(){plan.from=addMonths(plan.from,k);var d=document.createElement("div");d.innerHTML=xHTML();var nw=d.firstChild;
    nw.style.setProperty("--dx",(k>0?46:-46)+"px");nw.style.setProperty("--do","0");v.replaceWith(nw);xBind();void nw.offsetWidth;nw.classList.add("bk");nw.style.setProperty("--dx","0px");nw.style.setProperty("--do","1");_rv.bud=viewSig("bud");},170);
}
// ---------- teclado de la tabla ----------
function xKeyb(){
  var k=$("xk");if(k)return k;k=document.createElement("div");k.id="xk";k.className="xk";
  k.innerHTML='<div class="xkt"><div class="xki"><small id="xkN"></small><b id="xkV"></b></div><button id="xkU" aria-label="Deshacer">↶</button></div><div class="xka" id="xkA"></div>'+
    '<div class="xkg">'+["7","8","9","×","del","4","5","6","+","right","1","2","3","−","down","0",",","÷","ok"].map(function(c){return '<button data-x="'+c+'" class="'+(/\d|,/.test(c)?"":c==="ok"?"ok":c.length>1?"nv":"op")+(c==="0"?" w2":"")+'" aria-label="'+({del:"Borrar",right:"Mes siguiente",down:"Línea siguiente",ok:"Listo"}[c]||c)+'">'+({del:"⌫",right:"→",down:"↓",ok:"✓"}[c]||c)+'</button>';}).join("")+'</div>';
  document.body.appendChild(k);
  each("#xk [data-x]",function(b){b.addEventListener("pointerdown",function(e){e.preventDefault();b.classList.add("dn");setTimeout(function(){b.classList.remove("dn");},130);xKey(b.dataset.x);});});
  $("xkU").onclick=xBack;return k;
}
function xSel(col,id){
  var first=!xs;if(xs)xLeave();
  var o=xFind(col,id);xs={col:col,id:id,str:o?(o.f||xNum(o.a).replace(/\./g,"")):"0",fresh:true};
  xKeyb();each("#v-bud .xc.sel",function(b){b.classList.remove("sel");});var el=xEl(col,id);if(el)el.classList.add("sel");
  document.body.classList.add("xkon");requestAnimationFrame(function(){if(xs)$("xk").classList.add("on");});xShow();
  setTimeout(function(){xSee(el);},first?60:0);
}
function xEl(col,id){return document.querySelector('#v-bud [data-xc="'+col+'"][data-xi="'+id+'"]');}
function xSee(el){if(!el||!xs)return;var m=$("main"),r=el.getBoundingClientRect(),hd=document.querySelector("#v-bud .xhd"),top=(hd?hd.getBoundingClientRect().height:90)+70,bot=window.innerHeight-$("xk").offsetHeight-14,d=r.bottom>bot?r.bottom-bot+40:r.top<top?r.top-top-20:0;if(d)m.scrollTo({top:m.scrollTop+d,behavior:"smooth"});}
function xLbl(col){return col==="base"?"Mes estándar":monthLabel(col);}
function xShow(){
  if(!xs)return;var o=xFind(xs.col,xs.id)||xAny(xs.id),b=xFind("base",xs.id),v=xEval(xs.str),op=/[×÷+−]/.test(xs.str),inc=xs.id.indexOf("inc:")===0;
  $("xkN").textContent=(o?o.n:"")+" · "+xLbl(xs.col);$("xkV").innerHTML='<span class="'+(xs.fresh?"fr":"")+'">'+esc(xs.str||"0")+'</span>'+(op?'<em>= '+(v==null?"…":xNum(v))+' €</em>':'<em>€</em>');
  var left=xTot(xs.col).left,a=[];
  if(Math.abs(left)>=0.005)a.push('<button data-xa="zero">Cuadrar a 0</button>');
  if(!inc)a.push('<button data-xa="items">Desglose'+(o&&(o.items||[]).length?' ('+o.items.length+')':'')+'</button>');
  if(xs.col!=="base"&&b)a.push('<button data-xa="std">Estándar '+xNum(b.a)+'</button>');
  if(xs.col!=="base")a.push('<button data-xa="copy">Copiar →</button>');
  $("xkA").innerHTML=a.join("");each("#xkA [data-xa]",function(x){x.onclick=function(){xAct(x.dataset.xa);};});
  $("xkU").classList.toggle("off",!xUndo.length);
}
// escribir en el plan: crea el mes o la línea si hace falta
function xSet(col,id,fn){
  if(col!=="base")plEnsure(col);var T=xT(col),inc=id.indexOf("inc:")===0,o=xFind(col,id);
  if(!o){var t=plCopy(xAny(id));t.a=0;delete t.f;delete t.items;delete t.note;(inc?T.inc:T.lines).push(t);o=xFind(col,id);if(!inc)plSyncStructure(S.plan.base);}
  fn(o);xPaint(col,id);clearTimeout(_xT);_xT=setTimeout(xFlush,600);
}
function xFlush(){if(!_xT)return;clearTimeout(_xT);_xT=null;commit([],[],true,true);_rv.bud=viewSig("bud");}
function xKeep(col,id){var o=xFind(col,id);xUndo.push({col:col,id:id,a:o?o.a:0,f:o&&o.f});if(xUndo.length>40)xUndo.shift();}
function xPaint(col,id){
  var T=xTot(col),was=document.querySelector('#v-bud .xc.vt[data-xc="'+col+'"]');
  if(was&&planOf(col)){each('#v-bud [data-xc="'+col+'"]',function(e){e.classList.remove("vt");});}
  function put(c){var e=xEl(c,id);if(!e)return;var d=document.createElement("div");d.innerHTML=xCell(c,id,xTot(c));e.className=d.firstChild.className;e.innerHTML=d.firstChild.innerHTML;}
  if(plan.tab!=="tab"){put(col);plLive();return;}
  if(col==="base")xCols().forEach(put);else put(col);
  (col==="base"?xCols():[col]).forEach(function(c){var t=c===col?T:xTot(c);each('#v-bud [data-xs$="|'+c+'"]',function(e){e.textContent=xNum(t.by[e.dataset.xs.split("|")[0]]||0);});
    var i=document.querySelector('#v-bud [data-xsi="'+c+'"]');if(i)i.textContent=xR(t.inc);var l=document.querySelector('#v-bud [data-xl="'+c+'"]');if(l)l.innerHTML=xLeft(t.left);});
}
function xWrite(){var v=xEval(xs.str);if(v==null)return;v=Math.max(0,v);var f=/[×÷+−]/.test(xs.str)?xs.str.replace(/[×÷+−,]+$/,""):null;if(f&&!/[×÷+−]/.test(f))f=null;
  if(!xs.kept){xKeep(xs.col,xs.id);xs.kept=true;}
  xSet(xs.col,xs.id,function(o){o.a=v;if(f)o.f=f;else delete o.f;});}
function xKey(c){
  if(!xs)return;var op="×÷+−".indexOf(c)>=0;
  if(c==="ok"){xClose();return;}
  if(c==="down"||c==="up"||c==="right"||c==="left"){xMove(c);return;}
  if(c==="del"){xs.str=xs.str.slice(0,-1);xs.fresh=false;}
  else if(op){xs.fresh=false;if(!xs.str)return;xs.str=xs.str.replace(/[×÷+−,]$/,"")+c;}
  else{if(xs.fresh){xs.str="";xs.fresh=false;}var last=xs.str.split(/[×÷+−]/).pop();
    if(c===","){if(last.indexOf(",")>=0)return;if(!last)xs.str+="0";}
    else if(last==="0")xs.str=xs.str.slice(0,-1);
    else if(/,\d\d$/.test(last)||last.length>8)return;
    if(xs.str.length>22)return;xs.str+=c;}
  xWrite();xShow();
}
function xLeave(){if(xs)xs.kept=false;}
function xMove(d){
  var els=[].slice.call(document.querySelectorAll('#v-bud .xc[data-xi]')),cols=xVis(),ci=cols.indexOf(xs.col),ids=[];els.forEach(function(e){if(ids.indexOf(e.dataset.xi)<0)ids.push(e.dataset.xi);});var ri=ids.indexOf(xs.id);
  if(d==="down"||d==="up"){ri+=d==="down"?1:-1;if(ri<0||ri>=ids.length){if(d==="down")xClose();return;}xSel(xs.col,ids[ri]);}
  else{ci+=d==="right"?1:-1;if(ci<0||ci>=cols.length)return;xSel(cols[ci],xs.id);}
}
function xAct(k){
  var col=xs.col,id=xs.id;
  if(k==="items"){xClose();xItems(col,id);return;}
  if(k==="copy"){var o=xFind(col,id),nx=addMonths(col,1),cp={a:o?o.a:0,f:o&&o.f};xKeep(nx,id);xSet(nx,id,function(q){q.a=cp.a;if(cp.f)q.f=cp.f;else delete q.f;});
    if(xVis().indexOf(nx)>=0)xSel(nx,id);else toast("Copiado a "+plMonthName(nx)+" ✓");xShow();return;}
  xKeep(col,id);
  if(k==="std"){var b=xFind("base",id);xSet(col,id,function(q){q.a=b.a;if(b.f)q.f=b.f;else delete q.f;});}
  if(k==="zero"){var left=xTot(col).left,inc=id.indexOf("inc:")===0,c=xFind(col,id),v=Math.round(((c?c.a:0)+(inc?-left:left))*100)/100;
    if(v<0){xUndo.pop();toast("No llega: habría que recortar "+eur(-v)+" más en otra línea",3200);return;}
    xSet(col,id,function(q){q.a=v;delete q.f;});}
  xSel(col,id);
}
function xBack(){var u=xUndo.pop();if(!u)return;xSet(u.col,u.id,function(o){o.a=u.a;if(u.f)o.f=u.f;else delete o.f;});if(xVis().indexOf(u.col)<0){xShow();return;}xs=null;xSel(u.col,u.id);}
function xClose(){xFlush();if(!xs)return;xs=null;each("#v-bud .xc.sel",function(b){b.classList.remove("sel");});var k=$("xk");if(k)k.classList.remove("on");document.body.classList.remove("xkon");}
document.addEventListener("visibilitychange",function(){if(document.hidden)xFlush();});
document.addEventListener("keydown",function(e){if(!xs||/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||"")||e.metaKey||e.ctrlKey)return;
  var m={"*":"×",x:"×","/":"÷","+":"+","-":"−",".":",",",":",",Backspace:"del",Enter:"down",ArrowDown:"down",ArrowUp:"up",ArrowRight:"right",ArrowLeft:"left",Tab:e.shiftKey?"left":"right",Escape:"ok"},c=/^\d$/.test(e.key)?e.key:m[e.key];if(c){e.preventDefault();xKey(c);}});
document.addEventListener("click",function(e){if(xs&&!e.target.closest("#xk,.xt,.xg,.tabbar,#toast"))xClose();},true);
window.addEventListener("resize",function(){if(current==="bud"&&plan.tab==="tab"&&!plan.edit&&!xs&&!document.querySelector("#sheet.on")){var t=document.querySelector("#v-bud .xt");if(t&&+t.style.getPropertyValue("--n")!==xCols().length)renderPlan();}});
// ---------- desglose de una línea ----------
function xItems(col,id){
  var o=xFind(col,id);if(!o)return;var it=plCopy(o.items||[]);
  openPanel(esc(o.n),'<div class="cuwh">'+esc(xLbl(col))+' · anota qué hay dentro de esta línea. El total no cambia hasta que tú lo digas.</div><div class="card mn plform" id="xiL"></div><button class="pladd" id="xiA">'+ICO("plus-bold")+'Añadir</button><div class="card xiT" id="xiT"></div>');
  function save(){xSet(col,id,function(q){var v=it.filter(function(x){return x.n||x.a;});if(v.length)q.items=plCopy(v);else delete q.items;});xFlush();}
  function tot(){var q=xFind(col,id),s=it.reduce(function(a,x){return a+(Number(x.a)||0);},0),d=Math.round((q.a-s)*100)/100;
    $("xiT").innerHTML='<div class="pli"><span>Previsto en la línea</span><b>'+eur(q.a)+'</b></div><div class="pli"><span>Suma del desglose</span><b>'+eur(s)+'</b></div><div class="pli"><span>'+(d>=-0.004?'Sin detallar':'El desglose se pasa')+'</span><b class="'+(d<-0.004?'neg':'')+'">'+eur(Math.abs(d))+'</b></div>'+(it.length&&Math.abs(d)>=0.005?'<button class="btn sec" id="xiS">Poner el total en '+eur(s)+'</button>':'');
    if($("xiS"))$("xiS").onclick=function(){xKeep(col,id);xSet(col,id,function(z){z.a=Math.round(s*100)/100;delete z.f;});xFlush();tot();};}
  function draw(foc){
    $("xiL").innerHTML=it.map(function(x,i){return '<div class="pll ed"><input class="plnm" data-n="'+i+'" placeholder="Concepto" value="'+esc(x.n)+'"><label class="plin"><input inputmode="decimal" data-v="'+i+'" placeholder="0" value="'+(x.a?fmtIn(x.a):"")+'">€</label><button class="plx2" data-d="'+i+'" aria-label="Quitar">'+ICO("trash")+'</button></div>';}).join("")||'<div class="empty">Nada anotado todavía.</div>';
    each("#xiL [data-n]",function(e){e.oninput=function(){it[+e.dataset.n].n=e.value.trim();};e.onchange=save;});
    each("#xiL [data-v]",function(e){e.oninput=function(){var v=parseEur(e.value);it[+e.dataset.v].a=isNaN(v)?0:Math.round(v*100)/100;tot();};e.onchange=save;});
    each("#xiL [data-d]",function(e){e.onclick=function(){it.splice(+e.dataset.d,1);save();draw();};});
    if(foc){var x=document.querySelectorAll("#xiL [data-n]");if(x.length)x[x.length-1].focus();}tot();}
  $("xiA").onclick=function(){it.push({n:"",a:0});draw(true);};draw();
}
// ---------- opciones de un mes ----------
function plMonthSheet(ym){
  var man=S.plan.st&&S.plan.st[ym],pay=plPays().pay[ym],prev=addMonths(ym,-1),ex=!!planOf(ym);
  openPanel(monthLabel(ym),'<div class="card mn plform"><div class="set"><div class="nm">Empieza el<small>'+(man?'Fijado por ti':pay?'Automático: cobraste la nómina ese día':'Automático: día 1, o antes si cobras la nómina')+'</small></div><input type="date" class="plnin" id="msD" value="'+plStart(ym)+'"></div>'+(man?'<div class="set" id="msA"><div class="nm">Volver a automático</div><div class="go">›</div></div>':'')+'</div>'+
    '<div class="card mn"><div class="set" id="msV"><div class="nm">Ver '+plMonthName(ym)+'<small>Lo que queda por pagar y con cuánto acabas</small></div><div class="go">›</div></div><div class="set" id="msS"><div class="nm">Poner los importes del mes estándar</div></div>'+(planOf(prev)?'<div class="set" id="msC"><div class="nm">Copiar los importes de '+plMonthName(prev)+'</div></div>':'')+'</div>');
  function put(src,t){plEnsure(ym);var m=planOf(ym),by={};src.lines.forEach(function(l){by[l.id]=l;});
    m.lines.forEach(function(l){var q=by[l.id];if(!q)return;l.a=q.a;if(q.f)l.f=q.f;else delete l.f;if(q.items)l.items=plCopy(q.items);else delete l.items;});
    src.lines.forEach(function(q){if(!m.lines.some(function(l){return l.id===q.id;}))m.lines.push(plCopy(q));});m.inc=plCopy(src.inc);commit([],[],true,true);closeSheet();renderPlan();toast(t);}
  $("msD").onchange=function(){var v=this.value,lo=addDays(ym+"-01",-20),hi=addDays(ym+"-01",14);if(!v)return;if(v<lo||v>hi){toast("Elige un día entre el "+fmtDayShort(lo)+" y el "+fmtDayShort(hi),3000);this.value=plStart(ym);return;}
    if(!S.plan.st)S.plan.st={};S.plan.st[ym]=v;commit([],[],true,true);renderPlan();plMonthSheet(ym);toast(plMonthName(ym)[0].toUpperCase()+plMonthName(ym).slice(1)+" empieza el "+fmtDayShort(v)+" ✓");};
  if($("msA"))$("msA").onclick=function(){delete S.plan.st[ym];commit([],[],true,true);renderPlan();plMonthSheet(ym);};
  $("msV").onclick=function(){closeSheet();bud.ym=ym;plan.tab="plan";$("fab").classList.remove("mini");plSwap();};
  $("msS").onclick=function(){var el=this.querySelector(".nm");twoTap(el,ex?"Toca otra vez: se cambian los importes de "+plMonthName(ym):"Toca otra vez para confirmar",function(){put(S.plan.base,"Importes del mes estándar ✓");});};
  if($("msC"))$("msC").onclick=function(){var el=this.querySelector(".nm");twoTap(el,"Toca otra vez: se cambian los importes de "+plMonthName(ym),function(){put(planOf(prev),"Copiado de "+plMonthName(prev)+" ✓");});};
}
// ================= CUADRE CON EL BANCO =================
// Escribes lo que marca cada banco y se compara con lo apuntado hasta hoy. Openbank y Trade Republic van juntas (en la app son una sola cuenta).
function cuaWallets(){return S.wallets.filter(function(w){return !w.hidden&&!w.inv;}).map(function(w){var n=w.name.toLowerCase(),two=/openbank/.test(n)&&/trade/.test(n);
  return {w:w.name,lbl:w.name.replace(/^Cuenta\s+/i,""),parts:two?[["ob","Openbank"],["tr","Trade Republic"]]:[["v","Saldo en el banco"]]};});}
function cuaApp(w){var t=today(),s=0;TX.forEach(function(r){if(r.w===w&&r.f<=t)s+=r.a;});return Math.round(s*100)/100;}
function cuaData(){if(!S.cuadre)S.cuadre={draft:{},hist:[]};var c=S.cuadre;if(!c.draft)c.draft={};if(!c.hist)c.hist=[];
  // lo escrito otro día no vale hoy: queda como pista gris en la casilla
  if(c.draftD&&c.draftD!==today()){if(Object.keys(c.draft).length)c.prev=c.draft;c.draft={};c.draftD=today();}return c;}
function cuaPending(){var c=S.cuadre;if(!c||!c.hist||!c.hist.length)return false;var h=c.hist[0];return Math.abs(h.tot)>=0.005;}
function cuaBank(W,d){var any=false,s=0;W.parts.forEach(function(p){var v=d[W.w+"|"+p[0]];if(v!==undefined&&v!==""&&!isNaN(parseEur(v))){any=true;s+=parseEur(v);}});return any?Math.round(s*100)/100:null;}
function cuaAgo(iso){var d=Math.round((new Date(today())-new Date(iso.slice(0,10)))/864e5);return d<=0?"hoy":d===1?"ayer":"hace "+d+" días";}
function cuaDiffHTML(d){if(d==null)return '<em class="cdf mut">—</em>';if(Math.abs(d)<0.005)return '<em class="cdf ok">0 € ✓</em>';return '<em class="cdf '+(d>0?"pos":"neg")+'">'+(d>0?"+":"−")+eur(Math.abs(d))+'</em>';}
function cuaCards(){var D=cuaData().draft;return cuaWallets().map(function(W){var a=cuaApp(W.w),b=cuaBank(W,D),d=b==null?null:b-a;
  return '<div class="card cua'+(d==null?"":Math.abs(d)<0.005?" ok":" off")+'" data-cw="'+esc(W.w)+'"><div class="cuh"><b>'+esc(W.lbl)+'</b>'+cuaDiffHTML(d)+'</div>'+
    W.parts.map(function(p){var k=W.w+"|"+p[0];return '<label class="cui"><span>'+p[1]+'</span><input inputmode="decimal" autocomplete="off" data-ck="'+esc(k)+'" placeholder="'+esc((cuaData().prev||{})[k]||"0,00")+'" value="'+esc(D[k]!=null?D[k]:"")+'"><i>€</i></label>';}).join("")+
    '<div class="cur"><span>'+(W.parts.length>1?'Suma en el banco':'En el banco')+'</span><b>'+(b==null?'—':eur(b))+'</b></div><div class="cur"><span>Apuntado en Finapp</span><b>'+eur(a)+'</b></div>'+
    (d!=null&&Math.abs(d)>=0.005?'<button class="cuwhy" data-why="'+esc(W.w)+'">'+(d>0?'Hay '+eur(d)+' más en el banco':'Faltan '+eur(-d)+' en el banco')+' · ver movimientos ›</button>':'')+'</div>';}).join("");}
function cuaTotHTML(){var D=cuaData().draft,ta=0,tb=0,n=0,all=true;cuaWallets().forEach(function(W){var a=cuaApp(W.w),b=cuaBank(W,D);ta+=a;if(b==null)all=false;else{tb+=b;n++;}});
  if(!n)return '<div class="cutot empty"><b>Escribe el saldo de cada banco</b><small>Lo comparo con lo apuntado hasta hoy</small></div>';
  var d=Math.round((tb-ta)*100)/100,ok=Math.abs(d)<0.005;
  return '<div class="cutot '+(ok?"ok":d>0?"pos":"neg")+'"><span>'+(all?'Total':'Total (falta alguna cuenta)')+'</span><b>'+(ok?'Todo cuadra ✓':(d>0?'+':'−')+eur(Math.abs(d)))+'</b><small>'+(ok?'Lo del banco coincide con lo apuntado':d>0?'Tienes más dinero en el banco que apuntado: algún ingreso sin apuntar':'Tienes menos dinero en el banco que apuntado: algún gasto sin apuntar')+'</small></div>';}
function cuaHistHTML(){var H=cuaData().hist;if(!H.length)return "";
  return '<div class="card cuhist"><div class="plsh"><b>Cuadres anteriores</b></div>'+H.slice(0,8).map(function(x){var ok=Math.abs(x.tot)<0.005;
    return '<div class="cuhr"><span>'+fmtDayShort(x.d)+'<small>'+cuaAgo(x.d)+'</small></span>'+(ok?'<em class="cdf ok">Cuadraba ✓</em>':'<em class="cdf '+(x.tot>0?"pos":"neg")+'">'+(x.tot>0?'+':'−')+eur(Math.abs(x.tot))+'</em>')+'</div>';}).join("")+'</div>';}
function fmtDayShort(iso){var d=iso.slice(0,10);return +d.slice(8,10)+' '+MESES[+d.slice(5,7)-1].slice(0,3).toLowerCase()+(Math.abs(new Date(d)-new Date(today()))>200*864e5?' '+d.slice(0,4):'');}
function renderCuadre(h){
  var H=cuaData().hist,last=H[0];
  h+='<div class="pcont"><div class="cutop">'+(last?'Último cuadre '+cuaAgo(last.d)+(Math.abs(last.tot)<0.005?' · cuadraba ✓':' · desvío '+(last.tot>0?'+':'−')+eur(Math.abs(last.tot))):'Escribe lo que te marca cada banco hoy')+'</div>';
  h+='<div id="cuCards">'+cuaCards()+'</div><div class="card" id="cuTot">'+cuaTotHTML()+'</div>';
  h+='<button class="btn" id="cuSave">Guardar cuadre de hoy</button>'+(Object.keys(cuaData().draft).length?'<button class="more" id="cuClr">Borrar los saldos escritos</button>':'');
  h+='<div class="cuhint">El desvío es lo del banco menos lo apuntado: <b class="pos">+</b> hay más dinero en el banco, <b class="neg">−</b> hay menos. Openbank y Trade Republic se comparan juntas porque en Finapp son una sola cuenta. Indexa no entra: su valor cambia con el mercado.</div>';
  h+=cuaHistHTML()+'</div>';
  $("v-bud").innerHTML=h;var pk="cua";$("v-bud").classList.toggle("still",pk===window._plKey);window._plKey=pk;
  bindPlTabs();bindCua();bindSearch("#v-bud");setTimeout(function(){$("fab").classList.add("mini");},0);
}
function bindCua(){
  function upd(){var D=cuaData().draft;cuaWallets().forEach(function(W){var card=document.querySelector('#v-bud .cua[data-cw="'+CSS.escape(W.w)+'"]');if(!card)return;var a=cuaApp(W.w),b=cuaBank(W,D),d=b==null?null:b-a;
      card.classList.toggle("ok",d!=null&&Math.abs(d)<0.005);card.classList.toggle("off",d!=null&&Math.abs(d)>=0.005);
      card.querySelector(".cuh em").outerHTML=cuaDiffHTML(d);card.querySelectorAll(".cur b")[0].textContent=b==null?"—":eur(b);
      var wb=card.querySelector(".cuwhy");if(d!=null&&Math.abs(d)>=0.005){var t=(d>0?'Hay '+eur(d)+' más en el banco':'Faltan '+eur(-d)+' en el banco')+' · ver movimientos ›';if(wb)wb.textContent=t;else{card.insertAdjacentHTML("beforeend",'<button class="cuwhy" data-why="'+esc(W.w)+'">'+t+'</button>');bindWhy();}}else if(wb)wb.remove();});
    $("cuTot").innerHTML=cuaTotHTML();}
  var tm=null;
  each("#v-bud [data-ck]",function(inp){inp.addEventListener("input",function(){var c=cuaData(),D=c.draft;c.draftD=today();if(inp.value.trim()==="")delete D[inp.dataset.ck];else D[inp.dataset.ck]=inp.value.trim();upd();
      clearTimeout(tm);tm=setTimeout(function(){commit([],[],true,true);},900);});
    inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();inp.blur();}});
    inp.addEventListener("blur",function(){var v=parseEur(inp.value);if(inp.value.trim()!==""&&!isNaN(v)){inp.value=eurIn(v);cuaData().draft[inp.dataset.ck]=inp.value;}});});
  function bindWhy(){each("#v-bud [data-why]",function(b){b.onclick=function(){cuaWhy(b.dataset.why);};});}
  bindWhy();
  $("cuSave").onclick=function(){var D=cuaData().draft,rows=[],tot=0;cuaWallets().forEach(function(W){var a=cuaApp(W.w),b=cuaBank(W,D);if(b==null)return;var d=Math.round((b-a)*100)/100;tot+=d;rows.push({w:W.w,app:a,bank:b,d:d});});
    if(!rows.length){toast("Escribe primero el saldo de algún banco");return;}
    tot=Math.round(tot*100)/100;var c=cuaData();if(c.hist[0]&&c.hist[0].d.slice(0,10)===today())c.hist.shift();c.hist.unshift({d:today(),rows:rows,tot:tot});c.hist=c.hist.slice(0,60);
    commit([],[],true,true);toast(Math.abs(tot)<0.005?"Cuadre guardado · todo cuadra ✓":"Cuadre guardado · desvío "+(tot>0?"+":"−")+eur(Math.abs(tot)),2600);renderPlan();};
  if($("cuClr"))$("cuClr").onclick=function(){var el=this;twoTap(el,"Toca otra vez para borrarlos",function(){cuaData().draft={};commit([],[],true,true);renderPlan();});};
}
function addDays(d,n){var x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10);}
function eurIn(v){var n=Math.round(v*100)/100,neg=n<0,p=Math.abs(n).toFixed(2).split(".");return (neg?"-":"")+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+p[1];}
// movimientos de la cuenta desde el último día en que cuadró (o las dos últimas semanas)
function cuaWhy(w){var H=cuaData().hist,since=null;
  for(var i=0;i<H.length;i++){var r=(H[i].rows||[]).filter(function(x){return x.w===w;})[0];if(r&&Math.abs(r.d)<0.005){since=H[i].d.slice(0,10);break;}}
  var from=since||addDays(today(),-14),rows=ALL().filter(function(r){return r.w===w&&r.f>=from&&r.f<=today();});
  openPanel("Movimientos de "+esc(w.replace(/^Cuenta\s+/i,"")),'<div class="cuwh">'+(since?'Desde el último cuadre correcto ('+fmtDayShort(since)+')':'De las dos últimas semanas')+'. Busca un gasto o ingreso que falte o tenga mal el importe.</div>'+txList(rows,200,false));
  bindTxRows("#sheet");}
function bindPlTabs(){each("#v-bud [data-pt]",function(b){b.onclick=function(){var t=b.dataset.pt;if((plan.tab||"plan")===t)return;xClose();if(t==="tab")plan.from=bud.ym<plNow()?bud.ym:plNow();plan.tab=t;if(t!=="cua")$("fab").classList.remove("mini");var v=$("v-bud");v.classList.add("plfade");setTimeout(function(){renderPlan();scrollTop0();v.classList.remove("plfade");},140);};});}
function plSwap(){var v=$("v-bud");v.classList.add("plfade");setTimeout(function(){renderPlan();scrollTop0();v.classList.remove("plfade");v.classList.add("plin");setTimeout(function(){v.classList.remove("plin");},380);},140);}
function plTarget(ym){return plan.edit==="base"?S.plan.base:planOf(ym);}
// estructura común: nombre, grupo, qué se descuenta y orden se copian al estándar y a todos los meses
function plSyncStructure(src){
  var ord={};src.lines.forEach(function(l,i){ord[l.id]=i;});
  var by={};src.lines.forEach(function(l){by[l.id]=l;});
  [S.plan.base].concat(Object.keys(S.plan.months).map(function(k){return S.plan.months[k];})).forEach(function(m){if(m===src)return;
    m.lines.forEach(function(x){var s=by[x.id];if(s){x.n=s.n;x.b=s.b;x.cats=(s.cats||[]).slice();x.kw=(s.kw||[]).slice();x.ap=!!s.ap;x.fx=!!s.fx;}});
    m.lines=m.lines.map(function(x,i){return {x:x,i:i};}).sort(function(a,b){var oa=ord[a.x.id],ob=ord[b.x.id];if(oa==null&&ob==null)return a.i-b.i;if(oa==null)return 1;if(ob==null)return -1;return oa-ob;}).map(function(o){return o.x;});});
}
function plSumHTML(T){var inc=T.inc.reduce(function(s,i){return s+(Number(i.a)||0);},0),pl=T.lines.reduce(function(s,l){return s+(Number(l.a)||0);},0);
  var x=0;if(plan.edit==="mes"){var C=planCalc(bud.ym);if(C)x=C.xinc;}inc+=x;var pa=inc-pl;
  return '<div><span>'+(x>0.004?'Ingresos + extras':'Ingresos')+'</span><b>'+eur(inc)+'</b></div><div><span>Planificado</span><b>'+eur(pl)+'</b></div><div class="'+(pa>-0.005?"ok":"neg")+'"><span>'+(pa>=-0.004?"Sin asignar":"Te pasas")+'</span><b>'+eur(Math.abs(pa))+'</b></div>';}
function planEditHTML(ym){
  var base=plan.edit==="base",T=plTarget(ym);
  var h='<div class="pled-top"><div><b>'+(base?'Organizar el plan':'Ajustar '+esc(monthLabel(ym).toLowerCase()))+'</b><small>'+(base?'Arrastra para ordenar y toca para editar: vale para todos los meses. Los importes son los del mes estándar.':'Importes y notas: solo este mes.')+'</small></div><button class="btn sm" id="plDone">Hecho</button></div>';
  h+='<div class="card plsum" id="plSum">'+plSumHTML(T)+'</div>';
  h+='<div class="card pledc"><div class="pledh"><b>Ingresos</b></div>'+T.inc.map(function(i){return '<div class="pll ed"><input class="plnm" data-in="'+i.id+'" value="'+esc(i.n)+'"><label class="plin"><input inputmode="decimal" data-ia="'+i.id+'" value="'+fmtIn(i.a)+'">€</label><button class="plx2" data-idel="'+i.id+'" aria-label="Quitar">'+ICO("trash")+'</button></div>';}).join("")+'<button class="pladd" id="plAddInc">'+ICO("plus-bold")+'Ingreso</button></div>';
  h+='<div id="plBlocks">'+plBlocks().map(function(b){var ls=T.lines.filter(function(l){return l.b===b.k;}),tot=ls.reduce(function(s,l){return s+l.a;},0);
    return '<div class="card plb ed" data-bk="'+b.k+'" style="--bc:'+b.col+'"><div class="plbh"><span class="drg bdrg" aria-label="Mover grupo">'+'<svg class="grip" viewBox="0 0 12 18"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></svg>'+'</span><button class="plbcol" data-bcol="'+b.k+'"><i></i></button><button class="plbn" data-bed="'+b.k+'"><b>'+esc(b.n)+'</b><small>'+esc(b.acc||"Sin cuenta")+'</small></button><span class="plbt">'+eur0(tot)+'</span></div>'+
      '<div class="plrows" data-bk="'+b.k+'">'+ls.map(function(l){return '<div class="pll ed" data-id="'+l.id+'"><span class="drg ldrg" aria-label="Mover">'+'<svg class="grip" viewBox="0 0 12 18"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></svg>'+'</span><button class="pln" data-le="'+l.id+'"><span>'+esc(l.n)+'</span><small>'+esc(plMapTxt(l))+'</small></button><label class="plin"><input inputmode="decimal" data-pa="'+l.id+'" value="'+fmtIn(l.a)+'">€</label></div>';}).join("")+
      '<button class="pladd" data-addl="'+b.k+'">'+ICO("plus-bold")+'Línea</button></div></div>';}).join("")+'</div>';
  h+='<button class="btn sec" id="plAddBlk">'+ICO("plus-bold")+' Nuevo grupo</button>';
  if(!base)h+='<button class="btn sec" id="plReset">Volver a los importes del mes estándar</button>';
  return h;
}
function plMapTxt(l){if(l.ap)return "Se aparta (no lleva gastos)";var c=(l.cats||[]).length,k=(l.kw||[]).filter(Boolean);return (c?c+" categoría"+(c===1?"":"s"):"")+(c&&k.length?" · ":"")+(k.length?"notas: "+k.join(", "):"")||"Sin asignar gastos";}
function bindPlanEdit(ym){
  var T=plTarget(ym);
  function sum(){var el=$("plSum");if(el)el.innerHTML=plSumHTML(T);}
  function save(struct){if(struct)plSyncStructure(T);commit([],[],true,true);}
  $("plDone").onclick=function(){plan.edit=null;plSwap();};
  each("#v-bud [data-pa]",function(inp){inp.onchange=function(){var v=parseEur(inp.value);if(isNaN(v))v=0;T.lines.forEach(function(l){if(l.id===inp.dataset.pa){l.a=Math.round(v*100)/100;delete l.f;}});inp.value=fmtIn(v);save();sum();var card=inp.closest(".plb"),t=card&&card.querySelector(".plbt");if(t){var k=card.dataset.bk;t.textContent=eur0(T.lines.filter(function(l){return l.b===k;}).reduce(function(s,l){return s+l.a;},0));}};});
  each("#v-bud [data-ia]",function(inp){inp.onchange=function(){var v=parseEur(inp.value);if(isNaN(v))v=0;T.inc.forEach(function(i){if(i.id===inp.dataset.ia)i.a=Math.round(v*100)/100;});inp.value=fmtIn(v);save();sum();};});
  each("#v-bud [data-in]",function(inp){inp.onchange=function(){T.inc.forEach(function(i){if(i.id===inp.dataset.in)i.n=inp.value.trim()||i.n;});save();};});
  each("#v-bud [data-idel]",function(b){b.onclick=function(){var el=this;twoTap(el,"¿Quitar?",function(){T.inc=T.inc.filter(function(i){return i.id!==b.dataset.idel;});save();renderPlan();});};});
  $("plAddInc").onclick=function(){T.inc.push({id:"i"+uid().slice(0,8),n:"Otro ingreso",a:0,cats:[]});save();renderPlan();setTimeout(function(){var x=document.querySelectorAll("#v-bud [data-in]");if(x.length)x[x.length-1].select();},60);};
  each("#v-bud [data-le]",function(b){b.onclick=function(){plLineSheet(ym,b.dataset.le,plan.edit);};});
  each("#v-bud [data-addl]",function(b){b.onclick=function(){var l={id:"l"+uid().slice(0,8),n:"Nueva línea",b:b.dataset.addl,a:0,cats:[],kw:[],fx:false};T.lines.push(l);
    if(plan.edit==="base"){/* solo en el estándar */}save(true);renderPlan();plLineSheet(ym,l.id,plan.edit,true);};});
  each("#v-bud [data-bed]",function(b){b.onclick=function(){plBlockSheet(ym,b.dataset.bed);};});
  each("#v-bud [data-bcol]",function(b){b.onclick=function(){plBlockSheet(ym,b.dataset.bcol);};});
  $("plAddBlk").onclick=function(){var used=plBlocks().map(function(x){return x.col;}),col=PL_COLORS.filter(function(c){return used.indexOf(c)<0;})[0]||PL_COLORS[0];
    var b={k:"g"+uid().slice(0,6),n:"Nuevo grupo",acc:"",col:col};S.plan.blocks.push(b);save();renderPlan();plBlockSheet(ym,b.k,true);};
  if($("plReset"))$("plReset").onclick=function(){var el=this;twoTap(el,"Toca otra vez: se pierden los importes de este mes",function(){var m=planOf(ym),by={};S.plan.base.lines.forEach(function(l){by[l.id]=l.a;});m.lines.forEach(function(l){if(by[l.id]!=null)l.a=by[l.id];});m.inc=plCopy(S.plan.base.inc);save();renderPlan();toast("Importes del mes estándar ✓");});};
  // arrastrar líneas (también a otro grupo) y grupos
  each("#v-bud .ldrg",function(hd){plDrag(hd,hd.closest(".pll"),{items:function(){return [].slice.call(document.querySelectorAll("#v-bud .plrows .pll.ed"));},zones:function(){return [].slice.call(document.querySelectorAll("#v-bud .plrows"));},
    end:function(){var ord=[];each("#v-bud .plrows",function(z){var k=z.dataset.bk;[].forEach.call(z.querySelectorAll(".pll.ed"),function(r){ord.push({id:r.dataset.id,b:k});});});
      var by={};T.lines.forEach(function(l){by[l.id]=l;});var nl=[];ord.forEach(function(o){var l=by[o.id];if(l){l.b=o.b;nl.push(l);delete by[o.id];}});Object.keys(by).forEach(function(k){nl.push(by[k]);});T.lines=nl;save(true);
      each("#v-bud .plb.ed",function(card){var k=card.dataset.bk,t=card.querySelector(".plbt");if(t)t.textContent=eur0(T.lines.filter(function(l){return l.b===k;}).reduce(function(s,l){return s+l.a;},0));});}});});
  each("#v-bud .bdrg",function(hd){plDrag(hd,hd.closest(".plb"),{items:function(){return [].slice.call(document.querySelectorAll("#plBlocks > .plb"));},
    end:function(){var ks=[].map.call(document.querySelectorAll("#plBlocks > .plb"),function(c){return c.dataset.bk;});S.plan.blocks.sort(function(a,b){return ks.indexOf(a.k)-ks.indexOf(b.k);});save();}});});
}
// arrastrar con el dedo: el elemento sigue al dedo y los demás se apartan con suavidad
function plDrag(handle,item,o){
  handle.addEventListener("pointerdown",function(ev){
    if(ev.button>0)return;ev.preventDefault();var pid=ev.pointerId;
    var main=$("main"),r0=item.getBoundingClientRect(),grab=ev.clientY-r0.top,y=ev.clientY,t=0,tick=null;
    item.classList.add("drag");document.body.classList.add("dragging");
    function flip(fn){var sib=o.items().filter(function(x){return x!==item;}),before=sib.map(function(x){return x.getBoundingClientRect().top;});fn();
      sib.forEach(function(x,i){var d=before[i]-x.getBoundingClientRect().top;if(Math.abs(d)>0.5){x.style.transition="none";x.style.transform="translateY("+d+"px)";requestAnimationFrame(function(){x.style.transition="transform .26s var(--ease)";x.style.transform="";});}});}
    function place(){
      var list=o.items().filter(function(x){return x!==item;}),hit=null,before=true;
      for(var i=0;i<list.length;i++){var r=list[i].getBoundingClientRect();if(y>=r.top&&y<=r.bottom){hit=list[i];before=y<r.top+r.height/2;break;}}
      if(hit){var ref=before?hit:hit.nextSibling;if(ref!==item&&item.nextSibling!==ref||hit.parentNode!==item.parentNode)flip(function(){hit.parentNode.insertBefore(item,ref);});}
      else if(o.zones){o.zones().forEach(function(z){var r=z.getBoundingClientRect();if(y>=r.top&&y<=r.bottom&&!z.querySelector(".pll.ed:not(.drag)")&&item.parentNode!==z)flip(function(){z.insertBefore(item,z.querySelector(".pladd"));});});}
      var nat=item.getBoundingClientRect().top-t;t=(y-grab)-nat;item.style.transform="translateY("+t+"px) scale(1.02)";
    }
    function mv(e){if(e.pointerId!==pid)return;e.preventDefault();y=e.clientY;place();}
    tick=setInterval(function(){var H=window.innerHeight;if(y<110){main.scrollTop-=9;place();}else if(y>H-150){main.scrollTop+=9;place();}},16);
    function up(e){if(e&&e.pointerId!==pid)return;clearInterval(tick);window.removeEventListener("pointermove",mv,true);window.removeEventListener("pointerup",up,true);window.removeEventListener("pointercancel",up,true);
      item.style.transition="transform .28s var(--ease)";item.style.transform="";setTimeout(function(){item.style.transition="";item.classList.remove("drag");document.body.classList.remove("dragging");},290);o.end&&o.end();}
    // se escucha en toda la ventana: al mover la línea por la página el navegador suelta la «captura» del dedo
    window.addEventListener("pointermove",mv,true);window.addEventListener("pointerup",up,true);window.addEventListener("pointercancel",up,true);
  });
}
// editar un grupo: nombre, cuenta y color
function plBlockSheet(ym,k,isNew){
  var b=S.plan.blocks.filter(function(x){return x.k===k;})[0];if(!b)return;
  var used=[S.plan.base].concat(Object.keys(S.plan.months).map(function(m){return S.plan.months[m];})).some(function(m){return m.lines.some(function(l){return l.b===k;});});
  var h='<div class="card mn plform"><div class="set"><div class="nm">Nombre</div><input id="gbN" class="plnin" value="'+esc(b.n)+'"></div><div class="set"><div class="nm">Cuenta</div><input id="gbA" class="plnin" placeholder="p. ej. OpenBank" value="'+esc(b.acc||"")+'"></div></div>'+
    '<h3 class="plh3">Color</h3><div class="plcols">'+PL_COLORS.map(function(c){return '<button class="'+(c===b.col?"on":"")+'" data-cl="'+c+'" style="background:'+c+'"></button>';}).join("")+'</div>'+
    '<button class="btn" id="gbOk">Guardar</button>'+(used?'<div class="sub ctr">Para borrar este grupo, mueve antes sus líneas a otro.</div>':'<button class="btn danger" id="gbDel">Borrar grupo</button>');
  openPanel(isNew?"Nuevo grupo":"Grupo",h);
  var col=b.col;each("#sheet [data-cl]",function(x){x.onclick=function(){col=x.dataset.cl;each("#sheet [data-cl]",function(y){y.classList.toggle("on",y===x);});};});
  if(isNew)setTimeout(function(){$("gbN").select();},350);
  $("gbOk").onclick=function(){b.n=$("gbN").value.trim()||b.n;b.acc=$("gbA").value.trim();b.col=col;commit([],[],true,true);closeSheet();renderPlan();};
  if($("gbDel"))$("gbDel").onclick=function(){S.plan.blocks=S.plan.blocks.filter(function(x){return x.k!==k;});commit([],[],true,true);closeSheet();renderPlan();};
}
// hoja de una línea: nombre, importe, grupo, nota, qué se descuenta y sus movimientos
function plLineSheet(ym,id,mode,isNew){
  var sp=id==="__imp"||id==="__aho"||id==="__out",base=mode==="base",T=base?S.plan.base:planOf(ym);
  var C=planCalc(ym),o=id==="__out"?{l:{id:"__out",n:"Pasados a "+plMonthName(plNext(ym))},tx:C.outTx.filter(plIsExp)}:(C&&C.L[id]),l=sp?(o&&o.l):T.lines.filter(function(x){return x.id===id;})[0];if(!l)return;
  var bl=S.plan.base.lines.filter(function(x){return x.id===id;})[0],h='';
  if(!sp){
    h+='<div class="card mn plform"><div class="set"><div class="nm">Nombre</div><input id="plsName" class="plnin" value="'+esc(l.n)+'"></div>'+
      '<div class="set"><div class="nm">'+(base?'En el mes estándar':'Previsto en '+esc(monthLabel(ym).toLowerCase()))+(!base&&bl?'<small>Mes estándar: '+eur(bl.a)+'</small>':(!base?'<small>Solo en este mes</small>':''))+'</div><label class="plin"><input inputmode="decimal" id="plsA" value="'+fmtIn(l.a)+'">€</label></div>'+
      (base?'':'<div class="set"><div class="nm">Nota del mes</div><input id="plsN" class="plnin" placeholder="p. ej. regalos de Reyes" value="'+esc(l.note||"")+'"></div>')+
      '<div class="set" id="plsIt"><div class="nm">Desglose<small>'+esc((l.items||[]).length?(l.items||[]).map(function(x){return x.n+" "+xNum(x.a);}).join(" · "):"Anota qué hay dentro: regalo, dentista…")+'</small></div><div class="go">›</div></div>'+
      '<div class="set"><div class="nm">Llega cada mes<small>Sin día exacto: sale como pendiente hasta que lo marcas</small></div><input type="checkbox" class="sw" id="plsFx"'+(l.fx?" checked":"")+'></div>'+
      '<div class="set"><div class="nm">Solo se aparta<small>Como el ahorro: no lleva gastos</small></div><input type="checkbox" class="sw" id="plsAp"'+(l.ap?" checked":"")+'></div></div>';
    h+='<h3 class="plh3">Grupo</h3><div class="plgrp">'+plBlocks().map(function(b){return '<button class="'+(b.k===l.b?"on":"")+'" data-gb="'+b.k+'" style="--bc:'+b.col+'"><i></i>'+esc(b.n)+'</button>';}).join("")+'</div>';
    h+='<h3 class="plh3">Qué se descuenta aquí</h3><div class="card mn plform"><div class="plchips">'+(l.cats||[]).map(function(c){return '<button class="chip on" data-rc="'+esc(c)+'">'+catIco(c)+esc(c)+' ✕</button>';}).join("")+
      '<select id="plsC"><option value="">+ Añadir categoría</option>'+Object.keys(catCounts()).sort().filter(function(c){return (l.cats||[]).indexOf(c)<0;}).map(function(c){return '<option>'+esc(c)+'</option>';}).join("")+'</select></div>'+
      '<div class="set"><div class="nm">Y las notas que contengan<small>Separadas por comas, p. ej. peluquero, barbería</small></div></div><input id="plsK" class="plnin full" value="'+esc((l.kw||[]).join(", "))+'"></div>';
  }
  if(o&&!base){h+='<h3 class="plh3">Movimientos de '+esc(monthLabel(ym).toLowerCase())+' ('+o.tx.length+')</h3>';
    h+=o.tx.length?'<div class="card plmvl">'+o.tx.sort(function(a,b){return a.f<b.f?1:-1;}).map(function(r){return '<div class="plmvr">'+txRow(r,false,true)+'<label class="plmvs">'+(plPer(r.f)!==ym?'<i class="mvt">↩ de '+plMonthName(plPer(r.f))+'</i>':'')+'Mover a <select class="plmv" data-mv="'+r.id+'">'+(id==="__out"?'<option value="">En '+plMonthName(plNext(ym))+'</option><option value="@back">Devolver a '+plMonthName(ym)+'</option>':plOptions(C.P,id)+(plPer(r.f)===ym?'<optgroup label="Mes siguiente"><option value="@next">Pasar al plan de '+plMonthName(plNext(ym))+'</option></optgroup>':'<optgroup label="Mes anterior"><option value="@back">Devolver a '+plMonthName(plPer(r.f))+'</option></optgroup>'))+'</select></label></div>';}).join("")+'</div>':'<div class="empty">Aún ningún movimiento este mes.</div>';}
  if(!sp)h+='<button class="btn danger" id="plsDel">'+(base?'Quitar solo del mes estándar':'Quitar de este mes')+'</button>'+(base?'<button class="btn danger" id="plsDelAll">Quitar de este mes y los siguientes</button>':'');
  openPanel(sp?l.n:(isNew?"Nueva línea":l.n),h);
  if(isNew)setTimeout(function(){var n=$("plsName");if(n)n.select();},350);
  function all(fn){[S.plan.base].concat(Object.keys(S.plan.months).map(function(k){return S.plan.months[k];})).forEach(function(m){m.lines.forEach(function(x){if(x.id===id)fn(x);});});}
  function done(re){commit([],[],true,true);renderPlan();if(re)plLineSheet(ym,id,mode);}
  if($("plsName"))$("plsName").onchange=function(){var v=this.value.trim();if(v)all(function(x){x.n=v;});done();};
  if($("plsA"))$("plsA").onchange=function(){var a=parseEur(this.value);if(!isNaN(a)){l.a=Math.round(a*100)/100;delete l.f;}done();};
  if($("plsIt"))$("plsIt").onclick=function(){xItems(base?"base":ym,id);};
  if($("plsDelAll"))$("plsDelAll").onclick=function(){var el=this;twoTap(el,"Toca otra vez para quitarla de todos",function(){var n0=plNow();[S.plan.base].concat(Object.keys(S.plan.months).filter(function(k){return k>=n0;}).map(function(k){return S.plan.months[k];})).forEach(function(m){m.lines=m.lines.filter(function(x){return x.id!==id;});});commit([],[],true,true);closeSheet();renderPlan();});};
  if($("plsN"))$("plsN").onchange=function(){l.note=this.value.trim()||undefined;done();};
  if($("plsFx"))$("plsFx").onchange=function(){var v=this.checked;all(function(x){x.fx=v;});done();};
  if($("plsAp"))$("plsAp").onchange=function(){var v=this.checked;all(function(x){x.ap=v;});done();};
  each("#sheet [data-gb]",function(b){b.onclick=function(){var k=b.dataset.gb;all(function(x){x.b=k;});each("#sheet [data-gb]",function(y){y.classList.toggle("on",y===b);});done();toast("Movida a «"+plBlock(k).n+"»");};});
  each("#sheet [data-rc]",function(b){b.onclick=function(){var c=b.dataset.rc;all(function(x){x.cats=(x.cats||[]).filter(function(y){return y!==c;});});done(true);};});
  if($("plsC"))$("plsC").onchange=function(){var c=this.value;if(!c)return;all(function(x){x.cats=(x.cats||[]).concat([c]);});done(true);};
  if($("plsK"))$("plsK").onchange=function(){var k=this.value.split(",").map(function(s){return s.trim();}).filter(Boolean);all(function(x){x.kw=k;});done();toast("Guardado ✓");};
  each("#sheet [data-mv]",function(s){s.onchange=function(){var t=s.dataset.mv,v=s.value;if(!v)return;
    if(v==="@next"){var r=byId(t),nm=plNext(plPer(r.f));S.plan.mon[t]=nm;plEnsure(nm);toast("Pasado al plan de "+plMonthName(nm));}
    else if(v==="@back"){delete S.plan.mon[t];toast("Devuelto a su mes");}
    else{S.plan.assign[t]=v;toast("Movido a «"+plLineName(C.P,v)+"»");}
    commit([],[],true,true);renderPlan();plLineSheet(ym,id,mode);};});
  if($("plsDel"))$("plsDel").onclick=function(){var el=this;twoTap(el,"Toca otra vez para quitarla",function(){T.lines=T.lines.filter(function(x){return x.id!==id;});commit([],[],true,true);closeSheet();renderPlan();});};
}
function catCounts(){var o={};S.cats.forEach(function(c){if(!c.hidden&&c.type!=="ingreso")o[c.name]=1;});return o;}
function homePlan(){return "";}

// ---------- Cálculos ----------
function balance(w){var s=0,t=today();TX.forEach(function(r){if(r.w===w&&r.f<=t)s+=r.a;});return Math.round(s*100)/100;}
function inWallets(r,w){return !w||r.w===w;}
function periodSum(rows){var i=0,g=0,v=0;rows.forEach(function(r){if(r.t==="ingreso")i+=r.a;else if(r.t==="gasto")g-=r.a;else if(r.t==="inversion")v-=r.a;});return {ing:i,gas:g,inv:v,net:i-g-v};}
function walletNet(rows,w){var s=0;rows.forEach(function(r){if(r.t==="ajuste")return;if(!w&&r.t==="interna")return;s+=r.a;});return s;}
function chips(sel,cur){return '<div class="chips">'+[""].concat(S.wallets.filter(function(w){return !w.hidden;}).map(function(w){return w.name;})).map(function(w){return '<button class="chip'+(w===cur?" on":"")+'" data-w="'+esc(w)+'">'+(w?'<i class="wdot" style="background:'+wCol(w)+'"></i>'+esc(short(w)):"Todas")+'</button>';}).join("")+'</div>';}

// =================== INICIO ===================
var homeAll=false,homeRange=12;
// hasta qué día llega lo último traído de Money Lover
function mlAgo(R){var m=/^(\d+)\/(\d+)\/(\d{4})/.exec(R.when||"");return m?cuaAgo(m[3]+"-"+pad(+m[2])+"-"+pad(+m[1])):esc(R.when||"");}
function renderHome(){
  var tw=S.wallets.filter(function(w){return !w.hidden;}),total=0,liq=0;
  tw.forEach(function(w){w._b=balance(w.name);if(w.inTotal)total+=w._b;if(w.inTotal&&!w.inv)liq+=w._b;});
  tw=tw.slice().sort(function(a,b){return (a.inv?1:0)-(b.inv?1:0)||Math.abs(b._b)-Math.abs(a._b);});   // primero el día a día (de más a menos saldo), al final la inversión
  var h=hdr('Inicio')+'<div class="sub">'+TX.length+' movimientos · guardados en este móvil</div>'+[fullBanner(),reviewBanner(),backupBanner(),catFixBanner(),newsBanner()].filter(Boolean).slice(0,2).join("");   // como mucho dos avisos a la vez
  h+='<div class="card hero"><button class="eyeb" id="eyeB" aria-label="Ocultar importes">'+ICO(S.ui.priv?"eye-slash":"eye")+'</button><h2>Total</h2><div class="big">'+eur(total)+'</div><div class="sub" style="margin:4px 0 0">Líquido '+eur(liq)+' · Invertido '+eur(total-liq)+'</div></div>'+homeBudgets();
  var LI=BOOT.meta.lastImport;if(LI)h+='<button class="mlb" id="mlB">'+tile("download-simple",ACC)+'<span>Traer de Money Lover<small>Último CSV: '+mlAgo(LI)+'</small></span>'+ICO("caret-right")+'</button>';
  h+='<div class="wtitle">Carteras</div>'+tw.map(function(w){var sub=w.inv?"Inversión":w.inTotal?"":"Fuera del total";return '<div class="wl wcard" style="--c:'+walLook(w).col+'" data-w="'+esc(w.name)+'"><div class="ic">'+walIco(w)+'</div><div class="nm">'+esc(short(w.name))+(sub?'<small>'+sub+'</small>':'')+'</div><div class="v '+(w._b<0?"neg":"")+'">'+eur(w._b)+'</div></div>';}).join("");
  var inc={};S.wallets.forEach(function(w){if(w.inTotal&&!w.hidden)inc[w.name]=1;});
  var byM={};ALL().forEach(function(r){var m=ymOf(r.f);(byM[m]=byM[m]||[]).push(r);});
  var run=0,wr={};tw.forEach(function(w){wr[w.name]=0;});
  var series=Object.keys(byM).sort().map(function(m){var rs=byM[m];rs.forEach(function(r){if(inc[r.w])run+=r.a;if(wr[r.w]!=null)wr[r.w]+=r.a;});var ps=periodSum(rs),snap={};tw.forEach(function(w){snap[w.name]=wr[w.name];});return {m:m,end:run,ing:ps.ing,gas:ps.gas,inv:ps.inv,w:snap};});
  var pts=homeRange?series.slice(-homeRange):series;
  h+='<div class="card chartcard"><h2>Acumulado total mes a mes</h2><div class="sub" style="margin:-4px 0 10px">Saldo de todas tus cuentas a final de cada mes, en euros. Toca o desliza sobre la gráfica.</div><div class="seg sm">'+[[12,"1 año"],[24,"2 años"],[0,"Todo"]].map(function(o){return '<button data-hr="'+o[0]+'" class="'+(homeRange===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>';
  h+=pts.length?lineChart2({big:true,vals:pts.map(function(p){return p.end;}),labels:pts.map(function(p,i){return mLab(p.m,pts.length)||(i===0&&pts.length>13?"’"+p.m.slice(2,4):"");}),
    info:function(i){var p=pts[i],net=p.ing-p.gas-p.inv,prev=i?pts[i-1].end:(series.indexOf(p)>0?series[series.indexOf(p)-1].end:null);
      return '<div class="r"><span class="im">'+monthLabel(p.m)+'</span><b class="ib">'+eur0(p.end)+'</b></div>'+
        '<div class="r2"><div><small>Neto del mes</small><b class="'+(net<0?"neg":"pos")+'">'+(net>0?"+":"")+eur0(net)+'</b></div><div><small>vs. mes anterior</small><b class="'+(prev!=null&&p.end-prev<0?"neg":"pos")+'">'+(prev!=null?(p.end-prev>0?"+":"")+eur0(p.end-prev):"—")+'</b></div></div>'+
        '<div class="iw">'+tw.map(function(w){return '<div><i style="background:'+walLook(w).col+'"></i><span>'+esc(short(w.name))+'</span><b>'+eur0(p.w[w.name]||0)+'</b></div>';}).join("")+'</div>'+
        '<div class="r mut" style="font-size:12px;margin-top:6px"><span>Ingresos '+eur0(p.ing)+' · Gastos '+eur0(p.gas)+(p.inv?' · Invertido '+eur0(p.inv):'')+'</span></div><a data-go="m">Ver movimientos de '+monthLabel(p.m).toLowerCase()+' ›</a>';},
    go:function(i){tx.mode="mes";tx.ref=pts[i].m+"-01";tx.w="";tx.day=null;tx.cat=null;go("tx");}}):'<div class="empty">Sin datos.</div>';
  h+='</div>';
  $("v-home").innerHTML=h;
  if($("homeBud"))$("homeBud").onclick=function(){go("bud");};
  each("#v-home [data-hr]",function(b){b.onclick=function(){homeRange=+b.dataset.hr;renderHome();var c=document.querySelector("#v-home .chw");if(c)c.classList.add("fadein");};});
  bindCharts($("v-home"));bindSearch("#v-home");
  if($("cfb"))$("cfb").onclick=openCatFix;
  if($("mlB"))$("mlB").onclick=function(){send({op:"import"});};
  each("#v-home .wl",function(el){el.onclick=function(){tx.w=an.w=el.dataset.w;tx.mode="mes";tx.ref=today();tx.day=null;tx.cat=null;go("tx");};});
}
// =================== GRÁFICAS TÁCTILES ===================
// Toca o desliza el dedo sobre cualquier gráfica: se marca el punto y debajo aparece el detalle de ese mes.
var CH={},chN=0,_bk=null,_bkAll=null,_bkW=null;
function bucket(w){var a=ALL();if(_bk&&_bkAll===a&&_bkW===w)return _bk;var b={};a.forEach(function(r){if(!inWallets(r,w))return;var m=ymOf(r.f);(b[m]=b[m]||[]).push(r);});_bk=b;_bkAll=a;_bkW=w;return b;}
function monthsEnding(ym,n){var o=[];for(var k=n-1;k>=0;k--)o.push(addMonths(ym,-k));return o;}
function mLab(ym,n){var m=+ym.slice(5);if(n<=13)return MESES[m-1].slice(0,1);return m===1?"’"+ym.slice(2,4):"";}
function chart(sp){var id="c"+(chN++);CH[id]=sp;
  return '<div class="chw" data-ch="'+id+'"><svg viewBox="0 0 '+sp.W+' '+sp.H+'" width="100%">'+sp.body+'<line class="guide" x1="0" x2="0" y1="'+sp.top+'" y2="'+sp.bottom+'"></line>'+(sp.y?'<circle class="dot" r="5" cx="-20" cy="-20"></circle>':'')+'</svg><div class="chi"></div></div>';}
function bindCharts(root){
  Array.prototype.forEach.call(root.querySelectorAll(".chw"),function(el){
    var sp=CH[el.dataset.ch];if(!sp||el._b)return;el._b=1;
    var svg=el.querySelector("svg"),info=el.querySelector(".chi"),down=false;
    function sel(i){
      if(i<0||i>=sp.n)return;sp.cur=i;var x=sp.x(i),g=svg.querySelector(".guide");
      g.setAttribute("x1",x);g.setAttribute("x2",x);g.style.opacity=1;
      if(sp.y){var d=svg.querySelector(".dot");d.setAttribute("cx",x);d.setAttribute("cy",sp.y(i));}
      el.classList.add("act");
      Array.prototype.forEach.call(svg.querySelectorAll("[data-i]"),function(b){b.classList.toggle("hl",+b.dataset.i===i);});
      info.innerHTML=sp.info(i);
      Array.prototype.forEach.call(info.querySelectorAll("[data-go]"),function(a){a.onclick=function(){sp.go(i,a.dataset.go);};});
    }
    function pick(cx){var r=svg.getBoundingClientRect();if(!r.width)return;var vx=(cx-r.left)/r.width*sp.W,b=0,bd=1e9;for(var i=0;i<sp.n;i++){var d=Math.abs(sp.x(i)-vx);if(d<bd){bd=d;b=i;}}if(b!==sp.cur)sel(b);}
    svg.addEventListener("pointerdown",function(e){down=true;pick(e.clientX);});
    svg.addEventListener("pointermove",function(e){if(down||e.pointerType==="mouse")pick(e.clientX);});
    ["pointerup","pointercancel","pointerleave"].forEach(function(t){svg.addEventListener(t,function(){down=false;});});
    svg.addEventListener("touchstart",function(e){if(e.touches[0])pick(e.touches[0].clientX);},{passive:true});
    svg.addEventListener("touchmove",function(e){if(e.touches[0])pick(e.touches[0].clientX);},{passive:true});
    sel(sp.sel!=null&&sp.sel>=0?sp.sel:sp.n-1);
  });
}
// Barras (una o dos series, admite negativos). o:{labels,sets:[{v,cls}],avg,sel,info,go}
function barChart(o){
  var W=340,H=150,T=14,B=124,n=o.labels.length,k=o.sets.length,all=[0];
  o.sets.forEach(function(s){all=all.concat(s.v);});if(o.avg!=null)all.push(o.avg);
  var mx=Math.max.apply(null,all),mn=Math.min.apply(null,all);if(mx===mn)mx=mn+1;
  var y=function(v){return T+(B-T)*(mx-v)/(mx-mn);},bw=W/n,gw=Math.max(4,Math.min(bw-(k>1?5:7),k>1?26:22)),body='';
  body+='<text x="0" y="9" class="ax">'+fmtShort(mx)+' €</text>';
  for(var i=0;i<n;i++){var cx=i*bw+bw/2;
    o.sets.forEach(function(s,j){var v=s.v[i],w=gw/k,x0=cx-gw/2+j*w,y1=y(Math.max(v,0)),y2=y(Math.min(v,0)),cls=typeof s.cls==="function"?s.cls(v):s.cls;
      body+='<rect data-i="'+i+'" class="'+cls+'" x="'+(x0+(k>1?0.5:0)).toFixed(1)+'" y="'+y1.toFixed(1)+'" width="'+(w-(k>1?1:0)).toFixed(1)+'" height="'+Math.max(Math.abs(v)>0.004?1.5:0,y2-y1).toFixed(1)+'" rx="2.5"></rect>';});
    body+='<text x="'+cx.toFixed(1)+'" y="'+(B+13)+'" text-anchor="middle">'+o.labels[i]+'</text>';}
  if(mn<0)body+='<line class="zero" x1="0" x2="'+W+'" y1="'+y(0)+'" y2="'+y(0)+'"></line>';
  if(o.avg!=null)body+='<line class="avg" x1="0" x2="'+W+'" y1="'+y(o.avg).toFixed(1)+'" y2="'+y(o.avg).toFixed(1)+'"></line>';
  return chart({W:W,H:H,n:n,x:function(i){return i*bw+bw/2;},body:body,top:T-6,bottom:B,info:o.info,go:o.go,sel:o.sel});
}
// Línea. o:{vals,labels,sel,info,go}
function niceStep(r){var p=Math.pow(10,Math.floor(Math.log10(r||1))),f=r/p;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;}
function lineChart2(o){
  var W=340,H=o.big?220:150,T=12,B=H-26,n=o.vals.length,mx=Math.max.apply(null,o.vals),mn=Math.min.apply(null,o.vals);
  if(mx===mn){mx+=1;mn-=1;}var pd=(mx-mn)*0.08;mx+=pd;mn-=pd;
  var x=function(i){return 8+i*(W-16)/Math.max(1,n-1);},y=function(v){return T+(B-T)*(mx-v)/(mx-mn);};
  var d=o.vals.map(function(v,i){return (i?"L":"M")+x(i).toFixed(1)+","+y(v).toFixed(1);}).join("");
  var body='<defs><linearGradient id="lgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".28"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>';
  if(o.big){var st=niceStep((mx-mn)/3);for(var v=Math.ceil(mn/st)*st;v<=mx;v+=st){var yy=y(v).toFixed(1);body+='<line class="grid" x1="0" x2="'+W+'" y1="'+yy+'" y2="'+yy+'"></line><text class="ylab" x="2" y="'+(y(v)-3).toFixed(1)+'">'+fmtShort(v)+' €</text>';}}
  body+='<path d="'+d+'L'+x(n-1).toFixed(1)+','+B+'L'+x(0).toFixed(1)+','+B+'Z" fill="url(#lgf)"></path><path class="ln" d="'+d+'" fill="none" stroke="var(--acc)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"></path>';
  o.labels.forEach(function(l,i){if(l)body+='<text x="'+x(i).toFixed(1)+'" y="'+(B+13)+'" text-anchor="middle">'+l+'</text>';});
  return chart({W:W,H:H,n:n,x:x,y:function(i){return y(o.vals[i]);},body:body,top:T-4,bottom:B,info:o.info,go:o.go,sel:o.sel});
}
var PAL=["#2E8B67","#3E86D6","#E0A33A","#D0583F","#8662C7","#2BA3A3","#D46A9F","#8A9A5B"],GRAY="#9AA0A6";
function donut(items,total,selName){
  var R=74,C=2*Math.PI*R,gap=items.length>1?3.2:0,acc=0,o='<svg viewBox="0 0 180 180" class="dn"><circle cx="90" cy="90" r="'+R+'" class="dntrack"/>';
  items.forEach(function(it,idx){
    var len=it.v/total*C,seg=Math.max(0.6,len-gap),isSel=!!selName&&it.name===selName;
    var cls="sg"+(selName&&!isSel?" off":"")+(isSel?" on":"");
    o+='<circle cx="90" cy="90" r="'+R+'" data-c="'+esc(it.name)+'" class="'+cls+'" stroke-dasharray="'+seg.toFixed(2)+' '+C.toFixed(2)+'" stroke-dashoffset="'+(-acc).toFixed(2)+'" style="stroke:'+it.color+';--C:'+C.toFixed(2)+';animation-delay:'+(idx*45)+'ms"/>';
    acc+=len;});
  return o+'</svg>';
}


// =================== TRANSACCIONES ===================
var tx={w:"",mode:"mes",ref:today(),day:null,view:null,cat:null,kind:"gasto",allCats:false};
function periodRows(){
  var r=tx.ref,lbl,rows;
  if(tx.mode==="dia"){var d=new Date(r+"T12:00:00");lbl=d.getDate()+" de "+MESES[d.getMonth()].toLowerCase()+" "+d.getFullYear();rows=ALL().filter(function(x){return x.f===r&&inWallets(x,tx.w);});}
  else if(tx.mode==="mes"){lbl=monthLabel(r.slice(0,7));rows=(bucket(tx.w)[r.slice(0,7)]||[]);}
  else{lbl=r.slice(0,4);rows=ALL().filter(function(x){return x.f.slice(0,4)===r.slice(0,4)&&inWallets(x,tx.w);});}
  return {lbl:lbl,rows:rows};
}
// ---------- lo que se sabe que va a llegar: recurrentes, cargos fijos del plan y nómina ----------
function fcast(to){
  var t=today(),out=[],n=0;
  S.recurring.forEach(function(r){if(!r.active)return;var d=nextDate(r,r.last||dayBefore(r.start||t)),g=0;
    while(d&&d<=to&&g<80){if(d>t)makeTx({type:r.type,a:r.a,w:r.w,w2:r.w2,c:r.c,n:r.n,f:d,p:[],rec:r.id}).forEach(function(x){x.id="fc"+(n++);x.src="prev";out.push(x);});g++;d=nextDate(r,d);}});
  return out.filter(function(r){return r.f<=to;}).sort(function(a,b){return a.f<b.f?-1:a.f>b.f?1:b.a-a.a;});
}
// recurrentes que faltan por llegar en un mes natural
function fcOf(ym,w,cat){return fcast(ym+"-"+pad(lastDay(+ym.slice(0,4),+ym.slice(5,7)))).filter(function(r){return ymOf(r.f)===ym&&inWallets(r,w)&&(!cat||r.c===cat);});}
// un cargo pendiente, listo para apuntarse: categoría, nota, cuenta e importe de la última vez
function pendItem(l,x,ym){var h=plLast(plP(ym),l)||{c:(l.cats||[])[0]||"Otros gastos",n:l.n,w:(S.wallets.filter(function(w){return !w.hidden&&!w.inv;})[0]||{}).name,a:0},v=x.a;if(-h.a>=v*0.6&&-h.a<=v*1.4)v=-h.a;
  return {id:"fx"+x.key,key:x.key,cal:x.cal,f:today(),a:-Math.round(v*100)/100,c:h.c,n:h.n,w:h.w,t:"gasto",p:[],src:"prev",pl:l.id,nm:l.n};}
// lo que llega cada mes sin día: pendientes de un mes natural (en el mes actual, también lo que quedó del anterior) y la nómina
function pendOf(cal,w,cat){
  var cur=ymOf(today()),out=[];if(!S.plan||cal<cur)return out;var M=cal>plNow()?cal:plNow(),P=plP(M);
  P.lines.forEach(function(l){plPend(l,M).forEach(function(x){if(x.cal===cal||(x.cal<cal&&(cal===cur||S.plan.skip[x.key]===cal))){var r=pendItem(l,x,M);if(x.cal!==cal)r.nm+=" · "+plMonthName(x.cal).slice(0,3);out.push(r);}});});
  var sal=ALL().filter(function(r){return r.a>0&&/salario/i.test(r.c);})[0];
  plP(addMonths(cal,1)).inc.forEach(function(i){var k="inc:"+i.id+"|"+cal;if(!(i.a>0)||!(i.cats||[]).length||S.plan.skip[k])return;
    if(TX.some(function(r){return r.a>=i.a*0.5&&ymOf(r.f)===cal&&i.cats.indexOf(r.c)>=0;}))return;
    out.push({id:"fx"+k,key:k,cal:cal,f:today(),a:i.a,c:sal?sal.c:i.cats[0],n:sal?sal.n:i.n,w:sal?sal.w:(S.wallets[0]||{}).name,t:"ingreso",p:[],src:"prev",pl:"inc",nm:i.n});});
  return out.filter(function(r){return inWallets(r,w)&&(!cat||r.c===cat);});
}
function pendHTML(L,cal){
  if(!L.length)return "";
  return '<div class="fxz" id="fxZ"><div class="fxh">Llegan cada mes, sin día fijo</div><div class="fxg">'+L.map(function(r){_fcs[r.id]=r;
    return '<div class="fxc" data-fx="'+r.id+'"><div class="ic">'+catIco(r.c)+'</div><div class="t"><b>'+esc(r.nm)+'</b><small class="'+(r.a>0?"pos":"")+'">'+(r.a>0?"+":"")+eur(Math.abs(r.a))+'</small></div>'+payBtn(r)+'</div>';}).join("")+'</div></div>';
}
var _fcs={};
function payBtn(r){_fcs[r.id]=r;return '<button class="fck" data-pay="'+r.id+'" aria-label="'+(r.a>0?'Ya lo he cobrado':'Ya me lo han cobrado')+'"><svg viewBox="0 0 24 24"><path d="M6.5 12.6l3.7 3.7 7.3-8.1"/></svg></button>';}
function fcRow(r,sw){_fcs[r.id]=r;return '<div class="tx fc'+(sw?"":" wb")+'"'+(sw?"":' style="--wc:'+wCol(r.w)+'"')+' data-fc="'+r.id+'"><div class="ic">'+catIco(r.c)+FXB+'</div><div class="t"><div>'+esc(r.c)+'</div><small>'+[r.n?esc(r.n):"",sw?"":esc(short(r.w))].filter(Boolean).join(" · ")+'</small></div><div class="a '+(r.a<0?"neg":"pos")+'">'+eur(r.a)+'</div></div>';}
// un pendiente pasa a movimiento real, con fecha de hoy
function flip(fn){
  var q="#v-tx .fxc,#v-tx .pcont>.card,#v-tx .txwrap",o={};each(q,function(e,i){o[e.dataset.fx||e.className]=e.getBoundingClientRect();});fn();
  each(q,function(e){var a=o[e.dataset.fx||e.className],b=e.getBoundingClientRect();if(!a){if(e.dataset.fx)e.animate([{opacity:0,transform:"scale(.92)"},{opacity:1,transform:"none"}],{duration:280,easing:"cubic-bezier(.22,.8,.26,1)"});return;}
    var x=a.left-b.left,y=a.top-b.top;if(Math.abs(x)>1||Math.abs(y)>1)e.animate([{transform:"translate("+x+"px,"+y+"px)"},{transform:"none"}],{duration:340,easing:"cubic-bezier(.22,.8,.26,1)"});});
}
function payFc(r,edit){
  var g=r.t!=="ingreso",sn=JSON.stringify(S.plan),t=makeTx({type:g?"gasto":"ingreso",a:Math.abs(r.a),w:r.w,c:r.c,n:r.n,f:today(),p:[]})[0];
  if(g){S.plan.occ[t.id]=r.key;S.plan.assign[t.id]=r.pl;if(r.cal>plNow()){plEnsure(r.cal);S.plan.mon[t.id]=r.cal;}}
  window._nw=t.id;window._nwT=Date.now();
  commit([t],[],true,true);flip(rerender);if(navigator.vibrate)try{navigator.vibrate(12);}catch(e){}
  if(edit){openAdd(byId(t.id));return;}plUndo((r.nm||r.n||r.c)+" · apuntado hoy",sn,[t.id]);
}
// aviso con «Deshacer»
function toastU(txt,fn){
  var e=$("snk");if(!e){e=document.createElement("div");e.id="snk";document.body.appendChild(e);}
  e.innerHTML='<span>'+esc(txt)+'</span><button>Deshacer</button>';e.classList.remove("on");void e.offsetWidth;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove("on");},5000);
  e.querySelector("button").onclick=function(){clearTimeout(e._t);e.classList.remove("on");fn();};
}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-pay]");if(!b||b._d)return;e.stopPropagation();e.preventDefault();var r=_fcs[b.dataset.pay];if(!r)return;b._d=1;b.classList.add("ok");
  var row=b.closest(".fxc,.plw");setTimeout(function(){if(row&&row.classList.contains("fxc"))row.classList.add("out");},260);setTimeout(function(){payFc(r);},row&&row.classList.contains("fxc")?520:420);},true);
function openFc(r){
  var i=-1;S.recurring.forEach(function(q,k){if(q.id===r.rec)i=k;});
  openPanel("Recurrente",'<div class="txa">'+fcRow(r,false)+'</div><div class="cuwh">Se apunta solo el '+fmtDayShort(r.f)+'.</div><div class="card mn"><div class="set" id="fcE">'+tile("pencil-simple",ACC)+'<div class="nm">Editar el recurrente</div><div class="go">›</div></div></div>');
  $("fcE").onclick=function(){closeSheet();setTimeout(function(){if(i>=0)editRec(i);},320);};
}
function openPend(r){
  var inc=r.t==="ingreso",m=plMonthName(r.cal);
  openPanel(esc(r.nm),'<div class="pqh"><b>'+eur(Math.abs(r.a))+'</b><span>pendiente en '+m+'</span></div><div class="card mn">'+
    '<div class="set" id="fcP">'+tile("check-circle",ACC)+'<div class="nm">'+(inc?'Ya lo he cobrado':'Ya me lo han cobrado')+'<small>Se apunta con fecha de hoy</small></div></div>'+
    '<div class="set" id="fcO">'+tile("calendar-blank","#5AC8FA")+'<div class="nm">Apuntarlo con otro importe o fecha</div></div>'+
    '<div class="set" id="fcX">'+tile("x-circle","#F87171")+'<div class="nm">'+(inc?'Quitarlo de aquí':'En '+m+' no va a llegar')+'<small>'+(inc?'El plan no cambia':'Lo quita de aquí y del plan')+'</small></div></div></div>');
  $("fcP").onclick=function(){closeSheet();payFc(r);};$("fcO").onclick=function(){payFc(r,true);};
  $("fcX").onclick=function(){var sn=JSON.stringify(S.plan);S.plan.skip[r.key]="no";commit([],[],true,true);closeSheet();flip(rerender);plUndo(r.nm+" quitado de "+m,sn);};
}
document.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest("[data-fx]");if(!el||e.target.closest("[data-pay]")||(window._lpDone&&Date.now()-window._lpDone<700))return;var r=_fcs[el.dataset.fx];if(r)openPend(r);});
document.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest("[data-fc]");if(window._lpDone&&Date.now()-window._lpDone<700)return;if(el&&!el.closest("#sheet")&&_fcs[el.dataset.fc])openFc(_fcs[el.dataset.fc]);});
// recurrentes: los que están en Ajustes › Recurrentes (los pendientes, una vez pagados, son movimientos normales)
var _fxc={};
function isFix(r){
  if(r.rec)return true;if(r.a>=0||(r.t!=="gasto"&&r.t!=="inversion"))return false;
  if(_fxc.v!==DATAV||_fxc.p!==S.plan||_fxc.n!==TX.length)_fxc={v:DATAV,p:S.plan,n:TX.length,m:{},r:S.recurring.map(function(q){return {c:recCat(q),n:normN(q.n),a:Math.abs(Number(q.a))||0};})};
  var k=_fxc.m[r.id];if(k!==undefined)return k;var n=normN(r.n);
  k=_fxc.r.some(function(q){return q.c===r.c&&q.n===n&&Math.abs(-r.a-q.a)<=q.a*0.35;});
  return _fxc.m[r.id]=k;
}
function txMonths(){return tx.mode==="año"?monthsEnding(tx.ref.slice(0,4)+"-12",12):monthsEnding(tx.ref.slice(0,7),12);}
function renderTx(){
  tx.view="lista";
  var P=periodRows(),rows=P.rows;
  var h=hdr('Transacciones',1);
  h+='<div class="seg">'+["dia","mes","año"].map(function(m){return '<button data-m="'+m+'" class="'+(tx.mode===m?"on":"")+'">'+({dia:"Día",mes:"Mes","año":"Año"})[m]+'</button>';}).join("")+'</div>';
  h+='<div class="navr"><button id="tp">‹</button><div class="lbl">'+P.lbl+'</div><button id="tn">›</button></div>';
  h+='<div class="pcont">'+txListView(rows);
  $("v-tx").innerHTML=h+'</div>';
  each("#v-tx .chip",function(b){b.onclick=function(){tx.w=b.dataset.w;renderTx();};});
  each("#v-tx .seg button[data-m]",function(b){b.onclick=function(){tx.mode=b.dataset.m;tx.day=null;renderTx();};});
  each("#v-tx [data-tv]",function(b){b.onclick=function(){tx.view=b.dataset.tv;renderTx();};});
  each("#v-tx [data-k]",function(b){b.onclick=function(){tx.kind=b.dataset.k;tx.cat=null;tx.grp=null;tx.allCats=false;renderTx();};});
  $("tp").onclick=function(){turnTx(-1);};$("tn").onclick=function(){turnTx(1);};
  if($("clr"))$("clr").onclick=function(){tx.day=null;renderTx();};
  if($("toInf"))$("toInf").onclick=function(){an.w=tx.w;an.mode=tx.mode==="año"?"año":"mes";an.ym=tx.ref.slice(0,7);an.y=tx.ref.slice(0,4);an.grp=null;an.cat=tx.cat||null;if(tx.cat)an.grp=catGroup(tx.cat);an.kind="gasto";go("an");scrollTop0();};
  each("#v-tx .clrCat",function(el){el.onclick=function(){tx.cat=null;renderTx();};});
  if($("calT"))$("calT").onclick=function(){S.ui.cal=S.ui.cal==="open"?"closed":"open";var o=S.ui.cal==="open",b=document.querySelector("#calT .calb");document.querySelector("#v-tx .calw").classList.toggle("open",o);$("calT").classList.toggle("open",o);b.firstChild.nodeValue=(o?"Recoger":"Desplegar")+" ";commit([],[],true,true);_rv.tx=viewSig("tx");};
  each("#v-tx .cal .d[data-d]",function(el){el.onclick=function(){tx.day=tx.day===el.dataset.d?null:el.dataset.d;if(tx.day)tx.ref=tx.day;renderTx();};});
  each("#v-tx .yr .d",function(el){el.onclick=function(){tx.mode="mes";tx.ref=el.dataset.m+"-01";renderTx();};});
  each("#v-tx [data-c]",function(el){el.onclick=function(){var c=el.dataset.c;if(c==="__otras"){tx.allCats=!tx.allCats;renderTx();return;}if(c==="__up"){tx.grp=null;tx.cat=null;tx.allCats=false;renderTx();return;}if(c.indexOf("g:")===0){tx.grp=c.slice(2);tx.cat=null;tx.allCats=false;renderTx();return;}tx.cat=tx.cat===c?null:c;renderTx();};});
  bindCharts($("v-tx"));bindSearch("#v-tx");
  bindTxRows("#v-tx");
}
function txListView(rows){
  var cr=tx.cat?rows.filter(function(x){return x.c===tx.cat;}):rows,cal=S.ui.cal,h='';
  if(tx.cat)h+='<div class="filt">'+catIco(tx.cat)+' Solo <b>'+esc(tx.cat)+'</b><button class="clrCat">✕ Quitar</button></div>';
  var tym=tx.ref.slice(0,7),cur=ymOf(today()),fr=tx.mode!=="año"&&tym>=cur?fcOf(tym,tx.w,tx.cat):[];
  if(tx.mode==="dia")fr=fr.filter(function(r){return r.f===tx.ref;});
  var pd=tx.mode==="mes"&&!tx.day?pendOf(tym,tx.w,tx.cat):[],fut=tx.mode==="mes"&&tym>cur;
  h+=pendHTML(pd,tym);
  h+='<div class="card">';
  if((tx.mode==="mes"||tx.mode==="año")&&cal!=="hidden"){
    h+='<div class="calh'+(cal==="open"?" open":"")+'" id="calT"><span>'+(tx.mode==="mes"?"Calendario":"Meses del año")+'</span><button class="calb" aria-label="'+(cal==="open"?"Recoger":"Desplegar")+'">'+(cal==="open"?"Recoger":"Desplegar")+' <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div>';
    h+='<div class="calw'+(cal==="open"?" open":"")+'"><div class="cali">'+(tx.mode==="mes"?monthCal(tx.ref.slice(0,7),cr.concat(fr)):yearCal(tx.ref.slice(0,4),cr))+'</div></div>';
  }
  var ps=periodSum(fut?cr.concat(fr,pd):cr);
  var bal=ps.ing-ps.gas;
  h+='<div class="tot'+(fut?" fcs":"")+'"><div>Ingresos<b class="pos">'+eur0(ps.ing)+'</b></div><div>Gastos<b class="neg">'+eur0(ps.gas)+'</b></div><div>Balance<b class="'+(bal<0?"neg":"pos")+'">'+(bal>0?"+":"")+eur0(bal)+'</b></div></div>'+(tx.mode!=="dia"&&cr.length?'<button class="toinf" id="toInf">'+ICO("chart-pie-slice")+'<span>Ver el informe de '+esc((tx.mode==="año"?tx.ref.slice(0,4):monthLabel(tx.ref.slice(0,7))).toLowerCase())+'</span>'+ICO("caret-right")+'</button>':'')+'</div>';
  // lo que aún no ha llegado va en su sitio, por fecha; se distingue por el borde discontinuo
  var all=fr.length?fr.slice().reverse().concat(cr).sort(function(a,b){return a.f<b.f?1:a.f>b.f?-1:0;}):cr,list=(tx.mode==="mes"&&tx.day)?all.filter(function(x){return x.f===tx.day;}):all;
  h+='<div class="txwrap">'+(tx.day&&tx.mode==="mes"?'<div class="day"><span>Filtrado: '+Number(tx.day.slice(8))+' de '+MESES[+tx.day.slice(5,7)-1].toLowerCase()+'</span><a id="clr" style="color:var(--acc)">Ver todo el mes</a></div>':'')+txList(list,tx.mode==="año"?3000:5000,!!tx.w)+'</div>';
  return h;
}
function catVal(r,kind){return r.t!==kind?0:kind==="gasto"?-r.a:r.a;}
function txReport(rows){
  var kind=tx.kind,lvl=tx.grp?"cat":"grp",cats={},cnt={},tot=0;
  rows.forEach(function(r){var v=catVal(r,kind);if(!v)return;var g=catGroup(r.c);if(tx.grp&&g!==tx.grp)return;var k=lvl==="grp"?"g:"+g:r.c;cats[k]=(cats[k]||0)+v;cnt[k]=(cnt[k]||0)+1;tot+=v;});
  function lab(k){return k.indexOf("g:")===0?groupLook(k.slice(2)).n:k;}
  function ic(k){return k.indexOf("g:")===0?groupTile(k.slice(2)):catIco(k);}
  var list=Object.keys(cats).filter(function(c){return cats[c]>0.004;}).map(function(c){return {name:c,v:cats[c]};}).sort(function(a,b){return b.v-a.v;});
  list.forEach(function(c,i){c.color=lvl==="grp"?groupLook(c.name.slice(2)).col:(i<7?PAL[i]:GRAY);});
  var h='<div class="card"><h2>'+(tx.grp?'<button class="upb" data-c="__up">'+ICO("caret-left")+'Todos los grupos</button>':'Por grupos')+'</h2>'+(tx.grp?'<div class="grph">'+groupTile(tx.grp)+'<b>'+esc(groupLook(tx.grp).n)+'</b></div>':'')+'<div class="seg sm"><button data-k="gasto" class="'+(kind==="gasto"?"on":"")+'">Gastos</button><button data-k="ingreso" class="'+(kind==="ingreso"?"on":"")+'">Ingresos</button></div>';
  if(!list.length||tot<=0)h+='<div class="empty">Sin '+(kind==="gasto"?"gastos":"ingresos")+' en este periodo.</div>';
  else{
    var top=list.slice(0,lvl==="grp"?12:7),rest=list.slice(top.length),items=top.slice();
    if(rest.length)items.push({name:"__otras",v:rest.reduce(function(s,c){return s+c.v;},0),color:GRAY});
    var selIn=tx.cat&&cats[tx.cat]?tx.cat:null,selItem=selIn&&top.some(function(c){return c.name===selIn;})?selIn:(selIn?"__otras":null);
    var ctr=selIn?'<div class="ci">'+ic(selIn)+'</div><div class="cn">'+esc(lab(selIn))+'</div><b>'+eur0(cats[selIn])+'</b><div class="cp">'+Math.round(cats[selIn]/tot*100)+' % · '+cnt[selIn]+' mov.</div>':'<div class="cn">'+(tx.grp?esc(groupLook(tx.grp).n):"Total "+(kind==="gasto"?"gastado":"ingresado"))+'</div><b>'+eur0(tot)+'</b><div class="cp">'+list.length+(lvl==="grp"?" grupos":" categorías")+'</div>';
    h+='<div class="dnw">'+donut(items,tot,selItem)+'<div class="dc">'+ctr+'</div></div>';
    var shown=list;
    var mxv=shown.length?shown[0].v:1;
    h+=shown.map(function(c){return '<div class="lg2'+(c.name===tx.cat?" on":"")+'" data-c="'+esc(c.name)+'">'+ic(c.name)+'<div class="lgm"><div class="lgt"><span>'+esc(lab(c.name))+'</span><b>'+eur0(c.v)+'</b></div><div class="lgb"><i style="width:'+(c.v/mxv*100).toFixed(1)+'%;background:'+c.color+'"></i></div></div><small>'+(c.v/tot*100).toFixed(c.v/tot<0.1?1:0).replace(".",",")+' %</small>'+(lvl==="grp"?ICO("caret-right"):'')+'</div>';}).join("");
    if(false)h+='<div class="lg" data-c="__otras"><i style="background:'+GRAY+'"></i><span>'+(tx.allCats?"Ver menos":"Otras "+rest.length)+'</span><b>'+(tx.allCats?"":eur0(items[items.length-1].v))+'</b><small>'+(tx.allCats?"▴":"▾")+'</small></div>';
    h+='<div class="sub" style="margin:8px 0 0">'+(lvl==="grp"?"Toca un grupo para ver sus categorías.":"Toca una categoría para ver su evolución mes a mes.")+'</div>';
  }
  h+='</div>';
  var ms=txMonths(),B=bucket(tx.w);
  if(tx.cat){
    var ck=catObj(tx.cat).type==="ingreso"?"ingreso":kind;
    var cv=ms.map(function(m){return (B[m]||[]).reduce(function(s,r){return s+(r.c===tx.cat?catVal(r,ck):0);},0);});
    var cn=ms.map(function(m){return (B[m]||[]).filter(function(r){return r.c===tx.cat&&r.t===ck;}).length;});
    var avg=cv.reduce(function(a,b){return a+b;},0)/ms.length,si=ms.indexOf(tx.ref.slice(0,7));
    h+='<div class="card"><h2>'+catIco(tx.cat)+' '+esc(tx.cat)+' · mes a mes</h2>'+barChart({labels:ms.map(function(m){return mLab(m,12);}),sets:[{v:cv,cls:"b1"}],avg:avg,sel:si>=0?si:ms.length-1,
      info:function(i){var d=cv[i]-avg;return '<div class="r"><span>'+monthLabel(ms[i])+'</span><b>'+eur(cv[i])+'</b></div><div class="r mut"><span>'+cn[i]+' movimiento'+(cn[i]===1?"":"s")+'</span><span>media '+eur0(avg)+' · <span class="'+(d>0===(ck==="gasto")?"neg":"pos")+'">'+(d>0?"+":"")+eur0(d)+'</span></span></div><a data-go="list">Ver estos movimientos ›</a>';},
      go:function(i){tx.view="lista";tx.mode="mes";tx.ref=ms[i]+"-01";tx.day=null;renderTx();scrollTop0();}})+'<div class="sub" style="margin:6px 0 0">La raya discontinua es tu media de estos 12 meses. <a class="clrCat" style="color:var(--acc)">Quitar filtro</a></div></div>';
    var cr=rows.filter(function(r){return r.c===tx.cat;});
    h+='<div class="card"><h2>Movimientos de '+esc(tx.cat)+' en '+esc(periodRows().lbl)+'</h2>'+txList(cr,40,!!tx.w)+'</div>';
  }
  var ing=[],gas=[],net=[];
  ms.forEach(function(m){var ps=periodSum(B[m]||[]);ing.push(ps.ing);gas.push(ps.gas);net.push(ps.net);});
  var si2=ms.indexOf(tx.ref.slice(0,7));
  if(tx.mode==="año"&&tx.yv!=="m"){
    var yr={};ALL().forEach(function(r){if(tx.w&&r.w!==tx.w)return;var y=r.f.slice(0,4);(yr[y]=yr[y]||[]).push(r);});
    var ys=Object.keys(yr).sort(),yi=[],yg=[],yn=[];ys.forEach(function(y){var ps=periodSum(yr[y]);yi.push(ps.ing);yg.push(ps.gas);yn.push(ps.ing-ps.gas);});
    var sy=ys.indexOf(tx.ref.slice(0,4));
    h+='<div class="card"><h2>Año a año</h2><div class="seg sm" id="yv"><button data-yv="y" class="on">Por años</button><button data-yv="m">Meses de '+tx.ref.slice(0,4)+'</button></div><div class="leg"><span><i class="bi"></i>Ingresos</span><span><i class="bg"></i>Gastos</span></div>'+barChart({labels:ys.map(function(y){return "’"+y.slice(2);}),sets:[{v:yi,cls:"bi"},{v:yg,cls:"bg"}],sel:sy>=0?sy:ys.length-1,
      info:function(i){var pv=i>0?yg[i-1]:null,dg=pv?((yg[i]-pv)/pv*100):null;return '<div class="r"><span>'+ys[i]+(ys[i]===today().slice(0,4)?' (en curso)':'')+'</span><b class="'+(yn[i]<0?"neg":"pos")+'">'+(yn[i]>0?"+":"")+eur0(yn[i])+'</b></div><div class="r mut"><span>Ingresos '+eur0(yi[i])+'</span><span>Gastos '+eur0(yg[i])+'</span></div>'+(dg!=null?'<div class="r mut"><span>Gasto frente a '+ys[i-1]+'</span><span class="'+(dg>0?"neg":"pos")+'">'+(dg>0?"+":"")+dg.toFixed(0)+' %</span></div>':'')+'<a data-go="y">Ver '+ys[i]+' ›</a>';},
      go:function(i){tx.ref=ys[i]+"-01-01";renderTx();scrollTop0();}})+'</div>';
    return h;
  }
  h+='<div class="card"><h2>Mes a mes</h2>'+(tx.mode==="año"?'<div class="seg sm" id="yv"><button data-yv="y">Por años</button><button data-yv="m" class="on">Meses de '+tx.ref.slice(0,4)+'</button></div>':'')+'<div class="leg"><span><i class="bi"></i>Ingresos</span><span><i class="bg"></i>Gastos</span></div>'+barChart({labels:ms.map(function(m){return mLab(m,12);}),sets:[{v:ing,cls:"bi"},{v:gas,cls:"bg"}],sel:si2>=0?si2:ms.length-1,
    info:function(i){return '<div class="r"><span>'+monthLabel(ms[i])+'</span><b class="'+(net[i]<0?"neg":"pos")+'">'+(net[i]>0?"+":"")+eur0(net[i])+'</b></div><div class="r mut"><span>Ingresos '+eur0(ing[i])+'</span><span>Gastos '+eur0(gas[i])+'</span></div><a data-go="m">Ir a '+monthLabel(ms[i]).toLowerCase()+' ›</a>';},
    go:function(i){tx.mode="mes";tx.ref=ms[i]+"-01";tx.day=null;renderTx();scrollTop0();}})+'</div>';
  return h;
}

document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("#yv [data-yv]");if(b){tx.yv=b.dataset.yv;renderTx();}});
function shift(k){
  var d=new Date(tx.ref+"T12:00:00");tx.day=null;
  if(tx.mode==="dia")d.setDate(d.getDate()+k);
  else if(tx.mode==="mes")d=new Date(d.getFullYear(),d.getMonth()+k,1,12);
  else d=new Date(d.getFullYear()+k,0,1,12);
  tx.ref=iso(d);renderTx();
}
function fmtShort(v){var a=Math.abs(v);var s=a>=1000?(a/1000).toFixed(a>=10000?0:1).replace(".",",")+"k":a>=100?Math.round(a)+"":a.toFixed(a%1?2:0).replace(".",",");return (v<0?"−":"")+s;}
// Lo que entra (verde) y lo que sale (rojo) de un conjunto de movimientos. Con "Todas", los traspasos entre tus cuentas no cuentan.
function inOut(rs,w){var i=0,o=0;rs.forEach(function(r){if(r.t==="ajuste")return;if(!w&&(r.t==="interna"||r.t==="inversion"))return;if(r.a>0)i+=r.a;else o-=r.a;});return {i:i,o:o};}
function calAmt(v){return v>=1000?fmtShort(v):v>=10?String(Math.round(v)):fmtShort(v);}
function monthCal(ym,rows){
  var p=ym.split("-").map(Number),off=(new Date(p[0],p[1]-1,1).getDay()+6)%7,n=lastDay(p[0],p[1]),t=today(),by={};
  rows.forEach(function(r){(by[r.f]=by[r.f]||[]).push(r);});
  var h='<div class="cal">'+DIAS.map(function(d){return '<div class="h">'+d+'</div>';}).join("");
  for(var i=0;i<off;i++)h+='<div class="d x"></div>';
  for(var d=1;d<=n;d++){var f=ym+"-"+pad(d),rs=by[f]||[],v=walletNet(rs,tx.w);
    var io=inOut(rs,tx.w);
    h+='<div class="d'+(f===t?" today":"")+(rs.length&&rs[rs.length-1].src==="prev"?" fcd":"")+(f===tx.day?" sel":"")+'" data-d="'+f+'"><b>'+d+'</b>'+(io.i>=0.5?'<span class="pi">+'+calAmt(io.i)+'</span>':'')+(io.o>=0.5?'<span class="po">−'+calAmt(io.o)+'</span>':'')+'</div>';}
  return h+'</div>';
}
function yearCal(y,rows){
  var h='<div class="yr">';
  for(var m=1;m<=12;m++){var ym=y+"-"+pad(m),rs=rows.filter(function(r){return ymOf(r.f)===ym;}),v=walletNet(rs,tx.w);
    var io=inOut(rs,tx.w);
    h+='<div class="d" data-m="'+ym+'"><b>'+MESES[m-1].slice(0,3)+'</b>'+(rs.length?'<span class="pi">+'+eur0(io.i)+'</span><span class="po">−'+eur0(io.o)+'</span>':'<span class="mut">—</span>')+'</div>';}
  return h+'</div>';
}
var DIAS_S=["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
var FXB='<i class="fxb2" aria-label="Recurrente">'+ICO("repeat")+'</i>';
function txRow(r,showWallet,withDate){
  var dim=r.t==="interna"||r.t==="ajuste";
  var fx=isFix(r),tag=r.src==="app"?'':r.edited?'<span class="badge">editado</span>':"";
  var sub=[];if(r.n)sub.push(esc(r.n));if(!showWallet)sub.push(esc(short(r.w)));if(r.p&&r.p.length)sub.push("👥 "+esc(r.p.join(", ")));if(r.t==="inversion")sub.push("inversión");else if(dim)sub.push(r.t);
  if(withDate)sub.unshift(Number(r.f.slice(8))+" "+MESES[+r.f.slice(5,7)-1].slice(0,3).toLowerCase());
  return '<div class="tx'+(dim?" dim":"")+(fx?" fx":"")+(r.id===window._nw&&Date.now()-window._nwT<1500?" nw":"")+(showWallet?"":" wb")+'"'+(showWallet?"":' style="--wc:'+wCol(r.w)+'"')+' data-id="'+r.id+'"><div class="ic">'+catIco(r.c)+(fx?FXB:"")+'</div><div class="t"><div>'+esc(r.c)+tag+'</div><small>'+sub.join(" · ")+'</small></div><div class="a '+(r.a<0?(dim?"":"neg"):"pos")+'">'+eur(r.a)+'</div></div>';
}
function dayHead(f,tot){var d=new Date(f+"T12:00:00");return '<div class="dh"><b>'+d.getDate()+'</b><span>'+DIAS_S[d.getDay()]+'<small>'+MESES[d.getMonth()]+' '+d.getFullYear()+'</small></span><em class="'+(tot<0?"neg":"pos")+'">'+(Math.abs(tot)>=0.005?eur(tot):"")+'</em></div>';}
var LZ={},lzN=0,_io=null;
function txChunk(st,n){
  var out="",end=Math.min(st.rows.length,st.i+n),open=false;
  for(;st.i<end||(st.i<st.rows.length&&st.rows[st.i].f===st.day);st.i++){var r=st.rows[st.i];
    if(r.f!==st.day){if(open)out+='</div>';st.day=r.f;out+='<div class="dg'+(r.f>st.td?" fcg":"")+'">'+dayHead(r.f,st.by[r.f]);open=true;}
    else if(!open){out+='<div class="dg cont">';open=true;}
    out+=r.src==="prev"?fcRow(r,st.sw):txRow(r,st.sw);}
  if(open)out+='</div>';
  return out;
}
function txList(rows,limit,showWallet){
  if(!rows.length)return '<div class="empty">Sin movimientos.</div>';
  var by={};rows.forEach(function(r){by[r.f]=(by[r.f]||0)+(r.t==="interna"||r.t==="ajuste"?0:r.a);});
  var lim=Math.min(rows.length,limit||rows.length),id="lz"+(lzN++),st={rows:rows.slice(0,lim),i:0,day:"",by:by,sw:showWallet,td:today()};
  var out='<div class="txl" id="'+id+'">'+txChunk(st,40)+'</div>';
  if(st.i<st.rows.length){LZ[id]=st;out+='<div class="lzs" data-lz="'+id+'"></div>';}
  if(rows.length>lim)out+='<div class="empty">… y '+(rows.length-lim)+' más</div>';
  return out;
}
// Las listas largas se van pintando a medida que bajas: la pantalla aparece al instante.
function bindLazy(){
  var ss=document.querySelectorAll("[data-lz]");if(!ss.length)return;
  if(!("IntersectionObserver" in window)){Array.prototype.forEach.call(ss,function(s){var st=LZ[s.dataset.lz];if(st)$(s.dataset.lz).insertAdjacentHTML("beforeend",txChunk(st,1e9));s.remove();});return;}
  _io=_io||new IntersectionObserver(function(ents){ents.forEach(function(en){if(!en.isIntersecting)return;var s=en.target,id=s.dataset.lz,st=LZ[id],box=$(id);
    if(!st||!box){_io.unobserve(s);return;}box.insertAdjacentHTML("beforeend",txChunk(st,80));
    if(st.i>=st.rows.length){_io.unobserve(s);s.remove();delete LZ[id];}});},{rootMargin:"900px 0px"});
  Array.prototype.forEach.call(ss,function(s){if(!s._o){s._o=1;_io.observe(s);}});
}
function bindTxRows(scope){bindLazy();}
// Un solo "escuchador" para todas las filas de movimientos de las pantallas (también las que se cargan después)
document.addEventListener("click",function(e){if(window._lpDone&&Date.now()-window._lpDone<700)return;var t=e.target.closest&&e.target.closest(".view .tx[data-id]");if(t){var r=byId(t.dataset.id);if(r)openAdd(r);}});
// salvaguarda: si algo desplaza de lado una ventana o la pantalla, vuelve a su sitio
document.addEventListener("scroll",function(e){var t=e.target;if(t&&t.scrollLeft&&t.nodeType===1&&(t.id==="sheet"||t.id==="main"||(t.classList&&(t.classList.contains("fbody")||t.classList.contains("view")))))t.scrollLeft=0;},true);
// teclado del iPhone: la ventana de añadir se ajusta al hueco visible que deja el teclado (así lo que escribes siempre se ve)
(function(){var vv=window.visualViewport;if(!vv)return;
  function upd(){var r=document.documentElement,kb=window.innerHeight-vv.height>120;r.style.setProperty("--vvh",Math.round(vv.height)+"px");r.style.setProperty("--vvt",Math.round(vv.offsetTop)+"px");document.body.classList.toggle("kbd",kb);}
  vv.addEventListener("resize",upd);vv.addEventListener("scroll",upd);upd();})();
// mantener pulsado un movimiento: acciones rápidas (editar, duplicar hoy, eliminar)
(function(){var tm=null,x0=0,y0=0,row=null;
  function cancel(){clearTimeout(tm);tm=null;if(row)row.classList.remove("lp");row=null;}
  document.addEventListener("touchstart",function(e){var t=e.target.closest&&e.target.closest(".view .tx[data-id],.view .tx[data-fc],.view .fxc[data-fx],.view .plm[data-pq]");if(!t||e.touches.length>1||e.target.closest("[data-pay]"))return;row=t;x0=e.touches[0].clientX;y0=e.touches[0].clientY;
    tm=setTimeout(function(){var el=row,D=row.dataset,r=D.fc?_fcs[D.fc]:D.fx?_fcs[D.fx]:D.pq?D.pq:byId(D.id);cancel();if(!r)return;window._lpDone=Date.now();el.classList.add("lpd");setTimeout(function(){el.classList.remove("lpd");},400);if(D.fc)openFc(r);else if(D.fx)openPend(r);else if(D.pq)plQuick(bud.ym,r);else txActions(r);},460);
    setTimeout(function(){if(row===t&&tm)t.classList.add("lp");},120);},{passive:true});
  document.addEventListener("touchmove",function(e){if(!tm)return;var p=e.touches[0];if(Math.abs(p.clientX-x0)>8||Math.abs(p.clientY-y0)>8)cancel();},{passive:true});
  // al soltar tras mantener pulsado no debe llegar ningún toque (cerraría el menú recién abierto)
  document.addEventListener("touchend",function(e){if(window._lpDone&&Date.now()-window._lpDone<900&&e.cancelable)e.preventDefault();cancel();},{passive:false});
  document.addEventListener("touchcancel",cancel,{passive:true});
  document.addEventListener("click",function(e){if(window._lpDone&&Date.now()-window._lpDone<900&&!(e.target.closest&&e.target.closest("#sheet"))){e.stopPropagation();e.preventDefault();}},true);
})();
// duplicar un movimiento en otro día
function dupSheet(r){
  var t=today(),d=t;function plus(f,k){var m=addMonths(ymOf(f),k);return m+"-"+pad(Math.min(+f.slice(8,10),lastDay(+m.slice(0,4),+m.slice(5,7))));}
  var op=[["Hoy",t],["Ayer",addDays(t,-1)],["Mañana",addDays(t,1)],["Un mes después",plus(r.f,1)]];
  openPanel("Duplicar",'<div class="txa">'+txRow(r,false,true)+'</div><div class="dpc">'+op.map(function(o){return '<button data-dd="'+o[1]+'">'+o[0]+'</button>';}).join("")+'</div><div class="card mn plform"><div class="set"><div class="nm">Día</div><input type="date" class="plnin" id="dpD"></div></div><button class="btn" id="dpOk"></button>');
  function show(){$("dpD").value=d;var on=false;each("#sheet [data-dd]",function(b){var y=!on&&b.dataset.dd===d;if(y)on=true;b.classList.toggle("on",y);});var x=new Date(d+"T12:00:00");$("dpOk").textContent="Duplicar el "+x.getDate()+" de "+MESES[x.getMonth()].toLowerCase()+(d.slice(0,4)!==t.slice(0,4)?" de "+d.slice(0,4):"");}
  each("#sheet [data-dd]",function(b){b.onclick=function(){d=b.dataset.dd;show();};});$("dpD").onchange=function(){if(this.value){d=this.value;show();}};show();
  $("dpOk").onclick=function(){var n=clone(r);n.id=uid();n.f=d;n.src="app";delete n.ml;delete n.link;delete n.rec;n.edited=false;window._nw=n.id;window._nwT=Date.now()+400;commit([n],[],false,true);closeSheet();rerender();toastU("Duplicado el "+fmtDayShort(d),function(){commit([],[n.id],false,true);rerender();});};
}
function txActions(r){
  var tr=r.t==="interna"||!!r.link;
  var h='<div class="txa">'+txRow(r,false,true)+'</div><div class="card mn">'+
    '<div class="set" id="xaE">'+tile("pencil-simple",ACC)+'<div class="nm">Editar</div><div class="go">›</div></div>'+
    (tr?'':'<div class="set" id="xaD">'+tile("copy",ACC)+'<div class="nm">Duplicar<small>Elige el día</small></div><div class="go">›</div></div>')+
    (!tr&&S.plan&&(r.a<0||r.t==="ingreso")?'<div class="set" id="xaM">'+tile("target","#5AC8FA")+'<div class="nm">'+(plMoved(r)?'Devolver al plan de '+plMonthName(plPer(r.f)):'Pasar al plan de '+plMonthName(plNext(plPer(r.f))))+'<small>'+(plMoved(r)?'Ahora cuenta en el plan de '+plMonthName(plMoved(r)):'Ahora cuenta en el de '+plMonthName(plPer(r.f))+'. La fecha real no cambia')+'</small></div></div>':'')+
    '<div class="set" id="xaX">'+tile("trash","#F87171")+'<div class="nm neg">Eliminar</div></div></div>';
  openPanel("Movimiento",h);
  if($("xaM"))$("xaM").onclick=function(){var b=!!plMoved(r),pm=plPer(r.f);if(b)delete S.plan.mon[r.id];else{S.plan.mon[r.id]=plNext(pm);plEnsure(S.plan.mon[r.id]);}commit([],[],true,true);closeSheet();rerender();toast(b?"Devuelto al plan de "+plMonthName(pm):"Pasado al plan de "+plMonthName(plNext(pm))+" ✓");};
  $("xaE").onclick=function(){closeSheet();setTimeout(function(){openAdd(r);},300);};
  if($("xaD"))$("xaD").onclick=function(){dupSheet(r);};
  $("xaX").onclick=function(){var el=this;twoTap(el,"Toca otra vez para eliminar",function(){var ids=TX.filter(function(x){return x.id===r.id||(r.link&&x.link===r.link);}).map(function(x){return x.id;});commit([],ids,false);closeSheet();rerender();toast("Eliminado");});};
}
// deslizar desde el borde izquierdo para volver (Ajustes y subpantallas de las ventanas), como en iOS
(function(){var sx=0,sy=0,on=false,el=null,dx=0,kind=null;
  document.addEventListener("touchstart",function(e){var t=e.touches[0];on=false;el=null;kind=null;dx=0;if(t.clientX>26)return;
    if($("subpg")&&$("subpg").classList.contains("on")){el=$("subpg");kind="sub";}else if(current==="set"&&setPage&&!document.querySelector("#sheet.on")){el=$("v-set");kind="set";}
    if(!el)return;sx=t.clientX;sy=t.clientY;on=true;},{passive:true});
  document.addEventListener("touchmove",function(e){if(!on)return;var t=e.touches[0];dx=t.clientX-sx;if(Math.abs(t.clientY-sy)>Math.abs(dx)&&dx<20){on=false;el.style.transform="";return;}
    if(dx>0){el.style.transition="none";el.style.transform="translateX("+dx+"px)";}},{passive:true});
  document.addEventListener("touchend",function(){if(!on)return;on=false;var w=window.innerWidth;el.style.transition="transform .32s var(--ease-ios)";
    if(dx>w*0.3){el.style.transform="translateX("+w+"px)";var k=kind,e2=el;setTimeout(function(){e2.style.transition="none";e2.style.transform="";if(k==="sub"){var b=$("spBack");if(b)b.click();}else{setPage=null;renderSet();setAnim("spback");}setTimeout(function(){e2.style.transition="";},30);},300);}
    else{el.style.transform="";setTimeout(function(){el.style.transition="";},340);}},{passive:true});
})();

// =================== ANÁLISIS ===================
var an={ym:ymOf(today()),w:"",q:"",all:false,metric:"gas",cat:null,grp:null,kind:"gasto",mode:"mes",y:today().slice(0,4)};
function summarize(ym,w,kind){
  kind=kind||"gasto";var sg=kind==="gasto"?-1:1;
  var sel=ALL().filter(function(r){return ymOf(r.f)===ym&&inWallets(r,w);}),ps=periodSum(sel),prev=[];
  for(var i=1;i<=12;i++)prev.push(addMonths(ym,-i));
  var pa=ALL().filter(function(r){return prev.indexOf(ymOf(r.f))>=0&&inWallets(r,w);});
  var pr=pa.filter(function(r){return r.t==="gasto";}),pk=pa.filter(function(r){return r.t===kind;});
  var nm=new Set(pr.map(function(r){return ymOf(r.f);})).size||1,nk=new Set(pk.map(function(r){return ymOf(r.f);})).size||1,cats={},avg={};
  sel.forEach(function(r){if(r.t===kind)cats[r.c]=(cats[r.c]||0)+sg*r.a;});
  pk.forEach(function(r){avg[r.c]=(avg[r.c]||0)+sg*r.a/nk;});
  // también las categorías habituales que este mes aún no tienen movimientos (p. ej. una factura que llega a final de mes)
  // en el mes en curso, también las habituales (en 6 o más de los últimos 12 meses) que aún no han llegado, p. ej. una factura de final de mes
  if(ym===ymOf(today())){var mc={};pk.forEach(function(r){(mc[r.c]=mc[r.c]||{})[ymOf(r.f)]=1;});
    Object.keys(avg).forEach(function(c){if(cats[c]==null&&avg[c]>0.5&&Object.keys(mc[c]||{}).length>=6)cats[c]=0;});}
  var list=Object.keys(cats).filter(function(c){return Math.abs(cats[c])>0.004||cats[c]===0;}).map(function(c){return {c:c,v:cats[c],avg:avg[c]||0};}).sort(function(a,b){return b.v-a.v||b.avg-a.avg;});
  return {sel:sel,ps:ps,cats:list,avgAll:avg,gasAvg:pr.reduce(function(s,r){return s-r.a;},0)/nm};
}
// Datos del periodo elegido (mes o año). En año se compara con el año anterior hasta la misma fecha.
function anData(kind){
  kind=kind||"gasto";
  if(an.mode!=="año"){var s=summarize(an.ym,an.w,kind);return {ps:s.ps,cats:s.cats,avgAll:s.avgAll,ref:s.gasAvg,cmp:"media",cmpL:"tu media de 12 meses",lbl:monthLabel(an.ym),sel:s.sel,has:true};}
  var y=an.y,cut=y===today().slice(0,4)?today().slice(5):"12-31",py=String(+y-1),sg=kind==="gasto"?-1:1,cats={},avg={};
  var sel=ALL().filter(function(r){return r.f.slice(0,4)===y&&inWallets(r,an.w);}),prv=ALL().filter(function(r){return r.f.slice(0,4)===py&&r.f.slice(5)<=cut&&inWallets(r,an.w);});
  sel.forEach(function(r){if(r.t===kind)cats[r.c]=(cats[r.c]||0)+sg*r.a;});
  prv.forEach(function(r){if(r.t===kind)avg[r.c]=(avg[r.c]||0)+sg*r.a;});
  var list=Object.keys(cats).filter(function(c){return Math.abs(cats[c])>0.004;}).map(function(c){return {c:c,v:cats[c],avg:avg[c]||0};}).sort(function(a,b){return b.v-a.v;});
  return {ps:periodSum(sel),cats:list,avgAll:avg,ref:periodSum(prv).gas,cmp:py,cmpL:py+(cut!=="12-31"?" a esta fecha":""),lbl:y,sel:sel,has:prv.length>0};
}
function anPeriodTx(){tx.w=an.w;tx.mode=an.mode==="año"?"año":"mes";tx.ref=an.mode==="año"?an.y+"-01-01":an.ym+"-01";tx.day=null;}
// evolución de una categoría: 13 meses (mes) o todos los años (año)
function anCatChart(cat){
  if(an.mode!=="año")return anCatEvo(cat);
  var kind=catObj(cat).type==="ingreso"?"ingreso":"gasto",yr={};
  ALL().forEach(function(r){if(!inWallets(r,an.w)||r.c!==cat)return;var y=r.f.slice(0,4);yr[y]=(yr[y]||0)+catVal(r,kind);});
  var ys=Object.keys(yr).sort();if(ys.indexOf(an.y)<0){ys.push(an.y);ys.sort();}var v=ys.map(function(y){return yr[y]||0;}),si=ys.indexOf(an.y);
  return barChart({labels:ys.map(function(y){return "’"+y.slice(2);}),sets:[{v:v,cls:"b1"}],sel:si,
    info:function(i){return '<div class="r"><span>'+ys[i]+'</span><b>'+eur(v[i])+'</b></div><a data-go="t">Ver movimientos ›</a>';},
    go:function(i){anPeriodTx();tx.mode="año";tx.ref=ys[i]+"-01-01";tx.cat=cat;tx.view="lista";go("tx");}});
}
function renderAn(){
  an.w=tx.w||"";
  var isY=an.mode==="año",D=anData("gasto"),dg=D.ps.gas-D.ref,KD=an.kind||"gasto",isG=KD==="gasto",K=isG?D:anData(KD),bal=D.ps.ing-D.ps.gas;
  var h=hdr('Informes',1);
  h+='<div class="seg" id="anm"><button data-am="mes" class="'+(isY?"":"on")+'">Mes</button><button data-am="año" class="'+(isY?"on":"")+'">Año</button></div>';
  h+='<div class="navr"><button id="ap">‹</button><div class="lbl">'+D.lbl+'</div><button id="anx">›</button></div><div class="pcont">';
  // 1 · Resumen
  h+='<div class="kpis"><div class="k"><div class="l">Ingresos</div><div class="v pos">'+eur(D.ps.ing)+'</div></div>'+
     '<div class="k"><div class="l">Gastos</div><div class="v">'+eur(D.ps.gas)+'</div>'+(D.has&&D.ref>0.004?'<div class="d '+(dg>0?"neg":"pos")+'">'+(dg>0?"+":"")+eur0(dg)+' vs. '+(isY?D.cmp:"media")+'</div>':'')+'</div>'+
     '<div class="k"><div class="l">Balance</div><div class="v '+(bal<0?"neg":"pos")+'">'+(bal>0?"+":"")+eur(bal)+'</div>'+(D.ps.inv>0.004?'<div class="d mut">tras invertir '+eur0(D.ps.net)+'</div>':'')+'</div>'+
     '<div class="k"><div class="l">Invertido</div><div class="v">'+eur(D.ps.inv)+'</div></div></div>';
  // 2 · En qué se va (rueda + grupos + categorías)
  var G={};K.cats.forEach(function(c){var g=catGroup(c.c);(G[g]=G[g]||{k:g,v:0,avg:0,cats:[]});G[g].v+=c.v;G[g].cats.push(c);});
  Object.keys(K.avgAll).forEach(function(c){var g=catGroup(c);if(G[g])G[g].avg+=K.avgAll[c];});
  var gl=Object.keys(G).map(function(k){return G[k];}).filter(function(g){return g.v>0.004||(!isY&&g.avg>0.004&&g.cats.length);}).sort(function(a,b){return b.v-a.v;});
  var tot=gl.reduce(function(a,g){return a+Math.max(0,g.v);},0),gmx=Math.max.apply(null,gl.map(function(g){return Math.max(g.v,g.avg);}).concat([1]));
  if(an.grp&&!G[an.grp])an.grp=null;
  function cmpLine(v,avg,inc){if(!K.has||(avg<0.005&&!isY))return '';var d=v-avg,bad=inc?d<0:d>0;return (isY?K.cmp+' ':'media ')+eur0(avg)+' · <span class="'+(Math.abs(d)<0.5?"":bad?"neg":"pos")+'">'+(d>0?"+":"")+eur0(d)+'</span>';}
  window._anDC={};
  var ctr0='<div class="cn">'+(isG?"Total gastado":"Total ingresado")+'</div><b>'+eur0(tot)+'</b><div class="cp">'+gl.length+' grupo'+(gl.length===1?"":"s")+'</div>';
  _anDC[""]=ctr0;gl.forEach(function(g){var lk=groupLook(g.k);_anDC[g.k]='<div class="ci">'+groupTile(g.k)+'</div><div class="cn">'+esc(lk.n)+'</div><b>'+eur0(g.v)+'</b><div class="cp">'+(tot?Math.round(g.v/tot*100):0)+' % del total</div>';});
  h+='<div class="card spend"><div class="cardh"><h2>En qué se va</h2><div class="seg sm mini" id="akd"><button data-kd="gasto" class="'+(isG?"on":"")+'">Gastos</button><button data-kd="ingreso" class="'+(isG?"":"on")+'">Ingresos</button></div></div>';
  if(!gl.length)h+='<div class="empty">Sin '+(isG?"gastos":"ingresos")+' en '+esc(D.lbl.toLowerCase())+'.</div>';
  else{
    var items=gl.filter(function(g){return g.v>0.004;}).map(function(g){return {name:"g:"+g.k,v:g.v,color:groupLook(g.k).col};});
    h+='<div class="dnw">'+donut(items,tot,an.grp?"g:"+an.grp:null)+'<div class="dc" id="anDC">'+_anDC[an.grp||""]+'</div></div>';
    h+=gl.map(function(g){var lk=groupLook(g.k),open=an.grp===g.k,cmx=Math.max.apply(null,g.cats.map(function(c){return Math.max(c.v,c.avg);}).concat([1]));
      return '<div class="ag'+(open?" open":"")+'" data-ag="'+g.k+'" style="--gc:'+lk.col+'"><div class="agh">'+groupTile(g.k)+'<div class="agm"><div class="agt"><span>'+esc(lk.n)+'</span><b>'+eur(g.v)+'</b></div>'+
        '<div class="b"><i style="width:'+(Math.max(0,g.v)/gmx*100).toFixed(1)+'%;background:'+lk.col+'"></i>'+(g.avg>0.004&&K.has?'<s style="left:'+(g.avg/gmx*100).toFixed(1)+'%"></s>':'')+'</div>'+
        '<div class="x"><span class="pct">'+(tot?Math.round(Math.max(0,g.v)/tot*100):0)+' %</span>'+cmpLine(g.v,g.avg,!isG)+'</div></div>'+ICO("caret-down")+'</div>'+
        '<div class="agc"><div class="agi">'+g.cats.sort(function(a,b){return b.v-a.v;}).map(function(c){var z=Math.abs(c.v)<0.005,on=an.cat===c.c;
          return '<div class="cat sub3'+(on?" on":"")+(z?" zero":"")+'" data-ac="'+esc(c.c)+'"><div>'+catIco(c.c)+' '+esc(c.c)+' <span class="arr">'+(on?"▾":"›")+'</span></div><div class="v">'+eur(c.v)+'</div><div class="b"><i style="width:'+(Math.max(0,c.v)/cmx*100).toFixed(1)+'%;background:'+lk.col+'"></i>'+(c.avg>0.004&&K.has?'<s style="left:'+(c.avg/cmx*100).toFixed(1)+'%"></s>':'')+'</div><div class="x">'+(z?'Aún nada este mes · media '+eur0(c.avg):cmpLine(c.v,c.avg,!isG))+'</div></div>'+
            (on?'<div class="catd">'+anCatChart(c.c)+'</div>':'');}).join("")+'</div></div></div>';}).join("");
    h+='<div class="gsum"><span>Total '+(an.w?'de '+esc(short(an.w)):'de todas las cuentas')+'</span><b>'+eur(tot)+'</b></div>';
    h+='<div class="sub hint">'+(K.has?'La raya es '+(isY?'lo de '+esc(K.cmpL):esc(K.cmpL))+'. ':'')+'Toca un grupo para ver sus categorías.</div>';
  }
  h+='</div>';
  // 3 · Evolución
  if(!isY){h+='<div class="card"><h2>Últimos 13 meses</h2><div class="seg sm">'+[["gas","Gastos"],["ing","Ingresos"],["net","Balance"]].map(function(o){return '<button data-mt="'+o[0]+'" class="'+(an.metric===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>'+anBars()+'</div>';}
  else{
    var yr={};ALL().forEach(function(r){if(!inWallets(r,an.w))return;var y=r.f.slice(0,4);(yr[y]=yr[y]||[]).push(r);});
    var ys=Object.keys(yr).sort(),yi=[],yg=[];ys.forEach(function(y){var p=periodSum(yr[y]);yi.push(p.ing);yg.push(p.gas);});
    h+='<div class="card"><h2>Año a año</h2><div class="leg"><span><i class="bi"></i>Ingresos</span><span><i class="bg"></i>Gastos</span></div>'+barChart({labels:ys.map(function(y){return "’"+y.slice(2);}),sets:[{v:yi,cls:"bi"},{v:yg,cls:"bg"}],sel:Math.max(0,ys.indexOf(an.y)),
      info:function(i){var b=yi[i]-yg[i],dgy=i>0&&yg[i-1]?(yg[i]-yg[i-1])/yg[i-1]*100:null;return '<div class="r"><span>'+ys[i]+(ys[i]===today().slice(0,4)?' (en curso)':'')+'</span><b class="'+(b<0?"neg":"pos")+'">'+(b>0?"+":"")+eur0(b)+'</b></div><div class="r mut"><span>Ingresos '+eur0(yi[i])+'</span><span>Gastos '+eur0(yg[i])+'</span></div>'+(dgy!=null?'<div class="r mut"><span>Gasto frente a '+ys[i-1]+'</span><span class="'+(dgy>0?"neg":"pos")+'">'+(dgy>0?"+":"")+dgy.toFixed(0)+' %</span></div>':'')+(ys[i]!==an.y?'<a data-go="y">Analizar '+ys[i]+' ›</a>':'');},
      go:function(i){an.y=ys[i];an.grp=an.cat=null;renderAn();scrollTop0();}})+'</div>';
  }
  // 4 · Mayores movimientos del periodo
  var big=D.sel.filter(function(r){return r.t===KD;}).sort(function(a,b){return Math.abs(b.a)-Math.abs(a.a);}).slice(0,5);
  if(big.length)h+='<div class="card"><h2>'+(isG?"Mayores gastos":"Mayores ingresos")+'</h2><div class="txl toptx">'+big.map(function(r){return txRow(r,!!an.w,true);}).join("")+'</div><button class="more" id="anAll">Ver todos los movimientos de '+esc(isY?D.lbl:D.lbl.toLowerCase())+' ›</button></div>';
  // 5 · Buscar y revisión
  var ak=[an.mode,an.ym,an.y,an.w,an.kind].join("|");$("v-an").innerHTML=h+'</div>';$("v-an").classList.toggle("still",ak===window._anKey);window._anKey=ak;
  $("ap").onclick=function(){turnAn(-1);};
  $("anx").onclick=function(){turnAn(1);};
  each("#v-an [data-am]",function(b){b.onclick=function(){if(an.mode===b.dataset.am)return;an.mode=b.dataset.am;if(an.mode==="año")an.y=an.ym.slice(0,4);an.grp=an.cat=null;renderAn();};});
  each("#v-an [data-kd]",function(b){b.onclick=function(){an.kind=b.dataset.kd;an.grp=null;an.cat=null;renderAn();};});
  each("#v-an [data-mt]",function(b){b.onclick=function(){an.metric=b.dataset.mt;renderAn();};});
  // tocar una categoría: su evolución se despliega en el sitio, sin repintar la pantalla (la rueda no se mueve)
  each("#v-an [data-ac]",function(el){el.onclick=function(e){e.stopPropagation();var c=el.dataset.ac,was=an.cat===c;
    each("#v-an .catd",function(d){d.classList.add("out");setTimeout(function(){d.remove();},260);});
    each("#v-an .cat.on",function(x){x.classList.remove("on");var a=x.querySelector(".arr");if(a)a.textContent="›";});
    an.cat=was?null:c;
    if(!was){el.classList.add("on");var a=el.querySelector(".arr");if(a)a.textContent="▾";el.insertAdjacentHTML("afterend",'<div class="catd">'+anCatChart(c)+'</div>');bindCharts($("v-an"));}
    _rv.an=viewSig("an");};});
  function openGrp(k){var op=k&&an.grp!==k;each("#v-an .ag",function(x){x.classList.toggle("open",op&&x.dataset.ag===k);});an.grp=op?k:null;an.cat=null;
    setTimeout(function(){each("#v-an .catd",function(d){d.remove();});each("#v-an .cat.on",function(x){x.classList.remove("on");var a=x.querySelector(".arr");if(a)a.textContent="›";});},420);
    each("#v-an .dn circle.sg",function(c){var me=c.dataset.c==="g:"+k;c.classList.toggle("on",op&&me);c.classList.toggle("off",op&&!me);});
    var dc=$("anDC");if(dc){dc.classList.add("fo");setTimeout(function(){dc.innerHTML=_anDC[an.grp||""];dc.classList.remove("fo");},160);}_rv.an=viewSig("an");}
  each("#v-an .agh",function(el){el.onclick=function(){openGrp(el.parentNode.dataset.ag);};});
  each("#v-an .dn circle.sg",function(c){c.onclick=function(){openGrp(c.dataset.c.slice(2));var g=document.querySelector('#v-an .ag[data-ag="'+c.dataset.c.slice(2)+'"]');if(g&&an.grp)setTimeout(function(){g.scrollIntoView({behavior:"smooth",block:"nearest"});},380);};});
  if($("anAll"))$("anAll").onclick=function(){anPeriodTx();tx.cat=null;go("tx");scrollTop0();};
  bindCharts($("v-an"));bindSearch("#v-an");
}
function topCats(rows,kind,k){var c={};rows.forEach(function(r){var v=catVal(r,kind);if(v)c[r.c]=(c[r.c]||0)+v;});return Object.keys(c).sort(function(a,b){return c[b]-c[a];}).slice(0,k).map(function(n){return {c:n,v:c[n]};});}
function anBars(){
  var ms=monthsEnding(an.ym,13),B=bucket(an.w),mt=an.metric;
  var ps=ms.map(function(m){return periodSum(B[m]||[]);}),vals=ps.map(function(p){return mt==="gas"?p.gas:mt==="ing"?p.ing:p.ing-p.gas;});
  var avg=vals.slice(0,12).reduce(function(a,b){return a+b;},0)/12;
  return barChart({labels:ms.map(function(m){return mLab(m,13);}),sets:[{v:vals,cls:mt==="net"?function(v){return v<0?"bg":"bi";}:mt==="ing"?"bi":"b1"}],avg:avg,sel:12,
    info:function(i){var d=vals[i]-avg,good=mt==="gas"?d<=0:d>=0,tc=mt==="net"?[]:topCats(B[ms[i]]||[],mt==="gas"?"gasto":"ingreso",3);
      return '<div class="r"><span>'+monthLabel(ms[i])+'</span><b class="'+(mt==="net"&&vals[i]<0?"neg":"")+'">'+eur(vals[i])+'</b></div><div class="r mut"><span>'+(mt==="net"?"Ingresos "+eur0(ps[i].ing)+" − gastos "+eur0(ps[i].gas)+(ps[i].inv?" · invertido "+eur0(ps[i].inv):""):"media 12 meses "+eur0(avg))+'</span><span class="'+(good?"pos":"neg")+'">'+(mt==="net"?"":(d>0?"+":"")+eur0(d))+'</span></div>'+
        (tc.length?'<div class="topc">'+tc.map(function(t){return '<div>'+catIco(t.c)+'<span>'+esc(t.c)+'</span><b>'+eur0(t.v)+'</b></div>';}).join("")+'</div>':'')+(ms[i]!==an.ym?'<a data-go="m">Analizar '+monthLabel(ms[i]).toLowerCase()+' ›</a>':'');},
    go:function(i){an.ym=ms[i];an.all=false;an.cat=null;an.grp=null;renderAn();scrollTop0();}});
}
function anCatEvo(cat){
  var ms=monthsEnding(an.ym,13),B=bucket(an.w),kind=catObj(cat).type==="ingreso"?"ingreso":"gasto";
  var v=ms.map(function(m){return (B[m]||[]).reduce(function(s,r){return s+(r.c===cat?catVal(r,kind):0);},0);});
  var n=ms.map(function(m){return (B[m]||[]).filter(function(r){return r.c===cat&&r.t===kind;}).length;});
  var avg=v.slice(0,12).reduce(function(a,b){return a+b;},0)/12;
  return barChart({labels:ms.map(function(m){return mLab(m,13);}),sets:[{v:v,cls:"b1"}],avg:avg,sel:12,
    info:function(i){return '<div class="r"><span>'+monthLabel(ms[i])+'</span><b>'+eur(v[i])+'</b></div><div class="r mut"><span>'+n[i]+' movimiento'+(n[i]===1?"":"s")+'</span><span>media '+eur0(avg)+'</span></div><a data-go="t">Ver movimientos ›</a>';},
    go:function(i){tx.w=an.w;tx.mode="mes";tx.ref=ms[i]+"-01";tx.day=null;tx.cat=cat;tx.view="lista";go("tx");scrollTop0();}});
}
function exportText(ym){
  var s=summarize(ym,""),L=[];
  L.push("# Finanzas · "+monthLabel(ym));L.push("");
  L.push("Exportado desde mi app el "+new Date().toLocaleDateString("es-ES")+". Tipos: gasto, ingreso, inversion (aportación a Indexa), interna (entre mis cuentas, no es gasto), ajuste.");
  L.push("");L.push("## Saldos actuales");
  S.wallets.filter(function(w){return !w.hidden;}).forEach(function(w){L.push("- "+w.name+": "+eur(balance(w.name)));});
  L.push("");L.push("## Resumen del mes");
  L.push("- Ingresos: "+eur(s.ps.ing));L.push("- Gastos: "+eur(s.ps.gas)+" (media 12 meses anteriores: "+eur(s.gasAvg)+")");
  L.push("- Invertido: "+eur(s.ps.inv));L.push("- Balance (ingresos − gastos): "+eur(s.ps.ing-s.ps.gas));L.push("- Tras invertir: "+eur(s.ps.net));
  L.push("");L.push("## Gasto por categoría");L.push("| Categoría | Este mes | Media 12 m | Diferencia |");L.push("|---|---|---|---|");
  s.cats.forEach(function(c){L.push("| "+c.c+" | "+eur(c.v)+" | "+eur(c.avg)+" | "+eur(c.v-c.avg)+" |");});
  L.push("");L.push("## Movimientos");L.push("Fecha\tCuenta\tCategoría\tImporte\tTipo\tPersonas\tOrigen\tNota");
  s.sel.forEach(function(r){L.push([r.f,r.w,r.c,r.a.toFixed(2),r.t,(r.p||[]).join(", "),r.src+(r.edited?"-editado":""),r.n].join("\t"));});
  return L.join("\n");
}

// =================== AJUSTES ===================
var setCatType="gasto",setPage=null;
var NEWS=[
 {v:"1.23.1",d:"23 dic 2026",it:[
  ["repeat","Recurrentes en forma de transferencia","Una inversión que se hace como transferencia automática ya no aparece arriba como pendiente: el plan sabe que se apunta sola."]
 ]},
 {v:"1.23",d:"23 dic 2026",it:[
  ["check-circle","Lo de cada mes, arriba y sin fecha","Los cargos sin día fijo y la nómina están juntos encima del calendario. Toca el ✓ cuando lleguen: se apuntan hoy y desaparecen de ahí. Si borras el movimiento, vuelven. Si no van a llegar, tócalos y quítalos."],
  ["list-bullets","Una sola lista","Lo que falta por llegar está en su sitio por fecha, con borde discontinuo."],
  ["copy","Duplicar el día que quieras","Mantén pulsado un movimiento, toca Duplicar y elige el día."],
  ["target","Cada mes del Plan empieza de cero","Lo ya pagado cuenta por lo que costó de verdad. Lo que sobró o faltó el mes anterior no pasa al siguiente; solo los cargos que no llegaron."]
 ]},
 {v:"1.22",d:"23 dic 2026",it:[
  ["target","El Plan, en un número","Lo que entró menos lo que se va: en verde te sobra, en rojo tirarías de ahorro. Debajo, solo lo que queda por pagar. Lo que sobró y lo que quedó sin cobrar del mes anterior se arrastra solo."],
  ["check-circle","Pendientes a un toque","Los cargos que llegan cada mes sin día fijo llevan un reloj ámbar. Toca el círculo de la derecha cuando te lo cobren y pasa a ser un movimiento real. También manteniendo pulsado."],
  ["repeat","Azul, solo los recurrentes","El círculo azul queda solo para los que se apuntan solos el día 1."],
  ["arrow-right","Dejarlo para el mes siguiente","Toca una línea del plan para pasar lo que queda al mes siguiente o quitarlo de este."],
  ["calendar-blank","Orden de los días","En los meses siguientes, el último día arriba, como en el resto."]
 ]},
 {v:"1.21",d:"23 dic 2026",it:[
  ["target","Con cuánto llegas a la próxima nómina","El Plan parte del dinero que tienes hoy, le quita tu ahorro y lo que falta por pagar. Lo que sobró o faltó del mes anterior ya está dentro. Toca «?» para ver cómo se calcula."],
  ["list-bullets","Previsto, pagado y queda","Cada línea del plan en una fila con tres números. Toca lo previsto para cambiarlo ahí mismo. En la tabla, «Acabas con» arrastra cada mes al siguiente."],
  ["calendar-blank","Lo que va a llegar","En Transacciones, los meses siguientes ya muestran tus recurrentes, los cargos fijos y la nómina, con el saldo que te quedará cada día."],
  ["repeat","Los fijos, a la vista","Los cargos fijos llevan un círculo azul sobre su icono, en todas las listas."],
  ["download-simple","Money Lover, a un toque","Trae el CSV desde Inicio, sin entrar en Ajustes."]
 ]},
 {v:"1.20",d:"23 dic 2026",it:[
  ["calendar-blank","Tu mes empieza cuando cobras","En el Plan, la nómina abre el mes siguiente: la de diciembre abre enero, y lo que gastes desde ese día ya cuenta en enero. Toca el nombre del mes para cambiar el día. Transacciones e Informes siguen por mes natural."],
  ["list-bullets","Tabla de meses, como tu Excel","Plan › Tabla: el mes estándar y los siguientes en columnas, con «Sin asignar» siempre a la vista. Toca un importe y escribe; admite cuentas como 4×50. «Cuadrar a 0» pone en esa línea lo que falta para que el mes dé 0."],
  ["pencil-simple","Desglose de una línea","Anota qué hay dentro de una línea (Dentista 60, Regalo 40…) y ve cuánto queda sin detallar."],
  ["coins","Ingresos de verdad","Si la nómina o la paga extra llegan con un importe distinto al previsto, el plan usa lo que has cobrado."]
 ]},
 {v:"1.19",d:"22 dic 2026",it:[
  ["scales","Cuadre con el banco","En Plan › Cuadre escribes lo que te marca cada banco (Openbank y Trade Republic por separado, Revolut) y ves al momento si cuadra con lo apuntado: + hay más dinero en el banco, − hay menos. Si una cuenta no cuadra, «ver movimientos» te enseña lo apuntado desde el último cuadre correcto."],
  ["list-bullets","Plan más limpio","Fuera la vista «por estado»: el plan se ve solo por cuentas, con sus líneas."]
 ]},
 {v:"1.18",d:"22 dic 2026",it:[
  ["target","El plan, en tres números","Dinero del mes (nómina y extras), Calculado (lo que has planificado, debe dar 0 €) y Real (lo que te queda de verdad), en verde o en rojo. Las líneas se compensan entre sí: si te pasas en una y en otra te sobra, no pasa nada."],
  ["clock","Aún por cobrar y libre de verdad","Los cargos fijos que aún no han llegado (seguros, recibos…) se apartan para que el verde no engañe a mitad de mes."],
  ["list-bullets","Por estado o por cuentas","Arriba lo que te has pasado, luego lo que queda por gastar, lo que queda por cobrar y, plegado, lo que ya está hecho. O agrupado por cuentas como antes."],
  ["arrow-right","Pasar al mes siguiente","Las compras de Navidad (o una paga) pueden contar en el plan de enero: al apuntarlas en «¿De dónde sale?», manteniendo pulsado un movimiento, o desde cada línea con «Mover a». En Transacciones e Informes siguen con su fecha real."]
 ]},
 {v:"1.17",d:"21 dic 2026",it:[
  ["pencil-simple","Ajustar este mes · Ajustar mes estándar","Todo se puede cambiar: arrastra líneas y grupos para ordenarlos (o pasa una línea a otro grupo), renombra, cambia color y cuenta de cada grupo, añade o quita líneas, grupos e ingresos."],
  ["chart-bar","Planificado frente a lo que llevas","Arriba, una barra con los colores de cada grupo: lo que llevas de lo planificado, los excesos y en qué día del mes estás."],
  ["target","«¿De dónde sale?» más claro","La fila «Plan» va justo debajo de la categoría, visible mientras tecleas, con su barra. Al tocarla, cada línea muestra su barra, lo que añade este gasto y lo que quedaría."],
  ["sparkle","Más pulido","Las ventanas ya no pueden desplazarse de lado (a veces se veían cortadas a la izquierda) y cambiar entre ver y ajustar el plan es un fundido suave."],
  ["shield-check","Tu plan, a salvo","Las actualizaciones solo añaden lo que falte: nunca cambian tus importes, nombres, grupos ni asignaciones. Va en tus copias."],
  ["house","Inicio más limpio","Sin el resumen del plan."]]},
 {v:"1.16",d:"21 dic 2026",it:[
  ["target","Pestaña Plan","Sustituye a Presupuestos. Tu mes estándar (el de tu Excel) y cada mes con sus ajustes: barras de gastado / previsto por línea, agrupadas por cuenta, y arriba si te sobrará o te faltará dinero frente a lo ingresado."],
  ["list-checks","Tu Excel, dentro","Mes estándar, enero (con la paga extra y el ahorro de 1.200 €) y febrero de 2027, con sus importes. Diciembre empieza como el estándar."],
  ["pencil-simple","Ajustar cada mes","«Ajustar este mes» cambia los importes; añade líneas solo para ese mes (dentista, regalos…). El mes estándar se cambia aparte."],
  ["arrows-left-right","Cada gasto a su línea","Se asignan solos por nota y categoría. Al apuntar un gasto ves «Plan: Gasolina · 31,50 de 120 €» y puedes cambiarlo; Finapp recuerda tu elección. En el plan, cada movimiento tiene «Mover a…»."],
  ["warning","Fuera del plan","«Imprevistos del mes» resta de lo que te sobra; «Sale del ahorro» va aparte y no estropea el mes."]]},
 {v:"1.15",d:"20 dic 2026",it:[
  ["pencil-simple","La nota siempre a la vista","Con el teclado abierto, la ventana de añadir se ajusta al hueco que queda encima: ves lo que escribes y las sugerencias debajo."],
  ["scan-smiley","Face ID una sola vez","Si Face ID ya salió solo al abrir, tocar la pantalla no lo lanza otra vez. Solo hace falta tocar si lo cancelas."]]},
 {v:"1.14",d:"20 dic 2026",it:[
  ["calendar-blank","Calendario cuadrado","Siete columnas iguales en cualquier iPhone; los importes, sin céntimos desde 10 €, y el día de hoy marcado por dentro."],
  ["sparkle","Animaciones limpias","La rueda de Informes ya no se descoloca al desplegar: el número del centro cambia con un fundido y las categorías se abren en su sitio, sin que se repinte todo. Lo que se anima, se anima solo al llegar."],
  ["broom","Informes más ligero","Fuera «Buscar» (está la lupa arriba) y «Revisión con Claude», que pasa a Ajustes › Revisión con Claude › Enviar ahora."]]},
 {v:"1.13",d:"20 dic 2026",it:[
  ["chart-pie-slice","Un solo sitio para analizar","Todo el análisis está en Informes: elige Mes o Año, mira el resumen, en qué se va (rueda y grupos con su comparación), la evolución y tus mayores gastos. Transacciones queda para la lista y el calendario de cada día, con un acceso «Ver el informe»."],
  ["magic-wand","Sugerencias bajo la nota","Al escribir la nota, la parte de arriba se recoge y los movimientos parecidos salen justo debajo, a la vista con el teclado abierto."],
  ["hand-tap","Tacto más fino","El teclado numérico responde al apoyar el dedo, nada se selecciona por error al mantener pulsado y todo reacciona al tocar."],
  ["copy","Mantén pulsado un movimiento","Para editarlo, duplicarlo con fecha de hoy o eliminarlo."],
  ["arrow-bend-up-left","Desliza para volver","Desde el borde izquierdo, en Ajustes y en las subpantallas, como en el iPhone."]]},
 {v:"1.12",d:"20 dic 2026",it:[
  ["repeat","Recurrentes por familia","Agrupados por familia con su total al mes, y arriba lo que suman tus gastos fijos y tu inversión."],
  ["house-line","Familia «Hogar»","Hipoteca, comunidad, seguros, luz, agua, internet, tasas e impuestos y «Casa» (antes «Hogar»), todo junto."],
  ["car-profile","«Coche»","La compra del coche ya no es una categoría tan específica: se llama «Coche»."],
  ["briefcase","Negocios con su icono","Ya no comparte símbolo con Ocio."],
  ["magic-wand","Sugerencias al escribir","Al escribir la nota te propone movimientos parecidos; tócalo y se rellena todo."],
  ["chart-bar","Año a año","En Transacciones › Informe › Año, abajo ves tus años comparados (o los meses del año, si prefieres)."],
  ["scan-smiley","Face ID con un toque","En la pantalla de bloqueo, toca en cualquier sitio y salta Face ID."],
  ["hand","Pantallas firmes","Ajustes y las ventanas ya no se mueven al arrastrar el dedo."]]},
 {v:"1.11",d:"19 dic 2026",it:[
  ["hand-tap","Responde a la primera","Las filas, avisos y botones reaccionan al primer toque, y deslizar entre pantallas ya no se dispara por error al tocar."],
  ["plus-circle","Añadir, más limpio","Sugerencias en una línea, fecha legible («Hoy», «Ayer» u «Otro»), nota y «Con» ordenados, sin marcos raros y con el cursor en su sitio. Las cuentas ya se ven enteras."],
  ["lock-simple","PIN y Face ID","Ajustes › Bloqueo con PIN y Face ID."],
  ["repeat","Recurrentes de Money Lover","Supermercado, inversión, Spotify, luz, hipoteca, seguros, agua y comunidad, cada día 1 desde enero. Al importar de Money Lover se emparejan, no se duplican."],
  ["house-line","Casa ordenada","Luz, agua e internet pasan a Casa; Spotify a Ocio; el resto se llama «Seguros e impuestos». Vehículos se reparte y desaparece (revisa el aviso «Categorías» en Inicio)."],
  ["calculator","Balance correcto","En Transacciones el balance es ingresos − gastos; lo invertido sale aparte."],
  ["coffee","Detalles","Café para almuerzos y meriendas; las categorías principales de cada mes, en filas bajo la gráfica."]]},
 {v:"1.10",d:"18 dic 2026",it:[
  ["stack","La cuenta, en el centro","Arriba ves siempre qué cuenta estás mirando. Desliza su nombre para pasar de Todas a Openbank y Trade, Revolut o Indexa, o tócalo para elegirla. Transacciones e Informes comparten la cuenta elegida."],
  ["seal-check","Cabecera más limpia","Fuera los títulos (ya están en la barra de abajo): una F pequeña a la izquierda y la lupa y los ajustes a la derecha."],
  ["chart-bar","Informes que cuadran a la vista","Debajo de los grupos sale el total, que coincide con «Gastos», y para qué cuenta es."],
  ["airplane","Sin avisos repetidos","Ya no sale el aviso de modo avión al abrir; el estado está en Ajustes › Instalación."]]},
 {v:"1.9",d:"18 dic 2026",it:[
  ["arrows-out-line-vertical","Pantalla completa de verdad","La franja negra de abajo era un fallo de iOS 26 con las apps web. Finapp ahora llega hasta el borde inferior."],
  ["hand-swipe-right","Deslizar entre pantallas en todas partes","Sobre el calendario o la barra del mes cambias de mes; en el resto de la pantalla pasas a la siguiente pestaña."],
  ["chart-bar","Informes completos","Salen todas las categorías con gasto en el mes. En el mes en curso, las que pagas casi cada mes y aún no han llegado (como internet) aparecen como «Aún nada este mes». La media de cada grupo cuenta todas sus categorías. Nuevo selector Gastos / Ingresos."],
  ["list-bullets","Transacciones › Informe sin recortes","Dentro de un grupo se ven todas sus categorías, no solo las 7 primeras."],
  ["gear","Ajustes ordenados","Cada cosa en su apartado, y esta sección de Novedades."],
  ["eye-slash","Ocultar importes","Toca el ojo del Total en Inicio (o actívalo en Ajustes › Pantallas y privacidad) para difuminar tus saldos."],
  ["house","Pantalla al abrir","Elige si Finapp se abre en Inicio o en Transacciones."]]},
 {v:"1.8",d:"18 dic 2026",it:[
  ["plus-circle","Botón «Agregar transacción»","Sobre la barra; al bajar se encoge y se queda solo el +."],
  ["squares-four","Barra de 4 pestañas","Inicio, Transacciones, Informes y Presupuestos."],
  ["sparkle","Transiciones nuevas","Las ventanas alejan la pantalla de detrás, los desplegables aparecen con suavidad y los avisos entran y salen despacio."],
  ["wrench","1.8.1","Arreglado el error rojo al abrir Finapp por primera vez."]]},
 {v:"1.7",d:"17 dic 2026",it:[
  ["navigation-arrow","Barra flotante","Semitransparente, redondeada y más fina."],
  ["calendar-blank","Calendario en colores","Entradas en verde y salidas en rojo."],
  ["chart-pie-slice","Gasto por grupo","En Informes, cada grupo con su total y sus categorías desplegables."]]},
 {v:"1.6",d:"17 dic 2026",it:[
  ["palette","Colores de cuentas","Openbank, Revolut e Indexa se distinguen a la primera."],
  ["hand-swipe-right","Deslizar entre pantallas","Y animaciones más suaves y pausadas."],
  ["chart-donut","Anillo en Informes","Más fino y elegante."]]},
 {v:"1.5",d:"17 dic 2026",it:[
  ["broom","Ordenar categorías","Junta duplicadas y recoloca lo mal apuntado. Tus reglas se aplican también a lo que importes de Money Lover."]]},
 {v:"1.4",d:"16 dic 2026",it:[
  ["chart-line-up","Gráfica de Inicio","Con ejes, y el saldo de cada cuenta a final de mes."],
  ["wallet","Carteras ordenadas","Primero el día a día y al final la inversión."],
  ["seal-check","Logo e iconos","Logo de Finapp e iconos en vez de emojis."]]},
 {v:"1.0 – 1.3",d:"dic 2026",it:[
  ["device-mobile","Finapp como app web","Tus datos guardados solo en el móvil, copias, importación de Money Lover y revisión mensual con Claude."],
  ["airplane","Modo avión","Funciona sin conexión."],
  ["tree-structure","Categorías por grupos","Personas sugeridas, contactos y nueva pantalla de añadir."]]}];
function newsVer(){return NEWS[0].v;}
function newsBanner(){if(!TX.length||S.ui.newsSeen===newsVer())return "";return '<div class="rvb newsb" id="newsb">'+ICO("sparkle")+'<span><b>Novedades de la '+newsVer()+'</b><small>'+esc(NEWS[0].it.slice(0,3).map(function(x){return x[1];}).join(" · "))+'</small></span><b class="go2">Ver</b></div>';}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#newsb");if(t){setPage="novedades";window.__keepPg=true;_rv.set=null;go("set");}});
function screenInfo(){var st=!!(window.navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches));
  return {st:st,ih:window.innerHeight,sh:screen.height,ok:!st||window.innerHeight>=screen.height-2};}
// pedir un PIN nuevo dos veces (usa el teclado de la pantalla de bloqueo)
function askPin(done){window.FINLOCK.prompt("Elige un PIN de 4 cifras",function(p1){window.FINLOCK.prompt("Repítelo",function(p2){if(p1!==p2){toast("No coinciden. Vuelve a intentarlo",3000);return;}done(p1);},true);},true);}
function setAnim(c){var el=$("v-set");el.classList.remove("spin","spback");void el.offsetWidth;el.classList.add(c);$("main").scrollTop=0;}
function applyPriv(){document.body.classList.toggle("priv",!!S.ui.priv);}
function renderSet(){
  var $=function(id){return document.getElementById(id)||{};};   // en cada apartado solo existen sus botones
  var cnt={};TX.forEach(function(r){cnt[r.c]=(cnt[r.c]||0)+1;});
  var nML=TX.filter(function(r){return r.src==="ml";}).length,nEd=TX.filter(function(r){return r.edited;}).length;
  var bd=BK.lastBackup?Math.floor((Date.now()-Date.parse(BK.lastBackup))/864e5):null;
  var T={datos:"Copias y restauración",ml:"Money Lover",revision:"Revisión con Claude",cuentas:"Cuentas",categorias:"Categorías",recurrentes:"Recurrentes",personas:"Personas",pantallas:"Pantallas y privacidad",seguridad:"PIN y Face ID",novedades:"Novedades",instalacion:"Instalación"};
  var pg=T[setPage]?setPage:null,x="";
  if(!pg){
    var si=screenInfo(),nRec=S.recurring.filter(function(r){return r.active;}).length,nCat=S.cats.filter(function(c){return !c.hidden;}).length;
    function row(k,ico,col,sub,badge){return '<div class="set" data-pg="'+k+'">'+tile(ico,col||ACC)+'<div class="nm">'+T[k]+(sub?'<small>'+sub+'</small>':'')+'</div>'+(badge||'')+'<div class="go">›</div></div>';}
    x='<div class="hdr"><button class="backb" id="setBack">'+ICO("caret-down")+'</button><h1>Ajustes</h1></div><div class="brandcard"><img src="logo-f.png" alt=""><div><b>Fin<span>app</span></b><small>Versión '+(BOOT.meta.version||"")+' · '+TX.length+' movimientos · tus datos solo en este móvil</small></div></div>'+oldInstallCard();
    x+='<div class="sgl">Tus datos</div><div class="card mn">'+row("datos",bd!=null&&bd<8?"check-circle":"warning",bd!=null&&bd<8?ACC:"#F2C94C",bd==null?"Aún no has hecho ninguna copia":"Última copia: "+(bd===0?"hoy":"hace "+bd+" día"+(bd===1?"":"s")))+row("ml","download-simple",null,BOOT.meta.importado?"Última importación: "+esc(BOOT.meta.importado):"Importar tu historial")+row("revision","paper-plane-tilt",null,S.ui.reviewOff?"Aviso desactivado":(S.ui.lastReview?"Último mes enviado: "+monthLabel(S.ui.lastReview):"Aviso el día 1 de cada mes"))+'</div>';
    x+='<div class="sgl">Organizar</div><div class="card mn">'+row("cuentas","wallet",null,S.wallets.filter(function(w){return !w.hidden;}).length+" cuentas")+row("categorias","tag",null,nCat+" categorías"+((S.ui.catRules||[]).length?" · "+S.ui.catRules.length+" reglas":""))+row("recurrentes","repeat",null,S.recurring.length?nRec+" activo"+(nRec===1?"":"s"):"Ninguno todavía")+row("personas","users",null,S.people.length?esc(S.people.slice(0,3).join(", "))+(S.people.length>3?"…":""):"Ninguna todavía")+'</div>';
    var LK=window.LOCK||null;
    x+='<div class="sgl">Preferencias</div><div class="card mn">'+row("seguridad","lock-simple",null,LK?("Activado"+(LK.cred?" · Face ID":"")):"Desactivado")+row("pantallas","paint-brush",null,"Calendario, pantalla al abrir, ocultar importes")+'</div>';
    x+='<div class="sgl">Finapp</div><div class="card mn">'+row("novedades","sparkle",null,"Qué hay de nuevo en la "+newsVer(),S.ui.newsSeen!==newsVer()?'<span class="nbadge">Nuevo</span>':'')+row("instalacion","device-mobile",null,(window.OFFLINE_READY?"Lista sin internet":"Preparando modo avión…")+(si.st?(si.ok?" · pantalla completa ✓":" · revisar pantalla"):""))+'</div>';
    x+='<div class="sub ctr">Finapp '+(BOOT.meta.version||"")+' · hecha a tu medida · sin cuentas ni servidores</div>';
  } else {
    x='<div class="hdr sph"><button class="backb lft" id="setBack">'+ICO("caret-down")+'<span>Ajustes</span></button><h1>'+T[pg]+'</h1></div>';
    if(pg==="datos"){
  x+='<div class="card"><h2>Tus datos y copias</h2>';
  x+='<div class="set">'+tile("device-mobile",ACC)+'<div class="nm">Guardado en este móvil'+(BK.when?' · '+esc(BK.when):'')+'<small>Cada cambio se guarda al instante, también sin conexión. Nada sale del móvil salvo las copias que tú hagas. Si borras el icono de Finapp, se borran estos datos: por eso las copias.</small></div></div>';
  x+='<div class="set" id="bak">'+(bd!=null&&bd<8?tile("check-circle",ACC):tile("warning","#F2C94C"))+'<div class="nm">Hacer copia ahora<small>'+(bd==null?"Aún no has hecho ninguna":"Última: "+(bd===0?"hoy":"hace "+bd+" día"+(bd===1?"":"s")))+' · Guarda finanzas.json y Finanzas.csv donde elijas: Archivos, iCloud Drive, Google Drive…</small></div><div class="go">›</div></div>';
  x+='<div class="set">'+tile("alarm",ACC)+'<div class="nm">Recordarme hacer copia</div></div><div class="seg sm">'+[[7,"Cada semana"],[14,"Cada 2 semanas"],[0,"Nunca"]].map(function(o){return '<button data-bd="'+o[0]+'" class="'+((S.ui.bakDays==null?7:S.ui.bakDays)===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>';
  x+='<div class="set" id="restore">'+tile("arrow-counter-clockwise",ACC)+'<div class="nm">Restaurar una copia<small>Elige un finanzas.json: de Finapp o de la versión de Scriptable (Archivos › Finanzas)</small></div><div class="go">›</div></div></div>';
    }else if(pg==="ml"){
      x+='<div class="sub">'+(BOOT.meta.importado?"Última importación de Money Lover: "+BOOT.meta.importado:"Sin importar todavía")+'</div>';
  x+='<div class="card"><h2>Money Lover (transición)</h2><div class="set" id="impML">'+tile("download-simple",ACC)+'<div class="nm">Importar CSV de Money Lover<small>En Money Lover: Exportar a CSV y guárdalo en Archivos; aquí lo eliges. Lo que ya tienes, lo que apuntaste también aquí y lo que ajustaste no se duplica ni se pierde. Si exportas solo unas fechas, lo de fuera no se toca. Al terminar verás el resumen y si cuadra cada cuenta.</small></div><div class="go">›</div></div>'+(BOOT.meta.lastImport?'<div class="set" id="lastImp">'+tile("receipt",ACC)+'<div class="nm">Resumen y cuadre de la última importación<small>'+esc(BOOT.meta.lastImport.when)+'</small></div><div class="go">›</div></div>':'')+'<div class="set">'+tile("lock",ACC)+'<div class="nm">Tus datos<small>'+TX.length+' movimientos: '+nML+' traídos de Money Lover ('+nEd+' editados aquí) y '+(TX.length-nML)+' apuntados en la app.</small></div></div></div>';
    }else if(pg==="revision"){
  x+='<div class="card"><h2>Revisión mensual con Claude</h2><div class="set">'+tile("chart-bar",ACC)+'<div class="nm">Aviso al cerrar el mes<small>El día 1 te aparece en Inicio un botón para enviarme el mes. '+(S.ui.lastReview?'Último enviado: '+monthLabel(S.ui.lastReview):'Aún no has enviado ninguno')+'</small></div><input type="checkbox" class="sw" id="rvOn"'+(S.ui.reviewOff?"":" checked")+'></div></div>'+
    '<div class="card"><h2>Enviar ahora</h2><div class="sub" style="margin:0 0 10px">Se abre el menú de compartir: elige la app de Claude y envíalo a este proyecto. Van el resumen y tu historial completo (Finanzas.csv).</div>'+
    [["mensual","Mes pasado",monthLabel(addMonths(ymOf(today()),-1))],["mensual-cur","Este mes, hasta hoy",monthLabel(ymOf(today()))],["trimestral","Último trimestre","3 meses"],["anual","Año","Todo "+today().slice(0,4)]].map(function(o){return '<div class="set" data-rvs="'+o[0]+'">'+tile(o[0]==="anual"?"calendar-blank":"paper-plane-tilt",ACC)+'<div class="nm">'+o[1]+'<small>'+o[2]+'</small></div><div class="go">›</div></div>';}).join("")+'</div>';
    }else if(pg==="pantallas"){
  x+='<div class="card"><h2>Pantallas</h2><div class="set">'+tile("calendar-blank",ACC)+'<div class="nm">Calendario en Transacciones<small>Plegado = solo una flecha para abrirlo</small></div></div><div class="seg sm">'+[["open","Abierto"],["closed","Plegado"],["hidden","Oculto"]].map(function(o){return '<button data-ui-cal="'+o[0]+'" class="'+(S.ui.cal===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>'+
    '<div class="set">'+tile("house",ACC)+'<div class="nm">Al abrir Finapp, mostrar</div></div><div class="seg sm">'+[["home","Inicio"],["tx","Transacciones"]].map(function(o){return '<button data-ui-st="'+o[0]+'" class="'+((S.ui.start||"home")===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>'+
    '<div class="set">'+tile("eye-slash",ACC)+'<div class="nm">Ocultar importes<small>Difumina el total, los saldos y la gráfica de Inicio. También puedes tocar el ojo junto al Total.</small></div><input type="checkbox" class="sw" id="privOn"'+(S.ui.priv?" checked":"")+'></div></div>';
    }else if(pg==="cuentas"){
  x+='<div class="card"><h2>Cuentas</h2>'+S.wallets.map(function(w,i){return '<div class="set" data-wi="'+i+'">'+walIco(w)+'<div class="nm">'+esc(w.name)+'<small>'+eur(balance(w.name))+(w.hidden?" · oculta":"")+(w.inv?" · inversión":"")+(!w.inTotal?" · fuera del total":"")+'</small></div><div class="go">›</div></div>';}).join("")+'<button class="more" id="addW">+ Nueva cuenta</button></div>';
    }else if(pg==="categorias"){
  var g=S.cats.filter(function(c){return c.type===setCatType;}).sort(function(a,b){return (cnt[b.name]||0)-(cnt[a.name]||0);});
  x+='<div class="card"><h2>Categorías</h2><div class="set" id="catFix">'+tile("broom",ACC)+'<div class="nm">Ordenar categorías duplicadas<small>Junta las que son lo mismo y recoloca lo que está mal apuntado</small></div><div class="go">›</div></div>'+catRulesCard()+'<div class="seg"><button data-ct="gasto" class="'+(setCatType==="gasto"?"on":"")+'">Gastos</button><button data-ct="ingreso" class="'+(setCatType==="ingreso"?"on":"")+'">Ingresos</button></div>'+GROUP_DEF.filter(function(gr){return g.some(function(c){return catGroup(c.name)===gr.k;});}).map(function(gr){return '<div class="sgh">'+groupTile(gr.k)+'<b>'+esc(gr.n)+'</b></div>'+g.filter(function(c){return catGroup(c.name)===gr.k;}).map(function(c){return '<div class="set sub2" data-cat="'+esc(c.name)+'">'+catIco(c.name)+'<div class="nm">'+esc(c.name)+'<small>'+(cnt[c.name]||0)+' movimientos'+(c.hidden?" · oculta":"")+'</small></div><div class="go">›</div></div>';}).join("");}).join("")+'<button class="more" id="addC">+ Nueva categoría</button></div>';
    }else if(pg==="recurrentes"){
      x+=recByFamily();
    }else if(pg==="personas"){
  x+='<div class="card"><h2>Personas</h2><div class="pp">'+S.people.map(function(p,i){return '<button data-pi="'+i+'">'+esc(p)+' ✕</button>';}).join("")+'</div><div class="row2" style="margin-top:10px"><input id="newP" placeholder="Nombre (p. ej. Lau)"><button class="btn" style="margin:0;flex:0 0 90px" id="addP">Añadir</button></div><button class="more" id="contP">Elegir de mis contactos</button><div class="sub" style="margin:6px 0 0">En iPhone: en Contactos abre a la persona › Compartir contacto › Guardar en Archivos, y aquí eliges ese archivo. Solo se guarda el nombre.</div></div>';
    }else if(pg==="seguridad"){
      var L2=window.LOCK||null,AF=[[0,"Al momento"],[60,"Tras 1 minuto"],[300,"Tras 5 minutos"]];
      x+='<div class="card"><div class="set">'+tile("lock-simple",ACC)+'<div class="nm">Pedir PIN al abrir<small>4 cifras. Tus cifras no se ven hasta desbloquear.</small></div><input type="checkbox" class="sw" id="lkOn"'+(L2?" checked":"")+'></div>';
      if(L2){
        x+='<div class="set">'+tile("scan-smiley",ACC)+'<div class="nm">Desbloquear con Face ID<small>'+(window.PublicKeyCredential?'El iPhone te pedirá crear una «llave de acceso» para Finapp: es lo que usa Face ID.':'Este navegador no permite Face ID.')+'</small></div><input type="checkbox" class="sw" id="lkFace"'+(L2.cred?" checked":"")+(window.PublicKeyCredential?"":" disabled")+'></div>';
        x+='<div class="set">'+tile("timer",ACC)+'<div class="nm">Volver a pedirlo al salir de Finapp</div></div><div class="seg sm">'+AF.map(function(o){return '<button data-lka="'+o[0]+'" class="'+((L2.after||0)===o[0]?"on":"")+'">'+o[1]+'</button>';}).join("")+'</div>';
        x+='<button class="btn sec" id="lkChg">Cambiar PIN</button>';
      }
      x+='</div><div class="sub" style="margin:4px 4px 0">El PIN se guarda solo en este iPhone y no va en las copias. Si lo olvidas, con Face ID puedes entrar y cambiarlo. Sin Face ID, tendrías que borrar Finapp y traer tu última copia, así que conviene tener copias recientes.</div>';
    }else if(pg==="novedades"){
      x+=NEWS.map(function(n,i){return '<div class="card news'+(i===0?" first":"")+'"><div class="nwh"><b>Versión '+n.v+'</b><small>'+n.d+'</small></div>'+n.it.map(function(t){return '<div class="set">'+tile(t[0],ACC)+'<div class="nm">'+esc(t[1])+'<small>'+esc(t[2])+'</small></div></div>';}).join("")+'</div>';}).join("");
      if(S.ui.newsSeen!==newsVer()){S.ui.newsSeen=newsVer();commit([],[],true,true);}
    }else if(pg==="instalacion"){
      var si2=screenInfo();
      x+='<div class="card">';
  x+='<div class="set">'+tile("airplane",ACC)+'<div class="nm">Uso sin internet<small>'+(window.OFFLINE_READY?'<span class="pos">Lista ✓</span> Funciona en modo avión.':'Preparando… abre la app una vez con conexión y espera unos segundos.')+'</small></div></div>';
      x+='<div class="set">'+tile(si2.ok?"check-circle":"warning",si2.ok?ACC:"#F2C94C")+'<div class="nm">Pantalla completa<small>'+(!si2.st?'Estás en el navegador. Para usar Finapp como app: Safari › Compartir › Añadir a pantalla de inicio.':si2.ok?'<span class="pos">Correcta ✓</span> Finapp ocupa toda la pantalla ('+si2.ih+' de '+si2.sh+' puntos).':'Finapp ocupa '+si2.ih+' de '+si2.sh+' puntos. Cierra Finapp del todo (desliza hacia arriba en el selector de apps) y vuelve a abrirla. Si sigue igual, mándame una captura de esta pantalla.')+'</small></div></div>';
      x+='<div class="set">'+tile("shield-check",ACC)+'<div class="nm">Tus datos son solo tuyos<small>Finapp no tiene cuentas ni servidores: todo se guarda en este iPhone. Solo sale lo que tú compartes (copias y la revisión con Claude).</small></div></div></div>';
    }
  }
  var h=x;
  $("v-set").innerHTML=h;
  $("setBack").onclick=function(){if(setPage){setPage=null;renderSet();setAnim("spback");}else go(prevView||"home");};
  each("#v-set [data-pg]",function(el){el.onclick=function(){setPage=el.dataset.pg;renderSet();setAnim("spin");};});
  each("#v-set [data-ui-st]",function(b){b.onclick=function(){S.ui.start=b.dataset.uiSt;commit([],[],true,true);renderSet();};});
  each("#v-set [data-rvs]",function(b){b.onclick=function(){var k=b.dataset.rvs,cur=ymOf(today());if(k==="mensual")sendReview("mensual",addMonths(cur,-1));else if(k==="mensual-cur")sendReview("mensual",cur);else if(k==="trimestral")sendReview("trimestral",addMonths(cur,-1));else sendReview("anual",cur);};});
  $("lkOn").onchange=function(){var el=this;if(el.checked){el.checked=false;askPin(function(pin){window.FINLOCK.setPin(pin,null,function(){renderSet();toast("Bloqueo activado ✓");});});}
    else{window.FINLOCK.verify("Para quitar el bloqueo, introduce tu PIN",function(){window.FINLOCK.save(null,function(){renderSet();toast("Bloqueo quitado");});});el.checked=true;}};
  $("lkFace").onchange=function(){var el=this;if(el.checked){el.checked=false;window.FINLOCK.faceCreate(function(ok,msg){renderSet();toast(ok?"Face ID activado ✓":(msg||"No se pudo activar Face ID"),3500);});}
    else{var L3=window.LOCK;L3.cred=null;window.FINLOCK.save(L3,function(){renderSet();});}};
  each("#v-set [data-lka]",function(b){b.onclick=function(){var L3=window.LOCK;L3.after=+b.dataset.lka;window.FINLOCK.save(L3,function(){renderSet();});};});
  $("lkChg").onclick=function(){window.FINLOCK.verify("Introduce tu PIN actual",function(){askPin(function(pin){window.FINLOCK.setPin(pin,window.LOCK,function(){toast("PIN cambiado ✓");});});});};
  $("privOn").onchange=function(){S.ui.priv=this.checked;applyPriv();commit([],[],true,true);};
  each("#v-set [data-wi]",function(el){el.onclick=function(){editWallet(+el.dataset.wi);};});
  each("#v-set [data-ct]",function(el){el.onclick=function(){setCatType=el.dataset.ct;renderSet();};});
  each("#v-set [data-cat]",function(el){el.onclick=function(){editCat(el.dataset.cat);};});
  each("#v-set [data-ri]",function(el){el.onclick=function(){editRec(+el.dataset.ri);};});
  each("#v-set [data-pi]",function(el){el.onclick=function(){twoTap(el,"¿Quitar "+esc(S.people[+el.dataset.pi])+"?",function(){S.people.splice(+el.dataset.pi,1);commit([],[],true);renderSet();});};});
  $("contP").onclick=function(){pickContacts(function(names){names.forEach(function(v){if(S.people.indexOf(v)<0)S.people.push(v);});commit([],[],true);renderSet();});};
  $("addP").onclick=function(){var v=$("newP").value.trim();if(v&&S.people.indexOf(v)<0){S.people.push(v);commit([],[],true);renderSet();}};
  each("#v-set [data-cl]",function(b){b.onclick=function(){S.cloud=b.dataset.cl;S.icloud=S.cloud==="siempre";commit([],[],true);renderSet();};});
  if($("cloudNow"))$("cloudNow").onclick=function(){var s=++seq;waiting[s]=setTimeout(function(){delete waiting[s];toast("⚠️ No se ha podido copiar");},8000);send({op:"cloudNow",seq:s});};
  $("addW").onclick=function(){editWallet(-1);};$("addC").onclick=function(){editCat(null);};$("addR").onclick=function(){editRec(-1);};
  $("impML").onclick=function(){send({op:"import"});};
  $("bak").onclick=function(){send({op:"backup"});};
  $("rvOn").onchange=function(){S.ui.reviewOff=!this.checked;commit([],[],true,true);};
  if($("catFix"))$("catFix").onclick=openCatFix;
  each("#v-set [data-rof]",function(b){b.onclick=function(){S.ui.catRules=(S.ui.catRules||[]).filter(function(x){return x!==b.dataset.rof;});commit([],[],true,true);renderSet();toast("Regla quitada");};});
  $("restore").onclick=function(){send({op:"restore"});};
  each("#v-set [data-bd]",function(b){b.onclick=function(){S.ui.bakDays=+b.dataset.bd;commit([],[],true,true);renderSet();};});
  if($("lastImp"))$("lastImp").onclick=openImport;
  each("#v-set [data-ui-cal]",function(b){b.onclick=function(){S.ui.cal=b.dataset.uiCal;commit([],[],true,true);renderSet();};});
  each("#v-set [data-ui-tv]",function(b){b.onclick=function(){S.ui.txView=b.dataset.uiTv;tx.view=S.ui.txView;commit([],[],true,true);renderSet();};});
}

function backupBanner(){
  var days=S.ui.bakDays==null?7:S.ui.bakDays;if(!days||!TX.length)return "";
  var bd=BK.lastBackup?Math.floor((Date.now()-Date.parse(BK.lastBackup))/864e5):null;
  if(bd!=null&&bd<days)return "";
  return '<div class="bkb" id="bkb"><span>'+ICO("floppy-disk")+' '+(bd==null?"Aún no has hecho ninguna copia de tus datos":"Hace "+bd+" días de tu última copia")+'</span><b>Hacer copia</b></div>';
}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#bkb");if(t)send({op:"backup"});});
function scrollTop0(){var m=$("main");if(m)m.scrollTop=0;else window.scrollTo(0,0);}
// ---------- Gestos ----------
var EASE="cubic-bezier(.22,1,.36,1)",TABS=["home","tx","an","bud"];
function pcont(id){return document.querySelector("#"+id+" .pcont")||$(id);}
// "Pasar página": lo de ahora sale hacia un lado y lo nuevo entra suave desde el otro
function pageTurn(k,id,apply,fromX){
  var el=pcont(id);if(el._turn){el.style.transition="";el.style.transform="";el.style.opacity="";return;}el._turn=1;
  el.style.transition="transform .17s cubic-bezier(.4,0,1,1),opacity .17s";el.style.transform="translateX("+(k>0?-34:34)+"%)";el.style.opacity="0";
  setTimeout(function(){
    apply();var nw=pcont(id);
    nw.style.transition="none";nw.style.transform="translateX("+(k>0?30:-30)+"%)";nw.style.opacity="0";void nw.offsetWidth;
    nw.style.transition="transform .42s "+EASE+",opacity .3s ease-out";nw.style.transform="";nw.style.opacity="";
    setTimeout(function(){nw.style.transition="";el._turn=0;},440);
  },170);
}
function turnTx(k){pageTurn(k,"v-tx",function(){shift(k);});}
function turnAn(k){pageTurn(k,"v-an",function(){if(an.mode==="año")an.y=String(+an.y+k);else an.ym=addMonths(an.ym,k);an.all=false;an.cat=null;an.grp=null;renderAn();});}
function turnBud(k){if(k<0&&!plan.edit&&S.plan&&(plan.tab==="tab"?plan.from:bud.ym)<=plNow()){var pc=pcont("v-bud");if(pc){pc.style.transition="";pc.style.transform="";pc.style.opacity="";}return;}if(plan.tab==="tab"&&!plan.edit){xTurn(k);return;}xClose();pageTurn(k,"v-bud",function(){bud.ym=addMonths(bud.ym,k);renderBud();});}
(function(){
  // deslizar con el dedo: el contenido sigue al dedo y, al soltar, pasa de mes o vuelve a su sitio
  var sx=0,sy=0,tg=null,lock=null,el=null,dx=0;
  document.addEventListener("touchstart",function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY;tg=e.target;lock=null;dx=0;el=null;},{passive:true});
  document.addEventListener("touchmove",function(e){
    if(!tg||document.querySelector("#sheet.on")||TABS.indexOf(current)<0)return;
    var t=e.touches[0],ddx=t.clientX-sx,ddy=t.clientY-sy;
    if(lock===null){if(Math.abs(ddx)<14&&Math.abs(ddy)<14)return;
      if(Math.abs(ddx)<=Math.abs(ddy)*1.6||tg.closest(".chips,.chw,.sugs,input,.tabbar,.wsel")){lock="v";return;}
      lock=(current!=="home"&&tg.closest(".navr,.calw,.kpis"))?"h":"tab";if(current==="bud"&&ddx>0&&bud.ym<=plNow())lock="tab";if(tg.closest(".xt")&&!(ddx>0&&plan.from<=plNow()))lock="x";
      if(lock==="x")return;el=lock==="h"?pcont("v-"+current):$("v-"+current);if(el._turn){lock="v";return;}el.style.transition="none";}
    if(lock==="x"){dx=ddx;xDrag(dx);el=null;return;}
    if(lock==="tab"){dx=ddx;var ord=TABS,ix=ord.indexOf(current),edge=(dx>0&&ix===0)||(dx<0&&ix===ord.length-1);el.style.transform="translateX("+(edge?dx*0.18:dx*0.45)+"px)";el.style.opacity=String(1-Math.min(0.5,Math.abs(dx)/600));return;}
    if(lock!=="h")return;
    dx=ddx;el.style.transform="translateX("+(dx*0.55)+"px)";el.style.opacity=String(1-Math.min(0.45,Math.abs(dx)/700));
  },{passive:true});
  document.addEventListener("touchend",function(){
    if(lock==="tab"&&el){lock=null;var ix=TABS.indexOf(current),nx=dx<0?ix+1:ix-1;
      if(Math.abs(dx)>70&&nx>=0&&nx<TABS.length){var cur=el;cur.style.transition="transform .22s cubic-bezier(.4,0,1,1),opacity .22s";cur.style.transform="translateX("+(dx<0?-60:60)+"px)";cur.style.opacity="0";
        setTimeout(function(){cur.style.transition="";cur.style.transform="";cur.style.opacity="";go(TABS[nx]);},200);}
      else{el.style.transition="transform .45s "+EASE+",opacity .35s";el.style.transform="";el.style.opacity="";var e2=el;setTimeout(function(){e2.style.transition="";},460);}
      return;}
    if(lock==="x"){lock=null;if(Math.abs(dx)>45)xTurn(dx<0?1:-1);else xDrag(0,true);return;}
    if(lock!=="h"||!el)return;lock=null;
    if(Math.abs(dx)>60){var k=dx<0?1:-1;({tx:turnTx,an:turnAn,bud:turnBud})[current](k);}
    else{el.style.transition="transform .38s "+EASE+",opacity .3s";el.style.transform="";el.style.opacity="";setTimeout(function(){el.style.transition="";},400);}
  },{passive:true});
  document.addEventListener("touchcancel",function(){if(lock==="x"){lock=null;xDrag(0,true);return;}if(!el||!lock)return;var e2=el;lock=null;e2.style.transition="transform .35s "+EASE+",opacity .3s";e2.style.transform="";e2.style.opacity="";setTimeout(function(){e2.style.transition="";},380);},{passive:true});
  // arrastrar la ventana hacia abajo para cerrarla
  var dy0=null,cur=0,sh=null;
  document.addEventListener("touchstart",function(e){var h=e.target.closest&&e.target.closest("#sheet .grab,#sheet .hd");if(!h||e.target.closest("button"))return;sh=$("sheet");dy0=e.touches[0].clientY;cur=0;sh.style.transition="none";},{passive:true});
  document.addEventListener("touchmove",function(e){if(dy0==null)return;cur=Math.max(0,e.touches[0].clientY-dy0);sh.style.transform="translateY("+cur+"px)";},{passive:true});
  document.addEventListener("touchend",function(){if(dy0==null)return;dy0=null;sh.style.transition="";
    if(cur>110){sh.style.transform="translateY(105%)";setTimeout(function(){sh.style.transform="";closeSheet();},260);}else sh.style.transform="";},{passive:true});
})();
// ---------- Hojas ----------
function openSheet(title,html,onSave){
  var sh=$("sheet");sh.classList.remove("full");sh.classList.remove("addsh");document.body.classList.add("lock");
  sh.innerHTML='<div class="grab"></div><div class="hd"><button id="shX">Cancelar</button><b>'+title+'</b><button id="shOk" style="font-weight:600">Guardar</button></div>'+html;
  showShade();requestAnimationFrame(function(){sh.classList.add("on");});
  $("shX").onclick=closeSheet;$("shade").onclick=closeSheet;
  $("shOk").onclick=function(){if(onSave()!==false)closeSheet();};
}
function openPanel(title,html){if($("snk"))$("snk").classList.remove("on");
  var sh=$("sheet");sh.classList.remove("full");sh.classList.remove("addsh");document.body.classList.add("lock");
  sh.innerHTML='<div class="grab"></div><div class="hd"><span style="width:60px"></span><b>'+title+'</b><button id="shX" style="font-weight:600">Cerrar</button></div>'+html;
  showShade();requestAnimationFrame(function(){sh.classList.add("on");});
  $("shX").onclick=closeSheet;$("shade").onclick=closeSheet;
}
function showShade(){var sd=$("shade");clearTimeout(sd._t);sd.classList.remove("out");sd.style.display="block";document.body.classList.add("sheeton");}
function closeSheet(){var sh=$("sheet"),sd=$("shade");sh.classList.remove("on","subon");sd.classList.add("out");document.body.classList.remove("lock","sheeton");
  clearTimeout(sd._t);sd._t=setTimeout(function(){if(!sh.classList.contains("on")){sd.style.display="none";sd.classList.remove("out");sh.classList.remove("addsh");}},460);
  if(window.__pendingReload)setTimeout(function(){location.reload();},480);}
function walletOptions(sel){return S.wallets.filter(function(w){return !w.hidden||w.name===sel;}).map(function(w){return '<option'+(w.name===sel?" selected":"")+'>'+esc(w.name)+'</option>';}).join("");}
function parseEur(v){return parseFloat(String(v||"").replace(/\s|€/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));}

// --- Añadir / editar cualquier movimiento ---
var form=null;
// =================== GRUPOS DE CATEGORÍAS (árbol) ===================
var GROUP_DEF=[
 {k:"comida",n:"Comida y bebida",ico:"fork-knife",t:"gasto"},
 {k:"coche",n:"Coche y transporte",ico:"car-profile",t:"gasto"},
 {k:"casa",n:"Hogar",ico:"house-line",t:"gasto"},
 {k:"facturas",n:"Seguros e impuestos",ico:"shield-check",t:"gasto"},
 {k:"ocio",n:"Ocio y viajes",ico:"ticket",t:"gasto"},
 {k:"compras",n:"Compras y regalos",ico:"shopping-bag",t:"gasto"},
 {k:"salud",n:"Salud y cuidado",ico:"heartbeat",t:"gasto"},
 {k:"personal",n:"Formación y personal",ico:"graduation-cap",t:"gasto"},
 {k:"dinero",n:"Ahorro e inversión",ico:"trend-up",t:"gasto"},
 {k:"otros",n:"Otros gastos",ico:"dots-three-circle",t:"gasto"},
 {k:"trabajo",n:"Trabajo",ico:"briefcase",t:"ingreso"},
 {k:"ingresos",n:"Otros ingresos",ico:"hand-coins",t:"ingreso"}];
GROUPS.trabajo="#22C55E";GROUPS.ingresos="#A3E635";
function groupLook(k){for(var i=0;i<GROUP_DEF.length;i++)if(GROUP_DEF[i].k===k)return {k:k,n:GROUP_DEF[i].n,ico:GROUP_DEF[i].ico,col:GROUPS[k]||GROUPS.otros,t:GROUP_DEF[i].t};return {k:"otros",n:"Otros",ico:"dots-three-circle",col:GROUPS.otros,t:"gasto"};}
function groupTile(k){var g=groupLook(k);return tile(g.ico,g.col);}
function catGroup(name){
  var c=catObj(name);if(c.g)return c.g;
  catLook(name);var fam=(_cm[name]||[])[2]||"otros",l=String(name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  if(c.type==="ingreso")return /salario|nomina|extra|bonus|paga/.test(l)?"trabajo":"ingresos";
  return fam==="ingresos"?"otros":fam;
}

// =================== TECLADO PROPIO PARA IMPORTES ===================
function fmtIn(v){return (Math.round(v*100)/100).toFixed(2).replace(".",",").replace(/,00$/,"");}
function evalExpr(s){
  var t=String(s||"").replace(/−/g,"-").match(/[+-]?[^+-]+/g)||[],sum=0,ok=false;
  t.forEach(function(p){var v=parseFloat(p.replace(",","."));if(!isNaN(v)){sum+=v;ok=true;}});
  return ok?Math.round(sum*100)/100:0;
}
function keypadHTML(){
  var K=[["1","2","3","del"],["4","5","6","+"],["7","8","9","−"],[",","0","00","ok"]];
  return K.map(function(r){return r.map(function(k){
    var lab=k==="del"?ICO("backspace"):k==="ok"?ICO("check"):k;
    return '<button data-k="'+k+'" class="'+(k==="ok"?"kok":/[+−]/.test(k)?"kop":k==="del"?"kdel":"")+'">'+lab+'</button>';}).join("");}).join("");
}

// =================== PERSONAS: sugerencias ===================
function peopleSuggest(cat,n){
  var since=iso(new Date(Date.now()-120*864e5)),sc={};
  ALL().forEach(function(r){if(r.f<since||!r.p||!r.p.length)return;var age=(Date.now()-new Date(r.f+"T12:00:00"))/864e5;
    r.p.forEach(function(p){sc[p]=(sc[p]||0)+1/(1+age/30)+(cat&&r.c===cat?1.5:0);});});
  S.people.forEach(function(p){if(sc[p]==null)sc[p]=0;});
  return Object.keys(sc).sort(function(a,b){return sc[b]-sc[a];}).slice(0,n||5);
}

// =================== AÑADIR / EDITAR MOVIMIENTO ===================
function openAdd(e){
  var isML=e&&e.src==="ml",lockType=isML&&!(e.t==="gasto"||e.t==="ingreso");
  form={type:e?(e.link?"transferencia":e.a<0?"gasto":"ingreso"):"gasto",c:e?e.c:null,p:e?(e.p||[]).slice():[]};
  if(e&&S.plan&&plMoved(e))form.plNext=true;
  var defW=(e&&e.w)||(S.wallets.filter(function(w){return !w.hidden&&!w.inv;})[0]||{}).name;
  var other=e&&e.link?TX.filter(function(x){return x.link===e.link&&x.id!==e.id;})[0]:null;
  var from=e&&e.link?(e.a<0?e.w:other&&other.w):defW,to=e&&e.link?(e.a<0?other&&other.w:e.w):null;
  var expr=e?fmtIn(Math.abs(e.a)):"",autoAmt=false,sugs=[],notes=[];
  var h='<div class="fbody" id="fBody">';
  if(lockType)h+='<div class="sub" style="text-align:center;margin:2px 0 6px">Tipo: <b>'+e.t+'</b>'+(e.t==="interna"?" (entre tus cuentas, no cuenta como gasto)":"")+'</div>';
  else h+='<div class="seg" id="fType">'+(isML?["gasto","ingreso"]:["gasto","ingreso","transferencia"]).map(function(t){return '<button data-t="'+t+'" class="'+(form.type===t?"on":"")+'">'+t[0].toUpperCase()+t.slice(1)+'</button>';}).join("")+'</div>';
  h+='<div class="amtbox" id="amtBox"><div class="amtv" id="amtV"></div><div class="amte" id="amtE"></div></div><input type="hidden" id="fA">';
  if(!e)h+='<div id="fSug"></div>';
  h+='<div class="frows">';
  h+='<button class="frow" id="rCat"></button><div id="fNotes"></div>';
  h+='<div class="frow plrow" id="rPL"></div><button class="frow" id="rW"></button><button class="frow" id="rW2"></button>';
  h+='<div class="frow" id="rD">'+tile("calendar-blank",GROUPS.personal)+'<div class="fl">Fecha</div><div class="dchips"><button data-d="0">Hoy</button><button data-d="1">Ayer</button><label class="dpick" id="dPick">'+ICO("calendar-blank")+'<span id="dLbl">Otro</span><input type="date" id="fD" value="'+(e?e.f:today())+'"></label></div></div>';
  h+='<label class="frow" id="rN">'+tile("pencil-simple",GROUPS.facturas)+'<div class="fl">Nota</div><input id="fN" placeholder="Añade una nota" autocomplete="off" autocorrect="off" enterkeyhint="done" value="'+esc(e?e.n:"")+'"></label><div id="fNS"></div>';
  h+='<div class="frow pplrow" id="rP"></div>';
  h+='</div><select id="fW" class="hid">'+walletOptions(from)+'</select><select id="fW2" class="hid">'+walletOptions(to)+'</select>';
  if(isML)h+='<div class="sub" style="margin-top:14px">Traído de Money Lover'+(e.edited?" y editado aquí":"")+'. Puedes ajustarlo; no se borra porque ocurrió. Si lo editas, en las próximas importaciones se respeta tu versión.'+(e.edited&&e.ml?'<br>Original: '+esc(e.ml.c)+' · '+eur(e.ml.a)+' · '+e.ml.f.split("-").reverse().join("/")+'</div><button class="btn sec" id="fRestore">Volver al original de Money Lover</button>':'</div>');
  else if(e)h+='<button class="btn danger" id="fDel">Eliminar movimiento</button>';
  h+='<div style="height:14px"></div></div><div class="kp" id="kp">'+keypadHTML()+'</div><div class="subpg" id="subpg"></div>';
  openSheet(e?(isML?"Ajustar movimiento":"Editar movimiento"):"Nuevo movimiento",h,function(){$("fA").value=fmtIn(evalExpr(expr));return saveForm(e,lockType);});
  var sh=$("sheet");sh.classList.add("addsh");
  // --- importe ---
  // «Se descuenta de»: línea del plan a la que va este gasto (se puede cambiar)
  function plYm(){var rm=plPer($("fD").value||today());return form.plNext?plNext(rm):rm;}
  function drawPL(){var el=$("rPL");if(!el)return;var rm=plPer($("fD").value||today()),ym=plYm(),P=form.plNext?(planOf(ym)||{inc:S.plan.base.inc,lines:S.plan.base.lines}):planOf(ym);
    if(form.type!=="gasto"||!P||!form.c){el.style.display="none";return;}el.style.display="flex";if(!planOf(ym))P=plEnsure(ym);
    var amt=parseEur($("fA").value)||0,me={id:e?e.id:"__new",n:$("fN").value.trim(),c:form.c,t:"gasto",a:-amt};
    var id=form.pl||plLineFor(me,P),C=planCalc(ym),o=C.L[id]||C.L.__imp,l=o.l,sp=o.spent;
    if(e&&o.tx.some(function(x){return x.id===e.id;}))sp-=(-e.a);sp+=amt;
    var pl=P.lines.filter(function(x){return x.id===id;})[0],a=pl?pl.a:null,left=a!=null?a-sp:null;
    if(pl&&pl.fx)a=null;var st=a!=null?plState(sp,a):"none",w=a>0?Math.min(100,sp/a*100):0;
    el.innerHTML='<span class="ti" style="background:'+plLineColor(P,id)+'26;color:'+plLineColor(P,id)+'">'+ICO("target")+'</span><div class="fl">Plan</div><div class="fv plv"><b>'+esc(l.n)+(form.plNext?'<i class="plnx">↪ '+plMonthName(ym)+'</i>':'')+'</b><small class="'+st+'">'+(pl&&pl.fx?'Llega cada mes':a!=null?eurC(sp)+' de '+eurC(a)+' · '+(left>=0?'quedan '+eurC(left):'te pasas '+eurC(-left)):(id==="__aho"?'No cuenta en el mes':'No estaba previsto'))+'</small>'+(a!=null&&a>0?'<span class="plvb '+st+'" style="--bc:'+plLineColor(P,id)+'"><i style="width:'+w.toFixed(1)+'%"></i></span>':'')+'</div><span class="go">›</span>';
    el.onclick=function(){openPick(false);};
    function openPick(again){var P2=planOf(plYm()),C2=planCalc(plYm()),amt2=parseEur($("fA").value)||0,cur=form.pl||plLineFor(me,P2);
      function item(x){var o2=C2.L[x.id],s0=o2.spent-((e&&o2.tx.some(function(t){return t.id===e.id;}))?(-e.a):0),add=amt2,tot=s0+(x.id===cur?add:0),st=plState(s0+add,x.a),left=x.a-(s0+add),
          w0=x.a>0?Math.min(100,s0/x.a*100):(s0>0?100:0),w1=x.a>0?Math.max(0,Math.min(100-w0,add/x.a*100)):0;
        return '<button class="plpk'+(x.id===cur?" on":"")+'" data-pk="'+x.id+'"><div class="pkt"><span>'+esc(x.n)+'</span><b class="'+st+'">'+(x.a>0?(left>=0?'quedarían '+eurC(left):'te pasarías '+eurC(-left)):'no toca')+'</b></div><div class="pkb"><i style="width:'+w0.toFixed(1)+'%"></i><u style="left:'+w0.toFixed(1)+'%;width:'+w1.toFixed(1)+'%"></u></div><small>'+eurC(s0)+' de '+eurC(x.a)+'</small></button>';}
      var sug=P2.lines.filter(function(x){return x.id===cur;})[0];
      var mt='<div class="seg sm plmt"><button data-pm="0" class="'+(form.plNext?"":"on")+'">Plan de '+plMonthName(rm)+'</button><button data-pm="1" class="'+(form.plNext?"on":"")+'">Plan de '+plMonthName(plNext(rm))+'</button></div>'+(form.plNext?'<div class="pkhint">Sigue con su fecha real en Transacciones e Informes; solo cuenta en el plan de '+plMonthName(plNext(rm))+'.</div>':'');
      var bodyH='<div class="plpick">'+mt+(amt2?'<div class="pkhead">Este gasto: <b>'+eur(amt2)+'</b></div>':'')+(sug?'<div class="plpg cur" style="--bc:'+plBlock(sug.b).col+'"><div class="plpgh"><i></i>Ahora va a</div>'+item(sug)+'</div>':'')+
        plBlocks().map(function(b){var ls=P2.lines.filter(function(x){return x.b===b.k&&!x.ap&&x.id!==cur;});if(!ls.length)return "";return '<div class="plpg" style="--bc:'+b.col+'"><div class="plpgh"><i></i>'+esc(b.n)+'</div>'+ls.map(item).join("")+'</div>';}).join("")+
        '<div class="plpg" style="--bc:#F2C94C"><div class="plpgh"><i></i>Fuera del plan</div><button class="plpk sp'+(cur==="__imp"?" on":"")+'" data-pk="__imp"><div class="pkt"><span>⚠️ Imprevistos del mes</span><b>'+eur0(C2.imp)+'</b></div><small>Sale del dinero de este mes</small></button><button class="plpk sp'+(cur==="__aho"?" on":"")+'" data-pk="__aho"><div class="pkt"><span>🟢 Sale del ahorro</span><b>'+eur0(C2.aho)+'</b></div><small>No cuenta en el mes</small></button></div></div>';
      function bindPk(){each("#subpg [data-pk]",function(b){b.onclick=function(){form.pl=b.dataset.pk;form.plSet=true;closeSub();drawPL();};});
        each("#subpg [data-pm]",function(b){b.onclick=function(){var v=b.dataset.pm==="1";if(v===!!form.plNext)return;form.plNext=v;form.plMSet=true;if(!form.plSet)form.pl=null;else{var P3=planOf(plYm())||plEnsure(plYm());if(form.pl&&form.pl.indexOf("__")!==0&&!P3.lines.some(function(x){return x.id===form.pl;}))form.pl=null;}
          var sb=document.querySelector("#subpg .spbody");sb.classList.add("plfade");setTimeout(function(){openPick(true);sb=document.querySelector("#subpg .spbody");sb.classList.remove("plfade");},130);drawPL();};});}
      if(again){document.querySelector("#subpg .spbody").innerHTML=bodyH;bindPk();}else subpage("¿De dónde sale?",bodyH,bindPk);}
  }
  window._drawPL=drawPL;
  function drawAmt(){if(window._drawPL)setTimeout(window._drawPL,0);
    var v=evalExpr(expr),hasOp=/[+−]/.test(expr.slice(1));
    $("amtV").innerHTML=(expr?eur(v):'<span class="ph">0,00 €</span>');
    $("amtE").textContent=hasOp?expr.replace(/([+−])/g," $1 ")+" =":"";
    $("amtV").className="amtv "+(form.type==="ingreso"?"pos":form.type==="gasto"?"neg0":"");
    $("fA").value=fmtIn(v);
  }
  function kp(on){$("kp").classList.toggle("off",!on);$("amtBox").classList.toggle("act",on);}
  $("amtBox").onclick=function(){if(document.activeElement)document.activeElement.blur();kp(true);};
  each("#kp button",function(b){var lastPD=0;
    b.addEventListener("pointerdown",function(ev){ev.preventDefault();lastPD=Date.now();b.classList.add("prs");press();});
    ["pointerup","pointercancel","pointerleave"].forEach(function(t){b.addEventListener(t,function(){b.classList.remove("prs");});});
    b.onclick=function(){if(Date.now()-lastPD<800)return;press();};
    function press(){
    var k=b.dataset.k,last=expr.slice(-1),cur=expr.split(/[+−]/).pop();autoAmt=false;
    if(k==="del")expr=expr.slice(0,-1);
    else if(k==="ok"){if(/[+−]/.test(expr.slice(1)))expr=fmtIn(evalExpr(expr));kp(false);}
    else if(k==="+"||k==="−"){if(expr&&!/[+−,]/.test(last))expr+=k;}
    else if(k===","){if(cur.indexOf(",")<0)expr+=(cur?"":"0")+",";}
    else{var dec=cur.split(",")[1];if(dec!=null&&dec.length+k.length>2)return;if(cur==="0"&&k!==",")expr=expr.slice(0,-1);if(expr.replace(/[^0-9]/g,"").length>9)return;expr+=k;}
    drawAmt();
  };});
  // --- filas ---
  function row(ic,label,val,ph){return ic+'<div class="fl">'+label+'</div><div class="fv'+(val?"":" ph")+'">'+(val||ph)+'</div>'+ICO("caret-right");}
  function drawRows(){
    var tr=form.type==="transferencia"&&!isML;
    $("rCat").style.display=tr?"none":"flex";
    $("rCat").innerHTML=row(form.c?catIco(form.c):tile("tag",GROUPS.otros),"Categoría",form.c?esc(form.c)+'<small>'+esc(groupLook(catGroup(form.c)).n)+'</small>':"","Elegir");
    var w1=$("fW").value,w2=$("fW2").value;
    $("rW").innerHTML=row(walIco(walletObj(w1)),tr?"Desde":"Cuenta",esc(short(w1||"")),"Elegir");
    $("rW2").style.display=tr?"flex":"none";
    $("rW2").innerHTML=row(walIco(walletObj(w2||"")),"Hacia",w2?esc(short(w2)):"","Elegir");
    var d=$("fD").value,quick=false;each("#rD [data-d]",function(b){var t=iso(new Date(Date.now()-(+b.dataset.d)*864e5));b.classList.toggle("on",d===t);if(d===t)quick=true;});
    $("dPick").classList.toggle("on",!quick&&!!d);if(window._drawPL)window._drawPL();$("dLbl").textContent=(!quick&&d)?Number(d.slice(8))+" "+MESES[+d.slice(5,7)-1].slice(0,3).toLowerCase()+(d.slice(0,4)!==today().slice(0,4)?" "+d.slice(0,4):""):"Otro";
  }
  function drawPeople(){
    var sug=peopleSuggest(form.c,5),all=[];form.p.concat(sug).forEach(function(p){if(all.indexOf(p)<0)all.push(p);});
    $("rP").innerHTML=tile("users",GROUPS.salud)+'<div class="fl">Con</div><div class="pp">'+all.map(function(p){return '<button data-p="'+esc(p)+'" class="'+(form.p.indexOf(p)>=0?"on":"")+'">'+esc(p)+'</button>';}).join("")+'<button class="padd" id="pMore">'+ICO("plus-bold")+(all.length?"Más":"Añadir")+'</button></div>';
    each("#rP [data-p]",function(b){b.onclick=function(){var i=form.p.indexOf(b.dataset.p);if(i>=0)form.p.splice(i,1);else form.p.push(b.dataset.p);drawPeople();};});
    $("pMore").onclick=function(){kp(false);peoplePage();};
  }
  function drawSug(){
    var el=$("fSug");if(!el)return;
    sugs=form.type==="transferencia"?[]:suggest($("fD").value||today(),form.type,8);
    el.innerHTML=sugs.length?'<div class="sugs">'+sugs.map(function(x,i){return chipTpl(x,i,"sg");}).join("")+'</div>':'';
    each("#fSug [data-sg]",function(b){b.onclick=function(){applyTpl(sugs[+b.dataset.sg].t,false);each("#fSug .sug",function(x){x.classList.toggle("on",x===b);});};});
  }
  function drawNotes(){
    var el=$("fNotes");if(!el||e){if(el)el.innerHTML="";return;}
    notes=form.c?notesFor(form.c,form.type):[];
    el.innerHTML=notes.length?'<div class="sugs sm">'+notes.map(function(x,i){return chipTpl(x,i,"nt");}).join("")+'</div>':'';
    each("#fNotes [data-nt]",function(b){b.onclick=function(){applyTpl(notes[+b.dataset.nt].t,true);};});
  }
  function applyTpl(t,onlyNote){
    if(!onlyNote){form.type=t.neg?"gasto":"ingreso";each("#fType button",function(x){x.classList.toggle("on",x.dataset.t===form.type);});form.c=t.c;form.p=t.p.slice();}
    $("fW").value=t.w;
    if(!onlyNote||!expr||autoAmt){expr=fmtIn(t.amt);autoAmt=true;}
    $("fN").value=t.n||"";drawAmt();drawRows();drawPeople();drawNotes();
  }
  // --- subpáginas ---
  function subpage(title,body,bind){
    var sp=$("subpg");sp.innerHTML='<div class="sphd"><button id="spBack">'+ICO("caret-left")+'Volver</button><b>'+title+'</b><span></span></div><div class="spbody">'+body+'</div>';
    requestAnimationFrame(function(){sp.classList.add("on");$("sheet").classList.add("subon");});
    $("spBack").onclick=closeSub;bind&&bind();
  }
  function closeSub(){$("subpg").classList.remove("on");$("sheet").classList.remove("subon");}
  function catPage(){
    var ty=lockType?null:form.type;
    subpage("Categoría",catTreeHTML(ty,form.c),function(){bindCatTree(ty,function(c){form.c=c;closeSub();drawRows();drawPeople();drawNotes();if(!expr)kp(true);});});
  }
  function walletPage(which){
    var cur=$(which).value;
    subpage(which==="fW2"?"Hacia":"Cuenta",S.wallets.filter(function(w){return !w.hidden||w.name===cur;}).map(function(w){return '<button class="wpick'+(w.name===cur?" on":"")+'" data-wp="'+esc(w.name)+'">'+walIco(w)+'<span>'+esc(w.name)+'<small>'+eur(balance(w.name))+'</small></span>'+(w.name===cur?ICO("check"):"")+'</button>';}).join(""),function(){
      each("#subpg [data-wp]",function(b){b.onclick=function(){$(which).value=b.dataset.wp;closeSub();drawRows();};});});
  }
  function peoplePage(){
    var all=S.people.slice().sort(function(a,b){return a.localeCompare(b,"es");});
    subpage("¿Con quién?",'<div class="row2"><input id="pNew" placeholder="Nombre" autocomplete="off"><button class="btn" style="margin:0;flex:0 0 90px" id="pAdd">Añadir</button></div>'+(window.CONTACTS_OK!==false?'<button class="more" id="pCont">'+ICO("address-book")+' Elegir de mis contactos</button>':'')+'<div class="plist">'+all.map(function(p){return '<button data-pp="'+esc(p)+'" class="'+(form.p.indexOf(p)>=0?"on":"")+'"><span>'+esc(p)+'</span>'+ICO("check")+'</button>';}).join("")+'</div>',function(){
      each("#subpg [data-pp]",function(b){b.onclick=function(){var p=b.dataset.pp,i=form.p.indexOf(p);if(i>=0)form.p.splice(i,1);else form.p.push(p);b.classList.toggle("on");drawPeople();};});
      $("pAdd").onclick=function(){var v=$("pNew").value.trim();if(!v)return;if(S.people.indexOf(v)<0){S.people.push(v);form.newPerson=true;}if(form.p.indexOf(v)<0)form.p.push(v);drawPeople();peoplePage();};
      if($("pCont"))$("pCont").onclick=function(){pickContacts(function(names){names.forEach(function(v){if(S.people.indexOf(v)<0){S.people.push(v);form.newPerson=true;}if(form.p.indexOf(v)<0)form.p.push(v);});drawPeople();peoplePage();});};
    });
  }
  // --- eventos ---
  if($("fType"))each("#fType button",function(b){b.onclick=function(){form.type=b.dataset.t;each("#fType button",function(x){x.classList.toggle("on",x===b);});if(form.c&&catObj(form.c).type!==form.type)form.c=null;drawAmt();drawRows();drawSug();drawNotes();};});
  $("rCat").onclick=function(){kp(false);catPage();};
  $("rW").onclick=function(){kp(false);walletPage("fW");};
  $("rW2").onclick=function(){kp(false);walletPage("fW2");};
  each("#rD [data-d]",function(b){b.onclick=function(){$("fD").value=iso(new Date(Date.now()-(+b.dataset.d)*864e5));drawRows();drawSug();};});
  $("fD").onchange=function(){drawRows();drawSug();};
  $("fD").onfocus=$("fN").onfocus=function(){kp(false);};
  function noteMatches(q){var ty=form.type==="transferencia"?null:form.type;
    return templates().filter(function(t){if(ty&&(ty==="gasto")!==t.neg)return false;var n=normN(t.n);return n.indexOf(q)>=0||normN(t.c).indexOf(q)===0;}).map(function(t){var n=normN(t.n);
      return {t:t,s:(n.indexOf(q)===0?30:0)+(n.split(" - ")[0]===q?20:0)+t.rows.filter(function(r){return r.f>=iso(new Date(Date.now()-120*864e5));}).length*2+t.n365*0.3};})
      .sort(function(a,b){return b.s-a.s;}).filter(function(x){var k=x.t.c+"|"+normN(x.t.n);if(this[k])return false;this[k]=1;return true;},{}).slice(0,5);}
  function drawNS(){var el=$("fNS"),q=normN($("fN").value);if(e||q.length<2){el.innerHTML="";el.classList.remove("on");return;}
    var m=noteMatches(q);window._ns=m;
    el.innerHTML=m.length?m.map(function(x,i){var t=x.t,nm=(t.n||t.c);return '<button class="nsr" data-ns="'+i+'">'+catIco(t.c)+'<span><b>'+esc(nm)+'</b><small>'+esc(t.c)+' · '+esc(short(t.w))+'</small></span><em>'+eur(t.amt)+'</em></button>';}).join(""):'';
    el.classList.toggle("on",m.length>0);
    each("#fNS [data-ns]",function(b){b.addEventListener("pointerdown",function(ev){ev.preventDefault();});b.onclick=function(){var t=window._ns[+b.dataset.ns].t;applyTpl(t,false);$("fN").blur();el.innerHTML="";el.classList.remove("on");toast("Rellenado como la última vez · revisa el importe",2200);};});}
  $("fN").addEventListener("input",drawNS);$("fN").addEventListener("input",function(){if(!form.plSet)form.pl=null;drawPL();});
  // al escribir la nota: se recoge lo de arriba para que la nota y sus sugerencias queden a la vista con el teclado abierto
  $("fN").addEventListener("focus",function(){$("sheet").classList.add("noteon");drawNS();setTimeout(function(){var r=$("rN"),fb=r&&r.closest(".fbody");if(r&&fb){var top=r.offsetTop-fb.offsetTop;if(fb.scrollTop>top-8)fb.scrollTop=Math.max(0,top-8);}},380);});
  $("fN").addEventListener("blur",function(){setTimeout(function(){if(document.activeElement!==$("fN")){$("sheet").classList.remove("noteon");var el=$("fNS");if(el){el.classList.remove("on");}}},120);});
  $("fN").onkeydown=function(ev){if(ev.key==="Enter"){ev.preventDefault();this.blur();}};
  if($("fDel"))$("fDel").onclick=function(){twoTap($("fDel"),"Toca otra vez para eliminar",function(){var ids=TX.filter(function(x){return x.id===e.id||(e.link&&x.link===e.link);}).map(function(x){return x.id;});commit([],ids,false);closeSheet();rerender();});};
  if($("fRestore"))$("fRestore").onclick=function(){var o=e.ml,r=clone(e);r.f=o.f;r.a=o.a;r.w=o.w;r.n=o.n;r.c=aliasOf(o.c);r.p=[];delete r.edited;r.t=r.a<0?(r.t==="gasto"||r.t==="ingreso"?"gasto":r.t):(r.t==="gasto"||r.t==="ingreso"?"ingreso":r.t);if(!S.cats.some(function(c){return c.name===r.c;}))S.cats.push({name:r.c,type:o.a<0?"gasto":"ingreso",icon:guessIcon(r.c),hidden:false});commit([r],[],true);closeSheet();rerender();};
  drawAmt();drawRows();drawPeople();drawSug();drawNotes();
  kp(!e);
}
// Árbol de categorías: grupos que se despliegan; arriba, las más usadas y un buscador
function catTreeHTML(type,cur){
  var u=catUsage(),cats=S.cats.filter(function(c){return (!type||c.type===type)&&(!c.hidden||c.name===cur);});
  var top=cats.slice().sort(function(a,b){return (u[b.name]||0)-(u[a.name]||0);}).filter(function(c){return u[c.name];}).slice(0,6);
  var by={};cats.forEach(function(c){var g=catGroup(c.name);(by[g]=by[g]||[]).push(c);});
  var order=GROUP_DEF.map(function(g){return g.k;}).filter(function(k){return by[k];});
  Object.keys(by).forEach(function(k){if(order.indexOf(k)<0)order.push(k);});
  var curG=cur?catGroup(cur):null;
  var h='<div class="sbox">'+SRCH_ICON+'<input id="tq" type="search" placeholder="Buscar categoría" autocomplete="off"></div><div id="tqr"></div><div id="ttree">';
  if(top.length)h+='<div class="tlab">Las que más usas</div><div class="tops">'+top.map(function(c){return '<button data-tc="'+esc(c.name)+'" class="'+(c.name===cur?"on":"")+'">'+catIco(c.name)+'<span>'+esc(c.name)+'</span></button>';}).join("")+'</div>';
  h+='<div class="tlab">Todas, por grupos</div>';
  h+=order.map(function(k){var g=groupLook(k),list=by[k].sort(function(a,b){return (u[b.name]||0)-(u[a.name]||0);});
    return '<div class="tg'+(k===curG?" open":"")+'" data-g="'+k+'"><button class="tgh">'+groupTile(k)+'<span>'+esc(g.n)+'<small>'+list.length+' categoría'+(list.length===1?"":"s")+'</small></span>'+ICO("caret-down")+'</button><div class="tgc"><div class="tgi">'+list.map(function(c){return '<button data-tc="'+esc(c.name)+'" class="'+(c.name===cur?"on":"")+'">'+catIco(c.name)+'<span>'+esc(c.name)+'</span>'+(c.name===cur?ICO("check"):"")+'</button>';}).join("")+'</div></div></div>';}).join("");
  return h+'</div>';
}
function bindCatTree(type,pick){
  each("#subpg [data-tc]",function(b){b.onclick=function(){pick(b.dataset.tc);};});
  each("#subpg .tgh",function(b){b.onclick=function(){var g=b.parentNode,open=!g.classList.contains("open");each("#subpg .tg",function(x){x.classList.remove("open");});if(open){g.classList.add("open");setTimeout(function(){g.scrollIntoView({block:"nearest",behavior:"smooth"});},60);}};});
  $("tq").oninput=function(){
    var q=normN($("tq").value);$("ttree").style.display=q?"none":"block";
    if(!q){$("tqr").innerHTML="";return;}
    var m=S.cats.filter(function(c){return (!type||c.type===type)&&normN(c.name+" "+groupLook(catGroup(c.name)).n).indexOf(q)>=0;});
    $("tqr").innerHTML='<div class="tgc flat">'+(m.length?m.map(function(c){return '<button data-tc="'+esc(c.name)+'">'+catIco(c.name)+'<span>'+esc(c.name)+'<small>'+esc(groupLook(catGroup(c.name)).n)+'</small></span></button>';}).join(""):'<div class="empty">No hay ninguna categoría así. Puedes crearla en Ajustes › Categorías.</div>')+'</div>';
    each("#tqr [data-tc]",function(b){b.onclick=function(){pick(b.dataset.tc);};});
  };
}

// =================== CONTACTOS ===================
// En iPhone una web no puede leer la agenda directamente: se elige un contacto (o varios) compartido como .vcf.
function pickContacts(cb){
  window.__contactsCb=function(names){names=(names||[]).map(function(n){return String(n).trim();}).filter(Boolean);if(!names.length){toast("No he encontrado nombres");return;}cb(names);toast(names.length+" persona"+(names.length===1?"":"s")+" añadida"+(names.length===1?"":"s"));};
  send({op:"contacts"});
}

// =================== REVISIÓN CON CLAUDE ===================
function reviewText(kind,ym){
  var months=kind==="anual"?monthsEnding(ym.slice(0,4)+"-12",12):kind==="trimestral"?monthsEnding(ym,3):[ym];
  var L=[];
  L.push("# Revisión "+kind.toUpperCase()+" · "+(kind==="anual"?"Año "+ym.slice(0,4):kind==="trimestral"?monthLabel(months[0])+" – "+monthLabel(months[2]):monthLabel(ym)));
  L.push("");
  L.push("Haz la revisión **"+kind+"** siguiendo el prompt «Revisión periódica de mis finanzas» de este proyecto. Los datos salen de **Finapp** (mi app, ya no Money Lover): te adjunto este resumen y **Finanzas.csv** con todo mi historial (UTF-8, separado por tabulador; columnas Id, Fecha, Categoria, Cantidad, Moneda, Nota, Cuenta, Personas, Tipo, Origen).");
  L.push("Tipos: gasto · ingreso · inversion (aportación a Indexa) · interna (entre mis cuentas, no es gasto) · ajuste (corrección de saldo).");
  L.push("");
  L.push("## Datos que tienes que rellenar tú si te faltan");
  L.push("- Saldo Indexa hoy y aportado acumulado · Saldo cuenta conjunta · Cambios desde la última revisión · Pagos grandes previstos");
  L.push("");
  months.forEach(function(m){L.push(exportText(m).replace(/^# Finanzas · /,"## Mes: ").replace(/\n## Movimientos[\s\S]*$/,""));L.push("");});
  if(S.budgets&&S.budgets.length){L.push("## Presupuestos del último mes");S.budgets.forEach(function(b){L.push("- "+budName(b.c)+": "+eur(budSpent(b.c,months[months.length-1]))+" de "+eur(b.a));});L.push("");}
  return L.join("\n");
}
function sendReview(kind,ym){
  send({op:"review",ym:ym,kind:kind,name:"Finapp-revision-"+kind+"-"+(kind==="anual"?ym.slice(0,4):ym)+".md",text:reviewText(kind,ym),csv:toCSV(TX)});
}
window.onReviewSent=function(ym,kind){if(kind==="mensual"&&ym>(S.ui.lastReview||"")){S.ui.lastReview=ym;commit([],[],true,true);}toast("Enviado ✓ Pídeme la revisión en el chat");rerender();};
function reviewBanner(){
  if(S.ui.reviewOff||!TX.length)return "";
  var prev=addMonths(ymOf(today()),-1);if((S.ui.lastReview||"")>=prev)return "";
  if(!TX.some(function(r){return ymOf(r.f)===prev;}))return "";
  return '<div class="rvb" id="rvb">'+ICO("paper-plane-tilt")+'<span><b>'+MESES[+prev.slice(5)-1]+' ya está cerrado</b><small>Envíaselo a Claude para la revisión mensual</small></span><b class="go2">Enviar</b></div>';
}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#rvb");if(t)sendReview("mensual",addMonths(ymOf(today()),-1));});

function saveForm(e,lockType){
  var a=parseEur($("fA").value);
  if(!(a>0)){toast("Pon un importe");return false;}
  if(form.type!=="transferencia"&&!form.c){toast("Elige una categoría");return false;}
  var w=$("fW").value,w2=$("fW2")?$("fW2").value:null,f=$("fD").value||today(),n=$("fN").value.trim();
  if(form.type==="transferencia"&&!lockType&&(!e||e.src!=="ml")&&(!w2||w===w2)){toast("Elige dos cuentas distintas");return false;}
  var upsert=[],remove=[];
  if(e&&e.src==="ml"){                                    // ajustar un movimiento de Money Lover: mismo id, queda marcado como editado
    var r=clone(e),neg=lockType?e.a<0:form.type==="gasto";
    r.a=neg?-a:a;r.c=form.c;r.w=w;r.f=f;r.n=n;r.p=form.p.slice();
    if(!lockType)r.t=form.type==="gasto"?(r.c==="Inversión"?"inversion":"gasto"):"ingreso";
    var o=e.ml?{a:e.ml.a,c:aliasOf(e.ml.c),w:e.ml.w,f:e.ml.f,n:e.ml.n}:{a:e.a,c:e.c,w:e.w,f:e.f,n:e.n};if(!(r.a===o.a&&r.c===o.c&&r.w===o.w&&r.f===o.f&&r.n===o.n)||r.p.length)r.edited=true;else delete r.edited;
    upsert.push(r);
  } else {
    var made=makeTx({type:form.type,a:a,w:w,w2:w2,c:form.c,n:n,f:f,p:form.p,rec:e&&e.rec});
    if(e){
      if(!e.link&&form.type!=="transferencia"){made[0].id=e.id;}  // edición simple: conserva el id
      else remove=TX.filter(function(x){return x.id===e.id||(e.link&&x.link===e.link);}).map(function(x){return x.id;});
    }
    upsert=made;
  }
  var plCh=false;if(form.plSet&&form.pl&&S.plan&&upsert[0]&&form.type==="gasto"){S.plan.assign[upsert[0].id]=form.pl;if(n)S.plan.learn[normN(n)]=form.pl;plCh=true;}
  if(S.plan&&upsert[0]&&(form.plMSet||(e&&S.plan.mon[e.id]))){var t0=upsert[0];if(form.plNext&&form.type!=="transferencia"){S.plan.mon[t0.id]=plNext(plPer(t0.f));plEnsure(S.plan.mon[t0.id]);}else delete S.plan.mon[t0.id];plCh=true;}
  commit(upsert,remove,!!form.newPerson||plCh);rerender();
}

// --- Cuenta ---
function editWallet(i){
  var w=i>=0?S.wallets[i]:{name:"",icon:"🏦",inTotal:true,inv:false,hidden:false},fromML=i>=0&&TX.some(function(r){return r.src==="ml"&&r.w===w.name;});
  var h='<label class="f">Nombre</label><input id="wN" value="'+esc(w.name)+'"'+(fromML?" disabled":"")+'>'+(fromML?'<div class="sub" style="margin:4px 0 0">Mientras sigas importando de Money Lover, el nombre tiene que coincidir con el de allí.</div>':'');
  var wl=walLook(w),wst={k:wl.k,col:wl.col};h+=iconPicker(wst.k,wst.col);
  h+='<div class="set"><div class="nm">Incluir en el total</div><input type="checkbox" class="sw" id="wT"'+(w.inTotal?" checked":"")+'></div>';
  h+='<div class="set"><div class="nm">Es de inversión<small>Las transferencias hacia ella cuentan como inversión</small></div><input type="checkbox" class="sw" id="wV"'+(w.inv?" checked":"")+'></div>';
  h+='<div class="set"><div class="nm">Ocultar</div><input type="checkbox" class="sw" id="wH"'+(w.hidden?" checked":"")+'></div>';
  if(i>=0&&!TX.some(function(r){return r.w===w.name;}))h+='<button class="btn danger" id="wDel">Eliminar cuenta</button>';
  openSheet(i>=0?"Cuenta":"Nueva cuenta",h,function(){
    var n=$("wN").value.trim();if(!n){toast("Pon un nombre");return false;}
    if((i<0||n!==w.name)&&S.wallets.some(function(x){return x.name===n;})){toast("Ya existe");return false;}
    var o={name:fromML?w.name:n,icon:w.icon||"🏦",ico:wst.k,col:wst.col,inTotal:$("wT").checked,inv:$("wV").checked,hidden:$("wH").checked},changed=[];
    if(i>=0&&o.name!==w.name){TX.forEach(function(x){if(x.w===w.name){var c=clone(x);c.w=o.name;changed.push(c);}});S.recurring.forEach(function(r){if(r.w===w.name)r.w=o.name;if(r.w2===w.name)r.w2=o.name;});}
    if(i>=0)S.wallets[i]=o;else S.wallets.push(o);
    commit(changed,[],true);rerender();
  });
  bindPicker(wst);
  if($("wDel"))$("wDel").onclick=function(){twoTap($("wDel"),"Toca otra vez para eliminar",function(){S.wallets.splice(i,1);commit([],[],true);closeSheet();rerender();});};
}
// --- Categoría (renombrar = fusionar si ya existe) ---
function editCat(name){
  var c=name?catObj(name):{name:"",icon:"•",type:setCatType,hidden:false},type=c.type,mergeArmed=false;
  var h='<label class="f">Nombre</label><input id="cN" value="'+esc(c.name)+'">'+(name?'<div class="sub" style="margin:4px 0 0">Se cambia en todos tus movimientos. Si pones el nombre de otra categoría que ya existe, se fusionan (p. ej. “Regalo” → “Regalos”). Lo que importes después de Money Lover se traducirá solo.</div>':'');
  var cl=name?catLook(name):{k:"tag",col:GROUPS.otros},cst={k:cl.k,col:cl.col};h+=iconPicker(cst.k,cst.col);
  var cg=name?catGroup(name):(setCatType==="ingreso"?"ingresos":"otros");
  h+='<label class="f">Grupo</label><select id="cG">'+GROUP_DEF.map(function(gr){return '<option value="'+gr.k+'"'+(gr.k===cg?" selected":"")+'>'+esc(gr.n)+(gr.t==="ingreso"?" (ingresos)":"")+'</option>';}).join("")+'</select>';
  h+='<label class="f">Tipo</label><div class="seg" id="cT"><button data-t="gasto" class="'+(type==="gasto"?"on":"")+'">Gasto</button><button data-t="ingreso" class="'+(type==="ingreso"?"on":"")+'">Ingreso</button></div>';
  h+='<div class="set"><div class="nm">Ocultar al añadir<small>Sigue apareciendo en el historial</small></div><input type="checkbox" class="sw" id="cH"'+(c.hidden?" checked":"")+'></div>';
  openSheet(name?"Categoría":"Nueva categoría",h,function(){
    var n=$("cN").value.trim();if(!n){toast("Pon un nombre");return false;}
    var exists=S.cats.filter(function(x){return x.name===n;})[0];
    if(!name){if(exists){toast("Ya existe");return false;}S.cats.push({name:n,icon:"•",ico:cst.k,col:cst.col,g:$("cG").value,type:type,hidden:$("cH").checked});commit([],[],true);rerender();return;}
    if(n!==name&&exists&&!mergeArmed){mergeArmed=true;toast("Pulsa Guardar otra vez para fusionar");return false;}
    var changed=[];
    if(n!==name){
      Object.keys(S.alias).forEach(function(k){if(S.alias[k]===name)S.alias[k]=n;});S.alias[name]=n;delete S.alias[n];Object.keys(S.alias).forEach(function(k){if(S.alias[k]===k)delete S.alias[k];});
      TX.forEach(function(x){if(x.c===name){var r=clone(x);r.c=n;changed.push(r);}});
      S.recurring.forEach(function(r){if(r.c===name)r.c=n;});
      (S.budgets||[]).forEach(function(b){if(b.c===name)b.c=n;});plRenameCat(name,n);(S.ui.catRules||[]).forEach(function(q){if(q.to===name)q.to=n;});
      if(exists)S.cats=S.cats.filter(function(x){return x.name!==name;});
    }
    var o=exists&&n!==name?exists:catObj(name);
    if(!(exists&&n!==name)){o.name=n;o.ico=cst.k;o.col=cst.col;o.g=$("cG").value;o.type=type;o.hidden=$("cH").checked;}
    commit(changed,[],true);rerender();
  });
  bindPicker(cst);
  each("#cT button",function(b){b.onclick=function(){type=b.dataset.t;each("#cT button",function(x){x.classList.toggle("on",x===b);});};});
}
// --- Recurrente ---
function editRec(i){
  var r=i>=0?S.recurring[i]:{id:uid(),type:"gasto",a:"",w:(S.wallets.filter(function(w){return !w.hidden&&!w.inv;})[0]||{}).name,w2:null,c:null,n:"",day:1,freq:"mensual",month:1,start:today(),active:true,last:null},type=r.type,cat=r.c;
  var h='<div class="seg" id="rT">'+["gasto","ingreso","transferencia"].map(function(t){return '<button data-t="'+t+'" class="'+(type===t?"on":"")+'">'+t[0].toUpperCase()+t.slice(1)+'</button>';}).join("")+'</div>';
  h+='<input class="amt" id="rA" inputmode="decimal" placeholder="0,00 €" value="'+(r.a?Number(r.a).toFixed(2).replace(".",","):"")+'">';
  h+='<div id="rW"></div><div id="rCB"><label class="f">Categoría</label><div class="grid" id="rC"></div></div>';
  h+='<label class="f">Nota</label><input id="rN" placeholder="p. ej. Hipoteca, Spotify, Nómina" value="'+esc(r.n)+'">';
  h+='<div class="row2"><div><label class="f">Frecuencia</label><select id="rF"><option value="mensual"'+(r.freq==="mensual"?" selected":"")+'>Cada mes</option><option value="anual"'+(r.freq==="anual"?" selected":"")+'>Cada año</option></select></div><div><label class="f">Día</label><input id="rD" type="number" min="1" max="31" value="'+r.day+'"></div></div>';
  h+='<div id="rMB"><label class="f">Mes</label><select id="rM">'+MESES.map(function(m,k){return '<option value="'+(k+1)+'"'+(+r.month===k+1?" selected":"")+'>'+m+'</option>';}).join("")+'</select></div>';
  h+='<label class="f">Empieza</label><input type="date" id="rS" value="'+(r.start||today())+'"><div class="sub" style="margin:4px 0 0">Se apunta solo el día que toca, al abrir la app. Si una cuota cambia un mes, edita ese movimiento.</div>';
  h+='<div class="set"><div class="nm">Activo</div><input type="checkbox" class="sw" id="rOn"'+(r.active?" checked":"")+'></div>';
  if(i>=0)h+='<button class="btn danger" id="rDel">Eliminar recurrente</button>';
  openSheet(i>=0?"Recurrente":"Nuevo recurrente",h,function(){
    var a=parseEur($("rA").value);if(!(a>0)){toast("Pon un importe");return false;}
    if(type!=="transferencia"&&!cat){toast("Elige una categoría");return false;}
    var w2=$("rW2")?$("rW2").value:null;if(type==="transferencia"&&(!w2||w2===$("rWa").value)){toast("Elige dos cuentas distintas");return false;}
    var o=Object.assign({},r,{type:type,a:a,w:$("rWa").value,w2:type==="transferencia"?w2:null,c:type==="transferencia"?null:cat,n:$("rN").value.trim(),freq:$("rF").value,day:Math.max(1,Math.min(31,+$("rD").value||1)),month:+$("rM").value,active:$("rOn").checked});
    var ns=$("rS").value||today();if(ns!==r.start){o.start=ns;o.last=null;}
    if(i>=0)S.recurring[i]=o;else S.recurring.push(o);
    var gen=runRecurring();commit(gen,[],true);rerender();
    if(gen.length)setTimeout(function(){toast(gen.length+" movimiento"+(gen.length>1?"s":"")+" generado"+(gen.length>1?"s":""));},1900);
  });
  function drawW(){$("rW").innerHTML=type==="transferencia"?'<div class="row2"><div><label class="f">Desde</label><select id="rWa">'+walletOptions(r.w)+'</select></div><div><label class="f">Hacia</label><select id="rW2">'+walletOptions(r.w2||(S.wallets.filter(function(w){return !w.hidden&&w.name!==r.w;})[0]||{}).name)+'</select></div></div>':'<label class="f">Cuenta</label><select id="rWa">'+walletOptions(r.w)+'</select>';$("rCB").style.display=type==="transferencia"?"none":"block";}
  function drawC(){var cs=S.cats.filter(function(c){return c.type===type&&!c.hidden;});$("rC").innerHTML=cs.map(function(c){return '<button data-c="'+esc(c.name)+'" class="'+(c.name===cat?"on":"")+'"><i>'+catIco(c.name)+'</i>'+esc(c.name)+'</button>';}).join("");each("#rC button",function(b){b.onclick=function(){cat=b.dataset.c;drawC();};});}
  function drawM(){$("rMB").style.display=$("rF").value==="anual"?"block":"none";}
  each("#rT button",function(b){b.onclick=function(){type=b.dataset.t;each("#rT button",function(x){x.classList.toggle("on",x===b);});drawW();drawC();};});
  $("rF").onchange=drawM;
  if($("rDel"))$("rDel").onclick=function(){twoTap($("rDel"),"Toca otra vez (lo ya generado se queda)",function(){S.recurring.splice(i,1);commit([],[],true);closeSheet();rerender();});};
  drawW();drawC();drawM();
}

// ---------- Navegación ----------
// =================== BÚSQUEDA (lupa) ===================
function normN(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();}
var SRCH_ICON='<svg class="ico" viewBox="0 0 256 256"><use href="#i-magnifying-glass"/></svg>';
function hdr(title,wk){
  var btns='<div class="hbtn"><button class="srch" aria-label="Buscar">'+SRCH_ICON+'</button><button class="gearb" aria-label="Ajustes">'+ICO("gear-six")+'</button></div>';
  if(title==='Inicio')return '<div class="hdr"><div class="brand"><img src="logo-f.png" alt=""><span>Fin<b>app</b></span></div>'+btns+'</div>';
  // resto de pestañas: sin título (ya está en la barra de abajo); marca pequeña, cuenta en el centro y botones a la derecha
  return '<div class="hdr tb"><img class="mark" src="logo-f.png" alt="Finapp">'+(wk?wselHTML():'<span></span>')+btns+'</div>';
}
// ---- selector de cuenta (compartido por Transacciones e Informes) ----
function WLIST(){var L=S.wallets.filter(function(w){return !w.hidden;}).map(function(w){return {n:w.name,inv:!!w.inv,b:Math.abs(balance(w.name))};});
  L.sort(function(a,b){return (a.inv?1:0)-(b.inv?1:0)||b.b-a.b;});   // mismo orden que en Inicio
  return [""].concat(L.map(function(w){return w.n;}));}
function wDotHTML(w){if(w)return '<i class="wdot" style="background:'+wCol(w)+'"></i>';var c=WLIST().slice(1).map(wCol);return '<i class="wdot all" style="background:conic-gradient('+c.map(function(x,i){return x+' '+(i/c.length*100)+'% '+((i+1)/c.length*100)+'%';}).join(",")+')"></i>';}
function wselHTML(){var L=WLIST(),cur=tx.w||"",i=Math.max(0,L.indexOf(cur));
  return '<div class="wsel"><button class="wsb" aria-label="Elegir cuenta">'+wDotHTML(cur)+'<span>'+(cur?esc(short(cur)):"Todas las cuentas")+'</span>'+ICO("caret-down")+'</button><div class="wdots">'+L.map(function(w,j){return '<i class="'+(j===i?"on":"")+'"></i>';}).join("")+'</div></div>';}
function setWallet(w,dir){if((tx.w||"")===(w||""))return;tx.w=an.w=w||"";tx.cat=null;an.cat=null;
  var v=current;rerender();var el=$("v-"+v),sp=el&&el.querySelector(".wsb span");
  if(sp){sp.classList.add(dir<0?"wll":"wlr");}if(el){el.classList.remove("wfade");void el.offsetWidth;el.classList.add("wfade");}}
function stepWallet(d){var L=WLIST(),i=Math.max(0,L.indexOf(tx.w||"")),n=(i+d+L.length)%L.length;setWallet(L[n],d);}
function pickWallet(){
  var h=WLIST().map(function(w){var o=S.wallets.filter(function(x){return x.name===w;})[0];
    return '<div class="set hwp'+((tx.w||"")===w?" on":"")+'" data-wp="'+esc(w)+'">'+(w?walIco(o):tile("stack",ACC))+'<div class="nm">'+(w?esc(w):"Todas las cuentas")+'<small>'+(w?eur(balance(w)):"Todo junto")+'</small></div>'+((tx.w||"")===w?ICO("check-circle"):"")+'</div>';}).join("");
  openPanel("Cuenta",h+'<div class="sub" style="margin:10px 2px 0">Consejo: desliza el nombre de la cuenta arriba para cambiar sin abrir esta lista.</div>');
  each("#sheet [data-wp]",function(el){el.onclick=function(){var L=WLIST(),d=L.indexOf(el.dataset.wp)-L.indexOf(tx.w||"");closeSheet();setTimeout(function(){setWallet(el.dataset.wp,d);},120);};});
}
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest(".view.on .wsb"))pickWallet();});
(function(){var x0=null,y0=0;
  document.addEventListener("touchstart",function(e){var w=e.target.closest&&e.target.closest(".wsel");x0=w?e.touches[0].clientX:null;y0=w?e.touches[0].clientY:0;},{passive:true});
  document.addEventListener("touchend",function(e){if(x0==null)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;
    if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.3){e.preventDefault();stepWallet(dx<0?1:-1);}},{passive:false});})();
var sr={q:"",k:"",per:"todo"};
function openSearch(q){
  if(q!=null)sr.q=q;
  var h='<div class="sbox">'+SRCH_ICON+'<input id="sQ" type="search" autocomplete="off" placeholder="Comercio, nota, categoría, persona o importe" value="'+esc(sr.q)+'"></div>';
  h+='<div class="chips" id="sK">'+[["","Todo"],["gasto","Gastos"],["ingreso","Ingresos"]].map(function(o){return '<button class="chip'+(sr.k===o[0]?" on":"")+'" data-k="'+o[0]+'">'+o[1]+'</button>';}).join("")+'<span class="sp"></span>'+[["todo","Siempre"],["12m","12 meses"],["año","Este año"]].map(function(o){return '<button class="chip'+(sr.per===o[0]?" on":"")+'" data-per="'+o[0]+'">'+o[1]+'</button>';}).join("")+'</div><div id="sRes"></div>';
  openPanel("Buscar",h);
  $("sheet").classList.add("full");
  var t=null;$("sQ").oninput=function(){clearTimeout(t);t=setTimeout(function(){sr.q=$("sQ").value;drawSearch();},120);};
  each("#sK [data-k]",function(b){b.onclick=function(){sr.k=b.dataset.k;each("#sK [data-k]",function(x){x.classList.toggle("on",x===b);});drawSearch();};});
  each("#sK [data-per]",function(b){b.onclick=function(){sr.per=b.dataset.per;each("#sK [data-per]",function(x){x.classList.toggle("on",x===b);});drawSearch();};});
  drawSearch();setTimeout(function(){var i=$("sQ");if(i)i.focus();},560);
}
function searchMatch(q){
  var toks=normN(q).split(" ").filter(Boolean);if(!toks.length)return null;
  var tests=toks.map(function(tk){
    var num=tk.replace(/€/g,"").replace(",",".");
    if(/^\d+(\.\d{1,2})?$/.test(num)){var v=parseFloat(num);return function(r,txt){return Math.abs(Math.abs(r.a)-v)<0.005||(" "+txt).indexOf(" "+tk)>=0;};}
    return function(r,txt){return (" "+txt).indexOf(" "+tk)>=0||txt.indexOf("-"+tk)>=0||txt.indexOf("("+tk)>=0;};
  });
  return function(r){var txt=normN((r.n||"")+" "+r.c+" "+(r.p||[]).join(" ")+" "+r.w);return tests.every(function(f){return f(r,txt);});};
}
function drawSearch(){
  var el=$("sRes");if(!el)return;
  var m=searchMatch(sr.q);
  if(!m){el.innerHTML='<div class="empty">Escribe para buscar en tus '+TX.length+' movimientos.<br>Ejemplos: <i>gimnasio</i>, <i>gasolina</i>, <i>mercadona</i>, <i>12,50</i></div>';return;}
  var from=sr.per==="año"?today().slice(0,4)+"-01-01":sr.per==="12m"?iso(new Date(Date.now()-365*864e5)):"";
  var rows=ALL().filter(function(r){return r.f>=from&&(!sr.k||r.t===sr.k)&&m(r);});
  var g=0,i=0;rows.forEach(function(r){if(r.t==="gasto")g-=r.a;else if(r.t==="ingreso")i+=r.a;});
  el.innerHTML='<div class="sres"><b>'+rows.length+'</b> movimiento'+(rows.length===1?"":"s")+(g?' · gastado <b class="neg">'+eur(g)+'</b>':'')+(i?' · ingresado <b class="pos">'+eur(i)+'</b>':'')+'</div>'+txList(rows,600,false);
  el.onclick=function(e){var x=e.target.closest(".tx[data-id]");if(!x)return;closeSheet();setTimeout(function(){openAdd(byId(x.dataset.id));},280);};bindLazy();
}
function bindSearch(scope){each(scope+" .srch",function(b){b.onclick=function(){openSearch();};});each(scope+" .gearb",function(b){b.onclick=function(){go("set");};});}

// =================== SUGERENCIAS AL AÑADIR ===================
// Aprende de tu historial: lo que más repites, lo que sueles apuntar este día de la semana y los pagos mensuales que tocan.
var _tpl=null,_tplAll=null;
function templates(){
  var a=ALL();if(_tpl&&_tplAll===a)return _tpl;
  var since=iso(new Date(Date.now()-365*864e5)),m={};
  a.forEach(function(r){
    if(r.f<since||r.link||!(r.t==="gasto"||r.t==="ingreso"||r.t==="inversion"))return;
    var k=r.c+"|"+normN(r.n)+"|"+r.w+"|"+(r.a<0?"-":"+");
    (m[k]=m[k]||{c:r.c,n:r.n,w:r.w,neg:r.a<0,t:r.t,rows:[]}).rows.push(r);   // ALL() va de más reciente a más antiguo
  });
  _tpl=Object.keys(m).map(function(k){var t=m[k],last=t.rows.slice(0,5).map(function(r){return Math.abs(r.a);}).sort(function(x,y){return x-y;});
    t.amt=last[Math.floor(last.length/2)];t.n365=t.rows.length;
    var ps={};t.rows.slice(0,4).forEach(function(r){var k2=(r.p||[]).slice().sort().join(", ");if(k2)ps[k2]=(ps[k2]||0)+1;});
    var bp=Object.keys(ps).sort(function(x,y){return ps[y]-ps[x];})[0];t.p=bp&&ps[bp]>=2?bp.split(", "):[];
    return t;});
  _tplAll=a;return _tpl;
}
function suggest(day,type,n){
  var d=new Date(day+"T12:00:00"),wd=d.getDay(),dom=d.getDate(),ym=day.slice(0,7),t90=iso(new Date(d.getTime()-90*864e5)),t180=iso(new Date(d.getTime()-183*864e5));
  return templates().filter(function(t){return t.n365>=2&&(!type||(type==="gasto")===t.neg);}).map(function(t){
    var r90=t.rows.filter(function(r){return r.f>=t90&&r.f<=day;}),since=Math.max(0,(d-new Date(t.rows[0].f+"T12:00:00"))/864e5);
    var wdf=r90.length>=4?r90.filter(function(r){return new Date(r.f+"T12:00:00").getDay()===wd;}).length/r90.length:0;
    var months={},doms=[];t.rows.forEach(function(r){if(r.f>=t180){months[r.f.slice(0,7)]=1;doms.push(+r.f.slice(8));}});
    doms.sort(function(x,y){return x-y;});var md=doms[Math.floor(doms.length/2)];
    var monthly=Object.keys(months).length>=3&&t.rows.length<=Object.keys(months).length*1.5+2;
    var due=monthly&&!t.rows.some(function(r){return r.f.slice(0,7)===ym;})&&dom>=md-3&&dom<=md+6;
    var s=r90.length+t.n365*0.15+wdf*r90.length*1.2+(due?20:0)-Math.min(since,120)/30;
    return {t:t,s:s,due:due};
  }).filter(function(x){return x.s>0.5;}).sort(function(x,y){return y.s-x.s;}).filter(function(x){var k=x.t.c+'|'+normN(x.t.n);if(this[k])return false;this[k]=1;return true;},{}).slice(0,n||8);
}
function catUsage(){var since=iso(new Date(Date.now()-183*864e5)),u={};ALL().forEach(function(r){if(r.f>=since)u[r.c]=(u[r.c]||0)+1;});return u;}
function notesFor(cat,type){return templates().filter(function(t){return t.c===cat&&(!type||(type==="gasto")===t.neg);}).map(function(t){return {t:t,s:t.rows.filter(function(r){return r.f>=iso(new Date(Date.now()-120*864e5));}).length*2+t.n365*0.3};}).sort(function(a,b){return b.s-a.s;}).filter(function(x){var k=normN(x.t.n);if(this[k])return false;this[k]=1;return true;},{}).slice(0,6);}
function chipTpl(x,i,kind){var t=x.t;return '<button class="sug'+(x.due?" due":"")+'" data-'+kind+'="'+i+'">'+catIco(t.c)+'<span>'+esc((t.n||t.c).split(" - ")[0])+'</span><b>'+eur(t.amt).replace(",00","")+'</b></button>';}

// =================== REVISIÓN DE CATEGORÍAS DUPLICADAS ===================
// "move": pasa a otra categoría solo los movimientos cuya nota encaja; "merge": junta toda la categoría en otra.
var CAT_FIX=[
 {id:"ali-fuera",t:"move",from:"Alimentación",re:"^(cena|telepizza|pizza|burger|kebab|cerveza|bebida|postre|resop|le smash|comida y bebida|comida de equipo|comida trabajo|comida area)",to:"Comidas y cenas fuera",def:false,why:"Son cenas, pizzas y bebidas: parecen comidas fuera de casa, no compra del súper. Márcalo si quieres separarlas."},
 {id:"ali",t:"merge",from:"Alimentación",to:"Supermercado",def:true,why:"Es lo mismo con dos nombres."},
 {id:"hog-upv",t:"move",from:"Hogar",re:"^matr[ií]cula",to:"Formación",def:true,why:"La matrícula de la UPV está en Hogar por error."},
 {id:"hog-tax",t:"move",from:"Hogar",re:"^(declaraci|certificado)",to:"Tasas e Impuestos",def:true,why:"Trámites (renta, certificados) que no son de la casa."},
 {id:"mob",t:"merge",from:"Mobiliario para el hogar",to:"Casa",def:true,why:"Muebles, aire acondicionado y reformas: todo es casa."},
 {id:"sal",t:"merge",from:"Salario neto",to:"Salario",def:true,why:"Desde mayo de 2026 la nómina se apunta como «Salario neto»: es la misma."},
 {id:"onl",t:"merge",from:"Online",to:"Compras",def:true,why:"«Online» es dónde compras (Amazon, AliExpress), no qué compras."},
 {id:"com-reg",t:"move",from:"Compras",re:"^regal",to:"Regalo",def:true,why:"Regalos apuntados como compras."},
 {id:"cp-gym",t:"move",from:"Cuidado personal",re:"gimnas",to:"Deporte y gimnasio",def:true,why:"El gimnasio tiene su propia categoría."},
 {id:"veh-seg",t:"move",from:"Vehículos",re:"seguro",to:"Seguro vehículo",def:true,why:"Seguro del coche."},
 {id:"veh-tr",t:"move",from:"Vehículos",re:"^(taxi|metro|emt|tren|recarga|moto)",to:"Transporte",def:true,why:"Taxis, metro, tren y motos compartidas son transporte."},
 {id:"veh-gas",t:"move",from:"Vehículos",re:"gasolin",to:"Gasolina",def:true,why:"Repostajes."},
 {id:"veh-tax",t:"move",from:"Vehículos",re:"^(impuesto|multa)",to:"Tasas e Impuestos",def:true,why:"Impuesto de circulación y multas."},
 {id:"veh-man",t:"move",from:"Vehículos",re:"^(limpieza|itv|baliza)",to:"Mantenimiento de vehículo",def:true,why:"Limpieza, ITV y accesorios."},
 {id:"veh-pea",t:"move",from:"Vehículos",re:"^peaje",to:"Parking y peajes",def:true,why:"Peajes."},
 {id:"veh-mon",t:"move",from:"Vehículos",re:"^monedas",to:"Parking y peajes",def:true,why:"Monedas para aparcar."},
 {id:"veh-cmp",t:"move",from:"Vehículos",re:"^compra",to:"Coche",def:true,why:"La compra del Audi Q3 (precio, IVA y gastos). Con esto «Vehículos» se queda vacía y desaparece."},
 {id:"inv-lot",t:"move",from:"Inversión",re:"^(loter|d[eé]cimo|euromill)",to:"Ocio y entretenimiento",def:true,why:"La lotería es consumo, no inversión."}
];
function catFixMatches(f,rows){var re=f.re?new RegExp(f.re):null;return rows.filter(function(r){return r.c===f.from&&(!re||re.test(normN(r.n)));});}
function catFixList(on){
  // simula en orden: solo lo marcado cambia los datos, así cada número es el real con lo que tienes marcado
  var rows=ALL().map(function(r){return {id:r.id,c:r.c,n:r.n,a:r.a};}),out=[];
  CAT_FIX.forEach(function(f){var m=catFixMatches(f,rows);if(!m.length)return;var sum=m.reduce(function(s,r){return s+Math.abs(r.a);},0);out.push({f:f,n:m.length,sum:sum});if(!on||on[f.id])m.forEach(function(r){r.c=f.to;});});
  return out;
}
function inferCatRules(){
  if(!S.ui.catFixDone||S.ui.catRules)return;
  S.ui.catRules=CAT_FIX.filter(function(f){if(f.t!=="move")return false;var re=new RegExp(f.re);
    return TX.some(function(r){return r.c===f.to&&r.ml&&r.ml.c===f.from&&re.test(normN(r.n));});}).map(function(f){return f.id;});
  commit([],[],true,true);
}
function catRulesCard(){
  var on=S.ui.catRules||[],al=Object.keys(S.alias||{});if(!on.length&&!al.length)return "";
  return '<div class="sub" style="margin:10px 0 4px">Al importar de Money Lover se aplica solo:</div>'+al.map(function(k){return '<div class="rul">'+catIco(S.alias[k])+'<span>«'+esc(k)+'» pasa a <b>'+esc(S.alias[k])+'</b></span></div>';}).join("")+
    CAT_FIX.filter(function(f){return on.indexOf(f.id)>=0;}).map(function(f){return '<div class="rul">'+catIco(f.to)+'<span>'+esc(f.from)+' con nota tipo «'+esc(f.re.replace(/[\^()]/g,"").split("|").slice(0,3).join(", ")+"…")+'» pasa a <b>'+esc(f.to)+'</b></span><button data-rof="'+f.id+'">Quitar</button></div>';}).join("");
}
function oldInstall(){
  var st=window.navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);if(!st)return false;
  var d=document.createElement("div");d.style.cssText="position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden";document.body.appendChild(d);var hh=d.offsetHeight;d.remove();
  return hh===0&&screen.height>=780&&window.innerHeight<screen.height-24;
}
function fullBanner(){if(!oldInstall())return "";return '<div class="rvb warnb" id="fullb">'+ICO("warning")+'<span><b>Activa la pantalla completa</b><small>La franja negra de abajo está fuera de la app: hay que volver a añadir Finapp una vez</small></span><b class="go2">Cómo</b></div>';}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#fullb");if(t)go("set");});
function oldInstallCard(){
  if(!oldInstall())return "";
  return '<div class="card warnc"><div class="wch">'+tile("warning","#F2C94C")+'<b>Falta activar la pantalla completa</b></div><p>Tu icono de Finapp se creó con una versión antigua y el iPhone le sigue reservando la franja negra de abajo. Para arreglarlo hay que volver a añadirla una vez:</p><ol><li><b>Hacer copia ahora</b> (aquí abajo) y guárdala en iCloud Drive › Finapp › 1 Copias.</li><li>Abre <b>lazaromateo.github.io/finapp</b> en Safari › Compartir › <b>Añadir a pantalla de inicio</b>.</li><li>Abre el icono nuevo › <b>Traer mis datos</b> › elige esa copia.</li><li>Comprueba que está todo y borra el icono antiguo.</li></ol></div>';
}
function catFixBanner(){
  if((S.ui.catFixDone&&S.ui.catFixDone2)||!TX.length)return "";
  var l=catFixList();if(!l.length)return "";
  return '<div class="rvb" id="cfb">'+ICO("broom")+'<span><b>Categorías duplicadas</b><small>He encontrado '+l.length+' arreglos para ordenar tus categorías</small></span><b class="go2">Revisar</b></div>';
}
function openCatFix(){
  var on={};CAT_FIX.forEach(function(f){on[f.id]=f.def;});
  var l=catFixList(on);
  if(!l.length){toast("Tus categorías ya están ordenadas ✓");return;}
  var h='<div class="sub" style="margin:0 0 10px">Marca lo que quieres ordenar. Lo que vuelva de Money Lover con el nombre antiguo se traducirá solo. Antes se guarda una copia en el móvil por si quieres volver atrás.</div>';
  h+=l.map(function(x,i){var f=x.f;return '<label class="cfx"><input type="checkbox" data-cf="'+i+'"'+(f.def?" checked":"")+'><div><div class="cft">'+catIco(f.from)+'<b>'+esc(f.from)+'</b>'+ICO("caret-right")+catIco(f.to)+'<b>'+esc(f.to)+'</b></div><small data-cfn="'+f.id+'">'+(f.t==="move"?"Solo una parte · ":"Toda la categoría · ")+x.n+' movimiento'+(x.n===1?"":"s")+' · '+eur0(x.sum)+'</small><p>'+esc(f.why)+'</p></div></label>';}).join("");
  h+='<button class="btn" id="cfGo">Ordenar categorías</button><button class="btn sec" id="cfNo">Ahora no</button>';
  openPanel("Ordenar categorías",h);
  each("#sheet [data-cf]",function(c){c.onchange=function(){on[l[+c.dataset.cf].f.id]=c.checked;catFixList(on).forEach(function(x){var el=document.querySelector('#sheet [data-cfn="'+x.f.id+'"]');if(el)el.textContent=(x.f.t==="move"?"Solo una parte · ":"Toda la categoría · ")+x.n+" movimiento"+(x.n===1?"":"s")+" · "+eur0(x.sum);});};});
  $("cfNo").onclick=function(){S.ui.catFixDone=S.ui.catFixDone2=true;commit([],[],true,true);closeSheet();rerender();};
  $("cfGo").onclick=function(){
    var sel=[];each("#sheet [data-cf]",function(c){if(c.checked)sel.push(l[+c.dataset.cf].f);});
    if(!sel.length){toast("No has marcado nada");return;}
    send({op:"snapshot",name:"antes-de-ordenar-categorias"});
    var ch={},n=0;
    sel.forEach(function(f){
      var cur=TX.map(function(r){return ch[r.id]||r;});
      catFixMatches(f,cur).forEach(function(r){var r2=ch[r.id]||clone(r);r2.c=f.to;if(f.t==="move"&&r2.src==="ml")r2.edited=true;ch[r.id]=r2;n++;});
      if(!S.cats.some(function(c){return c.name===f.to;})){var fc=catObj(f.from);S.cats.push({name:f.to,icon:"•",type:fc.type||"gasto",hidden:false});}
      if(f.t==="merge"){S.alias[f.from]=f.to;Object.keys(S.alias).forEach(function(k){if(S.alias[k]===f.from)S.alias[k]=f.to;});S.cats=S.cats.filter(function(c){return c.name!==f.from;});_cm={};}
    });
    S.ui.catFixDone=S.ui.catFixDone2=true;
    // las categorías que se quedan sin movimientos dejan de salir
    var left=TX.map(function(r){return ch[r.id]||r;});sel.forEach(function(f){if(!left.some(function(r){return r.c===f.from;}))S.cats.forEach(function(c){if(c.name===f.from)c.hidden=true;});});
    S.ui.catRules=(S.ui.catRules||[]).concat(sel.filter(function(f){return f.t==="move";}).map(function(f){return f.id;})).filter(function(v,i,a){return a.indexOf(v)===i;});
    commit(Object.keys(ch).map(function(k){return ch[k];}),[],true,true);
    closeSheet();rerender();toast(Object.keys(ch).length+" movimientos ordenados ✓",3500);
  };
}

// =================== RESUMEN DE IMPORTACIÓN Y CUADRE ===================
function fd(f){return f.split("-").reverse().join("/");}
function impRow(o,id){return '<div class="tx"'+(id?' data-id="'+id+'"':'')+'><div class="ic">'+catIco(o.c)+'</div><div class="t"><div>'+esc(o.n||o.c)+'</div><small>'+fd(o.f)+' · '+esc(o.c)+' · '+esc(short(o.w))+(o.p&&o.p.length?' · 👥 '+esc(o.p.join(", ")):'')+'</small></div><div class="a '+(o.a<0?"":"pos")+'">'+eur(o.a)+'</div></div>';}
function impList(ids,total){var rs=ids.map(byId).filter(Boolean),sh=rs.slice(0,100);return sh.map(function(r){return impRow(r,r.id);}).join("")+((total||rs.length)>sh.length?'<div class="empty">… y '+((total||rs.length)-sh.length)+' más</div>':'');}
function openImport(){
  var R=BOOT.meta.lastImport;if(!R)return;
  var C=R.counts||{},cnt=function(k){return C[k]!=null?C[k]:(R[k]||[]).length;};
  var h='<div class="sub">'+esc(R.when)+' · '+R.n+' movimientos en el archivo'+(R.skipped?' · '+R.skipped+' filas ignoradas':'')+'</div>';
  var dups=(R.dups||[]).filter(function(d){return byId(d.app)&&byId(d.ml)&&S.notDup.indexOf(d.app+"|"+d.ml)<0;});
  if(dups.length)h+='<div class="card warn"><h2>⚠️ ¿Es el mismo movimiento? ('+dups.length+')</h2><div class="sub" style="margin:0 0 6px">Esto que llega de Money Lover se parece mucho a algo que apuntaste en la app con otro importe o fecha. Si es lo mismo, únelos y quedará uno solo.</div>'+dups.map(function(d,k){var a=byId(d.app),m=byId(d.ml);return '<div class="dup"><div class="l2">En la app</div>'+impRow(a)+'<div class="l2">En Money Lover</div>'+impRow(m)+'<div class="row3"><button data-mg="'+k+'" data-keep="app">Unir: vale el de la app</button><button data-mg="'+k+'" data-keep="ml">Unir: vale el de Money Lover</button><button data-nd="'+k+'" class="ghost">No, son distintos</button></div></div>';}).join("")+'</div>';
  h+='<div class="card"><h2>¿Cuadra con Money Lover?</h2>'+(R.recon||[]).map(function(c){
    var diff=Math.round((c.app-c.ml)*100)/100,ok=Math.abs(diff)<0.01,o='<div class="rc"><div class="r"><b>'+walIco(walletObj(c.w))+' '+esc(short(c.w))+'</b><span class="'+(ok?"pos":"neg")+'">'+(ok?"✓ Cuadra":"Diferencia "+eur(diff))+'</span></div><div class="r mut"><span>Money Lover '+eur(c.ml)+'</span><span>App '+eur(c.app)+'</span></div><small class="mut">Del '+fd(c.from)+' al '+fd(c.to)+'</small>';
    if(!ok){
      if(c.onlyIds.length&&Math.abs(c.onlyApp)>=0.005)o+='<details><summary>Apuntado solo en la app: '+eur(c.onlyApp)+' ('+c.onlyIds.length+')</summary>'+impList(c.onlyIds)+'</details>';
      if(c.adjIds.length)o+='<details><summary>Ajustado aquí con otro importe o cuenta: '+eur(c.adj)+' ('+c.adjIds.length+')</summary>'+impList(c.adjIds)+'</details>';
      if(Math.abs(c.kept)>=0.005)o+='<div class="mut" style="font-size:13px">Editados aquí que ya no están en Money Lover: '+eur(c.kept)+'</div>';
      if(Math.abs(c.rest)>=0.01)o+='<div class="neg" style="font-size:13px">Sin explicar: '+eur(c.rest)+'</div>';
    }
    return o+'</div>';}).join("")+'<div class="sub" style="margin:6px 0 0">Calculado en el momento de importar.</div></div>';
  var sec=[["✅","Iguales que ya tenías",null,R.same],["🆕","Nuevos de Money Lover","added"],["🔗","Apuntados en los dos sitios (unidos solos)","linked"],["✏️","Cambiados en Money Lover","modified"],["🤝","Ajustados igual aquí y allí","updated"],["🗑️","Borrados en Money Lover","removed"],["📌","Editados aquí y cambiados o borrados allí (se queda tu versión)","kept"]];
  if(R.moved)sec.push(["🏷️","Recolocados con tus reglas de categorías",null,R.moved]);
  h+='<div class="card"><h2>Qué ha pasado</h2>'+sec.map(function(x){
    var n=x[2]?cnt(x[2]):x[3];if(!n&&x[2])return "";
    var head='<span>'+x[0]+' '+x[1]+'</span><b>'+n+'</b>';
    if(!x[2]||!n)return '<div class="r ln">'+head+'</div>';
    var body=x[2]==="removed"?R.removed.slice(0,100).map(function(o){return impRow(o);}).join(""):x[2]==="modified"?R.modified.slice(0,100).map(function(m){var r=byId(m.id);return r?impRow(r,r.id)+'<div class="was">Antes: '+fd(m.before.f)+' · '+esc(m.before.c)+' · '+eur(m.before.a)+(m.keptMine?' · <b>se mantiene tu ajuste</b>':'')+'</div>':"";}).join(""):impList(R[x[2]],n);
    return '<details><summary class="r ln">'+head+'</summary>'+body+'</details>';}).join("")+'</div>';
  if(BOOT.meta.canUndo)h+='<button class="btn sec" id="undoImp">↩︎ Deshacer esta importación</button>';
  openPanel("Importación de Money Lover",h);
  var sh=$("sheet");
  Array.prototype.forEach.call(sh.querySelectorAll("[data-mg]"),function(b){b.onclick=function(){mergeDup(dups[+b.dataset.mg],b.dataset.keep);};});
  Array.prototype.forEach.call(sh.querySelectorAll("[data-nd]"),function(b){b.onclick=function(){var d=dups[+b.dataset.nd];S.notDup.push(d.app+"|"+d.ml);commit([],[],true,true);openImport();};});
  Array.prototype.forEach.call(sh.querySelectorAll(".tx[data-id]"),function(el){el.onclick=function(){closeSheet();setTimeout(function(){openAdd(byId(el.dataset.id));},280);};});
  if($("undoImp"))$("undoImp").onclick=function(){twoTap($("undoImp"),"Toca otra vez para deshacer",function(){closeSheet();send({op:"undoImport"});});};
}
function mergeDup(d,keep){
  var a=byId(d.app),m=byId(d.ml);if(!a||!m)return;
  var r=clone(a);
  if(keep==="ml"){r.f=m.f;r.a=m.a;r.c=m.c;r.n=m.n;r.w=m.w;r.t=m.t;}
  var same=r.f===m.f&&Math.abs(r.a-m.a)<0.005&&r.c===m.c&&r.n===m.n&&r.w===m.w;
  if(!same||(r.p&&r.p.length))r.edited=true;else delete r.edited;
  commit([r],[m.id],false,false,[{to:a.id,from:m.id}]);
  var x=byId(a.id);if(x)x.ml={f:m.f,a:m.a,c:m.c,w:m.w,n:m.n};
  toast("Unidos: queda uno solo");rerender();openImport();
}

var current="home",prevView="home";
var DATAV=0,_rv={};
function viewSig(v){return DATAV+"|"+JSON.stringify(({home:[homeRange,homeAll],tx:tx,an:an,bud:[bud,plan]})[v]||Math.random());}
function moveInd(v){var b=document.querySelector('.tabbar [data-v="'+v+'"]'),ind=document.querySelector(".tabbar .ind");if(!ind)return;
  if(!b){ind.style.opacity="0";return;}var r=b.getBoundingClientRect(),p=b.parentNode.getBoundingClientRect(),w=Math.min(r.width-4,74);
  ind.style.opacity="1";ind.style.width=w+"px";ind.style.transform="translateX("+(r.left-p.left+(r.width-w)/2)+"px)";}
function go(v){
  if(v!=="bud")xClose();
  var from=current;
  if(v==="set"&&current!=="set"){prevView=current;if(!window.__keepPg)setPage=null;}window.__keepPg=false;current=v;
  var el=$("v-"+v),old=$("v-"+from);
  // Ajustes: entra desde la derecha por encima de la pantalla actual, y al volver sale hacia la derecha
  if((v==="set"||from==="set")&&from!==v){
    var push=v==="set",top=push?el:old,under=push?old:el;
    if(_rv[v]!==viewSig(v)||!el.innerHTML){current=v;rerender();}
    scrollTop0();under.classList.add("on");el.classList.add("on");top.classList.add(push?"pushin":"pushout");under.classList.add(push?"under":"unders");
    each(".tabbar [data-v]",function(b){b.classList.toggle("on",b.dataset.v===v);});moveInd(v);$("fab").classList.toggle("gone",v==="set");$("fab").classList.remove("mini");
    setTimeout(function(){top.classList.remove("pushin","pushout");under.classList.remove("under","unders");if(!push)old.classList.remove("on");else under.classList.remove("on");},520);
    return;
  }
  each(".view",function(x){x.classList.toggle("on",x===el);});each(".tabbar [data-v]",function(b){b.classList.toggle("on",b.dataset.v===v);});moveInd(v);
  $("fab").classList.remove("mini");$("fab").classList.toggle("gone",v==="set"||(v==="bud"&&plFab()));
  if(_rv[v]!==viewSig(v)||!el.innerHTML)rerender();
  var ord=["home","tx","an","bud","set"],dir=ord.indexOf(v)>=ord.indexOf(window._lastTab||"home")?"vin":"vinl";window._lastTab=v;
  el.classList.remove("vin","vinl");void el.offsetWidth;el.classList.add(dir);
  scrollTop0();
}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#eyeB");if(!t)return;S.ui.priv=!S.ui.priv;applyPriv();t.innerHTML=ICO(S.ui.priv?"eye-slash":"eye");commit([],[],true,true);});
function rerender(){({home:renderHome,tx:renderTx,an:renderAn,bud:renderBud,set:renderSet})[current]();_rv[current]=viewSig(current);}
each(".tabbar [data-v]",function(b){b.onclick=function(){go(b.dataset.v);};});
$("fab").onclick=function(){openAdd(null);};
(function(){var m=$("main"),f=$("fab"),last=0,tk=false;
  m.addEventListener("scroll",function(){if(tk)return;tk=true;requestAnimationFrame(function(){tk=false;var y=m.scrollTop;
    if(current==="bud"){var xh=document.querySelector("#v-bud .xhd");if(xh)xh.classList.toggle("stk",xh.getBoundingClientRect().top<=(parseFloat(getComputedStyle(xh).top)||0)+1);}
    if(y>60&&y>last+6)f.classList.add("mini");else if((y<40||y<last-10)&&!(current==="bud"&&(plan.tab==="cua"||plan.tab==="tab")))f.classList.remove("mini");last=y;});},{passive:true});})();

var setChanged=ensureSettings();
var gen=runRecurring();
if(gen.length||setChanged)commit(gen,[],true);
applyPriv();

try{migrate112();}catch(e){}
try{planInit();}catch(e){}
renderHome();
if(S.ui.start==="tx"&&TX.length){go("tx");}
send({op:"ready",n:TX.length});
if(BOOT.meta.showImport&&BOOT.meta.lastImport)setTimeout(openImport,300);
else if(BOOT.meta.notice)setTimeout(function(){toast(BOOT.meta.notice,5000);},400);
else if(gen.length)setTimeout(function(){toast(gen.length+" recurrente"+(gen.length>1?"s":"")+" apuntado"+(gen.length>1?"s":""));},2300);

window.addEventListener("resize",function(){moveInd(current);});setTimeout(function(){moveInd(current);},80);
