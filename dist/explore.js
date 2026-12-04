const topics = {
  All: ['verify','notices','lift','cool','recall','community'],
  Education: ['verify','notices'],
  Facilities: ['lift','cool','community'],
  Products: ['recall']
};
let selectedTopic = 'All';
let searchTerm = '';
let evening = false;
let visualMode = false;
let visualStop = 0;

function serviceMatches(service) {
  return topics[selectedTopic].includes(service[0]) &&
    service.slice(2).join(' ').toLowerCase().includes(searchTerm.trim().toLowerCase());
}

function directoryTools() {
  const filters = Object.keys(topics).map(topic =>
    '<button type="button" data-topic="'+topic+'" aria-pressed="'+(topic===selectedTopic)+'">'+topic+'</button>'
  ).join('');
  return '<div class="directory-tools"><label class="searchbox">Find a service<input id="find-service" type="search" placeholder="Try water or scholarship"></label><div class="directory-options"><div class="view-switch" role="group" aria-label="Directory view"><button data-view="text">Text</button><button data-view="visual">Visual</button></div><div class="filters" role="group" aria-label="Filter services">'+filters+'</div></div></div><p class="match-count" role="status"></p>';
}

function refreshDirectory() {
  const field = document.getElementById('find-service');
  if (!field) return;
  field.value = searchTerm;
  const matches = services.filter(serviceMatches);
  document.querySelectorAll('.card[data-service]').forEach(card => {
    card.hidden = !matches.some(service => service[0]===card.dataset.service);
  });
  document.querySelectorAll('[data-topic]').forEach(button => {
    button.setAttribute('aria-pressed',String(button.dataset.topic===selectedTopic));
  });
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='visual')===visualMode)));
  document.querySelector('#directory .grid').hidden=visualMode;
  const illustration=document.getElementById('service-illustration');
  illustration.hidden=!visualMode||!matches.length;
  if(!illustration.hidden){
    if(!matches.includes(services[visualStop]))visualStop=services.indexOf(matches[0]);
    illustration.innerHTML=neighborhood();
  }
  document.querySelector('.match-count').textContent = matches.length ?
    matches.length+' '+(matches.length===1?'service':'services') : 'No services match. Try another search or category.';
  document.querySelector('#clear-directory').hidden = matches.length>0;
}

const stops = [
  ['College office',50,21],['Town hall',51,49],['Station',22,57],
  ['Pocket park',36,73],['Market',69,58],['Community hall',80,40]
];
let currentStop = 0;
function ticket() {
  const service = services[visualStop];
  return '<small>'+service[2]+'</small><h2>'+stops[visualStop][0]+'</h2><p>'+service[4]+'</p><a class="ticket-link" href="#'+service[0]+'">'+service[3]+' ↗</a>';
}
function neighborhood() {
  const pins = stops.map(([name,x,y],i) => !serviceMatches(services[i])?'':
    '<button type="button" class="stop" style="left:'+x+'%;top:'+y+'%" data-stop="'+i+'" aria-label="'+name+'" aria-pressed="'+(i===visualStop)+'">'+services[i][1]+'</button>'
  ).join('');
  return '<section class="atlas"><div class="atlas-title"><h2>Service illustration</h2></div><div class="atlas-body"><div class="district landscape'+(evening?' evening':'')+'"><img src="district.webp" alt="Illustrated town with a college, market, park and civic buildings"><button class="scene-toggle" aria-label="Evening colors" aria-pressed="'+evening+'">☾ Evening</button>'+pins+'<i class="traveler" aria-hidden="true" style="left:'+stops[visualStop][1]+'%;top:'+stops[visualStop][2]+'%"></i></div><aside class="stop-panel"><div class="ticket" aria-live="polite">'+ticket()+'</div><div class="stepper"><button data-step="-1" aria-label="Previous stop">←</button><span>Explore stops</span><button data-step="1" aria-label="Next stop">→</button></div></aside></div><p class="map-help">Choose a place on this service illustration to explore its service.</p></section>';
}
function selectStop(index) {
  visualStop=(index+stops.length)%stops.length;
  const [,x,y]=stops[visualStop];
  const dot=document.querySelector('.traveler');
  dot.style.left=x+'%';
  dot.style.top=y+'%';
  document.querySelectorAll('[data-stop]').forEach(pin=>pin.setAttribute('aria-pressed',String(Number(pin.dataset.stop)===visualStop)));
  const panel=document.querySelector('.ticket');
  panel.innerHTML=ticket();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && panel.animate) {
    panel.animate([{transform:'translateY(10px)',opacity:.45},{transform:'translateY(0)',opacity:1}],{duration:260,easing:'ease-out'});
  }
}
document.addEventListener('click',event=>{
  const pin=event.target.closest('[data-stop]');
  const step=event.target.closest('[data-step]');
  if(pin) selectStop(Number(pin.dataset.stop));
  if(step){
    const available=services.map((_,i)=>i).filter(i=>serviceMatches(services[i]));
    selectStop(available[(available.indexOf(visualStop)+Number(step.dataset.step)+available.length)%available.length]);
  }
  const view=event.target.closest('[data-view]');
  if(view){visualMode=view.dataset.view==='visual';refreshDirectory()}
});
document.addEventListener('input', event => {
  if (event.target.id==='find-service') {
    searchTerm = event.target.value;
    refreshDirectory();
  }
});
document.addEventListener('click', event => {
  const filter = event.target.closest('[data-topic]');
  if (filter) {
    selectedTopic = filter.dataset.topic;
    refreshDirectory();
  }
  if (event.target.id==='clear-directory') {
    selectedTopic = 'All';
    searchTerm = '';
    refreshDirectory();
    document.getElementById('find-service').focus();
  }
  const toggle = event.target.closest('.scene-toggle');
  if (toggle) {
    evening = !evening;
    toggle.closest('.landscape').classList.toggle('evening', evening);
    toggle.setAttribute('aria-pressed',String(evening));
  }
});
