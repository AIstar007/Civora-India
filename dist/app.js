const services=[
 ['verify','◈','VerifyLoop','Track a scholarship','Find the next handoff and its deadline.'],
 ['notices','≋','NoticeDelta','Review notice changes','See which applications a revision affects.'],
 ['lift','⇅','LiftCheck','Check step-free access','Review recent lift observations by entrance.'],
 ['cool','☼','CoolStop','Find water and shade','Check availability at pilot facilities.'],
 ['recall','⊙','RecallLens','Check a product batch','Compare the label with a recall record.'],
 ['community','◎','Community Connect','Record an observation','Update the facility desk with a timestamp.']
];
const places=[['Market station · East entrance','Lift','lift'],['Market station · West entrance','Lift','lift'],['Market square · Water point','Drinking water','cool'],['Library courtyard · Rest area','Shade and seating','cool']];
const nsp='<a href="https://scholarships.gov.in/">National Scholarship Portal ↗</a>';
const app=document.querySelector('#app');
let state={cases:[],reports:{},revised:false};
try{Object.assign(state,JSON.parse(localStorage.getItem('civora.v1')||'{}'))}catch{}
function save(){let persisted=true;try{localStorage.setItem('civora.v1',JSON.stringify(state))}catch{persisted=false;alert('Device storage is unavailable. Changes will last for this session.')}render();return persisted}
function opt(items,current){return items.map((v,i)=>'<option value="'+i+'" '+(i===current?'selected':'')+'>'+v+'</option>').join('')}
function hero(group,title,desc){
  const index=services.findIndex(service=>service[2]===group);
  const art=index<0?'':'<img class="service-print" src="print-'+index+'.webp" alt="">';
  return '<section class="hero" style="--accent:'+(accents[index]||'#c4adff')+'"><div><small>'+group+'</small><h1>'+title+'</h1><p>'+desc+'</p></div>'+art+'</section>';
}
function card(s){return '<a class="card" data-service="'+s[0]+'" href="#'+s[0]+'"><span class="arrow">↗</span><span class="symbol">'+s[1]+'</span><small>'+s[2]+'</small><h3>'+s[3]+'</h3><p>'+s[4]+'</p></a>'}
function tracker(){const practiceRoute = location.hash === '#verify/practice';return '<h2>My applications</h2><form id="track"><label for="scheme">Scholarship and application type</label><select id="scheme">'+opt(schemes.map(s=>s.name),practiceRoute ? 2 : 0)+'</select><button>Track application</button></form>'+state.cases.map(c=>'<article><small>Self-reported stage</small><h3>'+schemes[c.id].name+'</h3><label for="stage'+c.id+'">Current stage</label><select id="stage'+c.id+'" data-scheme="'+c.id+'">'+opt(stages,c.stage)+'</select><p>'+actions[c.stage]+'</p><strong>Deadline · '+(deadline(c.id,c.stage,state.revised)||'No date recorded for this stage')+'</strong>'+(c.id===2 && c.stage===0 && state.revised ? dateComparison() : '')+'<p>'+(c.id===2?'<a href="#notices">Practice notice history →</a>':'Snapshot checked 30 Nov 2026 · '+nsp)+'</p></article>').join('')}
function dateComparison() {
  return '<dl class="dates"><div><dt>Previous deadline</dt><dd>1 Dec 2026</dd></div><div><dt>Revised deadline</dt><dd>8 Dec 2026</dd></div></dl>';
}

function practiceNotice() {
  const application = state.cases.find(item => item.id === 2);
  let impact = 'You can track this example in VerifyLoop.';
  if (application && application.stage === 0) {
    impact = state.revised ? 'Your tracked practice application now uses the revised deadline.' : 'Applying this revision will update your tracked practice application.';
  } else if (application) {
    impact = 'Your tracked application is at the '+stages[application.stage]+' stage. This revision applies only to Preparing.';
  }
  const link = application ? 'Open my practice application' : 'Set up the practice application';
  const action = state.revised ? '<h4 id="revision-result" tabindex="-1">Revision applied</h4>' : '<button id="apply">Apply example revision</button>';
  return '<article class="notice"><small>Practice record</small><h3>Practice scholarship</h3><p>Student application window · Preparing stage</p>'+dateComparison()+action+'<p>'+impact+'</p><a href="#verify/practice">'+link+' →</a></article>';
}
function notices() {
  return '<h2>Scholarship notices</h2>'+practiceNotice()+'<article><small>NSP · 30 Nov 2026 snapshot</small><h3>PM-USP CSSS application windows</h3><p>Fresh applications close 30 Nov. Renewal deadlines are 31 Oct for students, 15 Nov for institutes and 30 Nov for L2 verification.</p>'+nsp+'</article>';
}
let reportReceipt=null;
function facilities(type){return '<h2>Example facilities</h2><p>Fictional locations. Observations on this device expire after six hours.</p>'+places.map(([name,kind,service],i)=>{if(service!==type)return '';const r=state.reports[i];return '<article><small>'+kind+'</small><h3>'+name+'</h3><strong data-facility="'+i+'" aria-live="polite">'+availability(r,Date.now())+'</strong><p>'+(r?'Last self-report · '+new Date(r.time).toLocaleString():'No observation recorded.')+'</p>'+(reportReceipt?.place===i?'<p class="receipt" id="report-receipt" tabindex="-1">✓ '+(reportReceipt.persisted?'Observation saved on this device.':'Observation recorded for this session.')+'</p>':'')+'<a href="#community/'+i+'">Record observation →</a></article>'}).join('')}
function community(i){return '<h2>Local field report</h2><form id="report"><p>Practice reports are visible on this device. Record only what you observed.</p><label for="place">Example facility</label><select id="place">'+opt(places.map(p=>p[0]),i)+'</select><fieldset class="conditions"><legend>Observed condition</legend><label><input type="radio" name="condition" value="Available" required> Available</label><label><input type="radio" name="condition" value="Unavailable"> Unavailable</label><label><input type="radio" name="condition" value="Unknown"> Unknown</label></fieldset><button>Save observation</button></form>'}
function batch(){return '<h2>Batch lookup</h2><form id="batch"><p>Coverage: one fictional recall for Demo Oats, lot DX-041. Check real recalls through <a href="https://foscos.fssai.gov.in/">FoSCoS ↗</a>.</p><label for="product">Product name</label><input required id="product" placeholder="Demo Oats"><label for="lot">Batch or lot number</label><input required id="lot" placeholder="DX-041"><button type="submit">Check batch</button><button class="secondary" id="sample-batch" type="button">Fill example batch</button><output id="result" aria-live="polite"></output></form>'}
function render(){const [route,arg]=location.hash.slice(1).split('/');const s=services.find(v=>v[0]===route);
if(!s && route!=='sources'){app.innerHTML=printDeck()+'<div id="saved-list">'+shortcuts()+'</div><section id="directory"><h2>Service directory</h2>'+directoryTools()+'<div class="grid">'+services.map(card).join('')+'</div><button id="clear-directory" hidden>Clear filters</button></section>';refreshDirectory();return}
app.innerHTML='<a class="back" href="#home">← Service directory</a>'+(s?hero(s[2],s[3],s[4]):hero('Research','Source notes','Coverage and evidence behind this pilot.'))+
(route==='verify'?tracker():route==='notices'?notices():route==='community'?community(Number(arg)):route==='recall'?batch():s? facilities(route):'<article><h3>Scholarships</h3><p>Manually reviewed NSP announcements for fresh and renewal PM-USP CSSS cases. Confirm subsequent changes with the portal.</p>'+nsp+'</article><article><h3>Local services and recalls</h3><p>Fictional facilities and a fictional batch demonstrate freshness and exact matching. No live outage, water or recall feed is connected.</p><a href="research.html">Read implementation research →</a></article>');
if (s) {
  const i = services.indexOf(s);
  currentStop = i;
  const next = services[(i+1)%services.length];
  app.insertAdjacentHTML('beforeend','<nav class="district-nav" aria-label="Neighborhood stops"><a href="#home">← Back to the neighborhood</a><a href="#'+next[0]+'">Next stop · '+stops[(i+1)%stops.length][0]+' →</a></nav>');
}
}
app.onsubmit=e=>{e.preventDefault();const id=e.target.id;if(id==='track'){const n=Number(document.querySelector('#scheme').value);if(!state.cases.some(c=>c.id===n))state.cases.push({id:n,stage:0});save();document.querySelector('#stage'+n).focus()}if(id==='report'){const n=Number(document.querySelector('#place').value);state.reports[n]={state:e.target.elements.condition.value,time:Date.now()};const persisted=save();reportReceipt={place:n,persisted};location.hash=places[n][2]+'/report-'+n}if(id==='batch')document.querySelector('#result').textContent=recall(document.querySelector('#product').value,document.querySelector('#lot').value)?'Exact match in the fictional recall record.':'No match in the example dataset. Product safety is unknown.'};
app.onchange=e=>{if(e.target.dataset.scheme!==undefined){const n=Number(e.target.dataset.scheme);state.cases.find(c=>c.id===n).stage=Number(e.target.value);save();document.querySelector('#stage'+n).focus()}};
app.onclick=e=>{if(e.target.id==='apply'){state.revised=true;save();document.getElementById('revision-result').focus()}};
window.onhashchange=()=>{if(reportReceipt && location.hash!=='#'+places[reportReceipt.place][2]+'/report-'+reportReceipt.place)reportReceipt=null;render();if(!matchMedia('(prefers-reduced-motion: reduce)').matches && app.animate)app.animate([{opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});if(location.hash==='#directory'){document.querySelector('#directory').scrollIntoView()}else if(document.getElementById('report-receipt')){document.getElementById('report-receipt').focus()}else if(/^#verify\/[0-2]$/.test(location.hash)){focusCase()}else if(location.hash==='#verify/practice'){focusPractice()}else{window.scrollTo(0,0);app.tabIndex=-1;app.focus({preventScroll:true})}};function focusCase(){(document.getElementById('stage'+location.hash.slice(-1))||document.getElementById('scheme'))?.focus()}
function focusPractice() {
  const target = document.getElementById('stage2') || document.getElementById('scheme');
  if(target) target.focus();
}
function refreshAvailability() {
  for (const label of document.querySelectorAll('[data-facility]')) {
    const value = availability(state.reports[label.dataset.facility],Date.now());
    if (label.textContent !== value) label.textContent = value;
  }
}
window.setInterval(refreshAvailability,60000);
render();
if(location.hash==='#verify/practice') focusPractice();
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
