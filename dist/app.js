const services=[
 ['verify','◈','VerifyLoop','Apply or check scholarship status','Check NSP schemes, register and apply.'],
 ['notices','≋','NoticeDelta','Review notice changes','Read announcements from the National Scholarship Portal.'],
 ['lift','⇅','LiftCheck','Find metro stations','Find stations near your location and Delhi Metro access information.'],
 ['cool','☼','CoolStop','Find drinking water','Find mapped drinking-water points near your location.'],
 ['recall','⊙','RecallLens','Search FSSAI food recalls','Search India’s official food recall register.'],
 ['community','◎','Community Connect','Lodge or track a grievance','File with the responsible authority or track a CPGRAMS case.']
];
function serviceHref(id){
 const kind={cool:'Drinking water',lift:'Metro stations'}[id];
 return kind?'guide.html?kind='+encodeURIComponent(kind)+'#nearby':'#'+id;
}
const app=document.querySelector('#app');
function hero(group,title,desc){
  const index=services.findIndex(service=>service[2]===group);
  const art=index<0?'':'<img class="service-print" src="print-'+index+'.webp" alt="">';
  return '<section class="hero" style="--accent:'+(accents[index]||'#c4adff')+'"><div><small>'+group+'</small><h1>'+title+'</h1><p>'+desc+'</p></div>'+art+'</section>';
}
function card(s){return '<a class="card" data-service="'+s[0]+'" href="'+serviceHref(s[0])+'"><span class="arrow">↗</span><span class="symbol">'+s[1]+'</span><small>'+s[2]+'</small><h3>'+s[3]+'</h3><p>'+s[4]+'</p></a>'}
function render(){const [route]=location.hash.slice(1).split('/');const s=services.find(v=>v[0]===route);
if(!s && route!=='sources'){app.innerHTML='<section class="regional"><h2>India public guide</h2><div><a href="guide.html#nearby">Places near you ↗<small>Transit, amenities &amp; places to visit</small></a><a href="guide.html#online">Services &amp; schemes ↗<small>Applications, benefits &amp; public offices</small></a><a href="guide.html#overseas">Overseas &amp; NRI services ↗<small>Indian missions, passports &amp; OCI</small></a><a href="guide.html#exams">Exams &amp; recruitment ↗<small>Admissions, eligibility tests &amp; government jobs</small></a><a href="guide.html#notices">Public notices ↗<small>Delhi departments &amp; national releases</small></a></div></section>'+printDeck()+'<div id="saved-list">'+shortcuts()+'</div><section id="directory"><h2>Find a service</h2>'+directoryTools()+'<div class="grid">'+services.map(card).join('')+'</div><div id="service-illustration" hidden></div><button id="clear-directory" hidden>Clear filters</button></section><section class="c-map"><div><small>Neighborhood map</small><h2 id="map-place">Choose your neighborhood</h2><p id="map-detail">Use your device location or choose a PIN code to see the local street map.</p><button type="button" id="map-gps">Use my location</button> <button type="button" id="map-area">Choose area</button><p id="map-feedback" role="status"></p><a href="guide.html#nearby">Find places on the map</a></div><iframe hidden loading="lazy" title="Neighborhood street map" id="location-map"></iframe></section>';refreshDirectory();return}
app.innerHTML='<a class="back" href="#home">← Service directory</a>'+(s?hero(s[2],s[3],s[4]):hero('Research','Source notes','Coverage and evidence behind this pilot.'))+
(route==='verify'?scholarshipActions()+catalogPanel('schemes'):route==='notices'?realNotices():route==='community'?contactDesk():route==='recall'?foodLookup():route==='cool'?waterDirectory():route==='lift'?metroAssistance()+catalogPanel('stations'):publicSources());
loadFeed(app.querySelector('[data-feed]'));
startCatalog(app.querySelector('[data-catalog]'));
if (s) {
  const i = services.indexOf(s);
  currentStop = i;
  const next = services[(i+1)%services.length];
  app.insertAdjacentHTML('beforeend','<nav class="district-nav" aria-label="Neighborhood stops"><a href="#home">← Back to the neighborhood</a><a href="#'+next[0]+'">Next stop · '+stops[(i+1)%stops.length][0]+' →</a></nav>');
}
}
app.onclick=e=>{if(e.target.dataset.refresh)loadFeed(app.querySelector('[data-feed]'))};
window.onhashchange=()=>{
  render();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && app.animate)
    app.animate([{opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
  if(location.hash==='#directory') document.querySelector('#directory').scrollIntoView();
  else {window.scrollTo(0,0);app.tabIndex=-1;app.focus({preventScroll:true})}
};
render();

function updateNavigation(){
 const section=services.find(s=>'#'+s[0]===location.hash.split('/')[0]);
 document.title=(section?section[2]:location.hash==='#sources'?'Source notes':'Community desk')+' | Civora';
}
addEventListener('hashchange',updateNavigation);updateNavigation();
