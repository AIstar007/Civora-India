const services=[
 ['verify','◈','VerifyLoop','Track a scholarship','Check NSP schemes, register and apply.'],
 ['notices','≋','NoticeDelta','Review notice changes','Read announcements from the National Scholarship Portal.'],
 ['lift','⇅','LiftCheck','Check step-free access','Find published lift entrances on the Delhi Metro.'],
 ['cool','☼','CoolStop','Find drinking water','Check Delhi weather and find water points.'],
 ['recall','⊙','RecallLens','Search FSSAI food recalls','Search India’s official food recall register.'],
 ['community','◎','Community Connect','Lodge or track a grievance','Reach the authority or save a station observation.']
];
const places=[
  ['Kashmere Gate · Line 6, lift 2C near gate 6','Lothian Road / G.T. Road','lift'],
  ['Chandni Chowk · Lift 2 near gate 2','Delhi Public Library','lift']
];
const nsp='<a href="https://scholarships.gov.in/">National Scholarship Portal ↗</a>';
const app=document.querySelector('#app');
let state={cases:[],reports:{}};
try {
  const saved=localStorage.getItem('civora.v2');
  const previous=JSON.parse(saved||localStorage.getItem('civora.v1')||'{}');
  state.cases=(previous.cases||[]).filter(c=>schemes[c.id] && stages[c.stage]);
  if(saved)state.reports=previous.reports||{};
}catch{}
function save(){let persisted=true;try{localStorage.setItem('civora.v2',JSON.stringify(state))}catch{persisted=false;alert('Device storage is unavailable. Changes will last for this session.')}render();return persisted}
function opt(items,current){return items.map((v,i)=>'<option value="'+i+'" '+(i===current?'selected':'')+'>'+v+'</option>').join('')}
function hero(group,title,desc){
  const index=services.findIndex(service=>service[2]===group);
  const art=index<0?'':'<img class="service-print" src="print-'+index+'.webp" alt="">';
  return '<section class="hero" style="--accent:'+(accents[index]||'#c4adff')+'"><div><small>'+group+'</small><h1>'+title+'</h1><p>'+desc+'</p></div>'+art+'</section>';
}
function card(s){return '<a class="card" data-service="'+s[0]+'" href="#'+s[0]+'"><span class="arrow">↗</span><span class="symbol">'+s[1]+'</span><small>'+s[2]+'</small><h3>'+s[3]+'</h3><p>'+s[4]+'</p></a>'}
function tracker(){
  return catalogPanel('schemes')+scholarshipActions()+'<h2>Track on this device</h2><form id="track"><label for="scheme">PM-USP CSSS · 2026–27</label><select id="scheme">'+opt(schemes.map(s=>s.name))+'</select><button>Track application</button></form>'+state.cases.map(c=>
    '<article><small>Self-reported stage</small><h3>'+schemes[c.id].name+'</h3><label for="stage'+c.id+'">Current stage</label><select id="stage'+c.id+'" data-scheme="'+c.id+'">'+opt(stages,c.stage)+'</select><p>'+actions[c.stage]+'</p><strong>Published deadline · '+(deadline(c.id,c.stage)||'No reviewed date for this stage')+'</strong><p>Snapshot from 30 Nov 2026 · '+sourceLink('schemes','Check current dates')+'</p></article>').join('');
}
let reportReceipt=null;
function facilities(type){return catalogPanel('stations')+'<h2>My station observations</h2><p>Published access points. Confirm service with DMRC before travel. Personal observations expire after six hours.</p>'+sourceLink('access','Official station access guide')+sourceLink('metro','Contact Delhi Metro')+places.map(([name,kind,service],i)=>{if(service!==type)return '';const r=state.reports[i];return '<article><small>'+kind+'</small><h3>'+name+'</h3>'+mapSearch(name.split(' · ')[0]+' metro station Delhi','Station map')+'<p>Latest personal observation</p><strong data-facility="'+i+'" aria-live="polite">'+availability(r,Date.now())+'</strong><p>'+(r?'Last self-report · '+new Date(r.time).toLocaleString():'No observation recorded.')+'</p>'+(reportReceipt?.place===i?'<p class="receipt" id="report-receipt" tabindex="-1">✓ '+(reportReceipt.persisted?'Observation saved on this device.':'Observation recorded for this session.')+'</p>':'')+'<a href="#community/'+i+'">Record observation →</a></article>'}).join('')}
function community(i){return contactDesk()+'<h2>Personal station observation</h2><form id="report"><p>Only you can see this note on this device. To reach an operator, use the official contact above.</p><label for="place">Delhi Metro entrance</label><select id="place">'+opt(places.map(p=>p[0]),i)+'</select><fieldset class="conditions"><legend>Observed condition</legend><label><input type="radio" name="condition" value="Available" required> Available</label><label><input type="radio" name="condition" value="Unavailable"> Unavailable</label><label><input type="radio" name="condition" value="Unknown"> Unknown</label></fieldset><button>Save observation</button></form>'}
function render(){const [route,arg]=location.hash.slice(1).split('/');const s=services.find(v=>v[0]===route);
if(!s && route!=='sources'){app.innerHTML=printDeck()+'<div id="saved-list">'+shortcuts()+'</div><section id="directory"><h2>Service directory</h2>'+directoryTools()+'<div class="grid">'+services.map(card).join('')+'</div><button id="clear-directory" hidden>Clear filters</button></section>';refreshDirectory();return}
app.innerHTML='<a class="back" href="#home">← Service directory</a>'+(s?hero(s[2],s[3],s[4]):hero('Research','Source notes','Coverage and evidence behind this pilot.'))+
(route==='verify'?tracker():route==='notices'?realNotices():route==='community'?community(Number(arg)):route==='recall'?foodLookup():route==='cool'?waterDirectory():route==='lift'?facilities(route):publicSources());
loadFeed(app.querySelector('[data-feed]'));
startCatalog(app.querySelector('[data-catalog]'));
if (s) {
  const i = services.indexOf(s);
  currentStop = i;
  const next = services[(i+1)%services.length];
  app.insertAdjacentHTML('beforeend','<nav class="district-nav" aria-label="Neighborhood stops"><a href="#home">← Back to the neighborhood</a><a href="#'+next[0]+'">Next stop · '+stops[(i+1)%stops.length][0]+' →</a></nav>');
}
}
app.onsubmit=e=>{e.preventDefault();const id=e.target.id;if(id==='track'){const n=Number(document.querySelector('#scheme').value);if(!state.cases.some(c=>c.id===n))state.cases.push({id:n,stage:0});save();document.querySelector('#stage'+n).focus()}if(id==='report'){const n=Number(document.querySelector('#place').value);state.reports[n]={state:e.target.elements.condition.value,time:Date.now()};const persisted=save();reportReceipt={place:n,persisted};location.hash=places[n][2]+'/report-'+n}};
app.onchange=e=>{if(e.target.dataset.scheme!==undefined){const n=Number(e.target.dataset.scheme);state.cases.find(c=>c.id===n).stage=Number(e.target.value);save();document.querySelector('#stage'+n).focus()}};
app.onclick=e=>{if(e.target.dataset.refresh)loadFeed(app.querySelector('[data-feed]'))};
window.onhashchange=()=>{if(reportReceipt && location.hash!=='#'+places[reportReceipt.place][2]+'/report-'+reportReceipt.place)reportReceipt=null;render();if(!matchMedia('(prefers-reduced-motion: reduce)').matches && app.animate)app.animate([{opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});if(location.hash==='#directory'){document.querySelector('#directory').scrollIntoView()}else if(document.getElementById('report-receipt')){document.getElementById('report-receipt').focus()}else if(/^#verify\/[0-2]$/.test(location.hash)){focusCase()}else{window.scrollTo(0,0);app.tabIndex=-1;app.focus({preventScroll:true})}};function focusCase(){(document.getElementById('stage'+location.hash.slice(-1))||document.getElementById('scheme'))?.focus()}
function refreshAvailability() {
  for (const label of document.querySelectorAll('[data-facility]')) {
    const value = availability(state.reports[label.dataset.facility],Date.now());
    if (label.textContent !== value) label.textContent = value;
  }
}
window.setInterval(refreshAvailability,60000);
render();

if(/^#verify\/[0-2]$/.test(location.hash))focusCase();


function updateNavigation(){
 const home=['','#home','#directory'].includes(location.hash);
 document.querySelectorAll('nav a').forEach((link,i)=>{
  if(i===0?home:location.hash==='#sources')link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 });
 const section=services.find(s=>'#'+s[0]===location.hash.split('/')[0]);
 document.title=(section?section[2]:location.hash==='#sources'?'Source notes':'Community desk')+' | Civora';
}
addEventListener('hashchange',updateNavigation);updateNavigation();
