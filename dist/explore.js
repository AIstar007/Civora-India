const topics = {
  All: ['verify','notices','lift','cool','recall','community'],
  Education: ['verify','notices'],
  Facilities: ['lift','cool','community'],
  Products: ['recall']
};
let selectedTopic = 'All';
let searchTerm = '';
let evening = false;

function serviceMatches(service) {
  return topics[selectedTopic].includes(service[0]) &&
    service.slice(2).join(' ').toLowerCase().includes(searchTerm.trim().toLowerCase());
}

function directoryTools() {
  const filters = Object.keys(topics).map(topic =>
    '<button type="button" data-topic="'+topic+'" aria-pressed="'+(topic===selectedTopic)+'">'+topic+'</button>'
  ).join('');
  return '<div class="directory-tools"><label class="searchbox">Find a service<input id="find-service" type="search" placeholder="Try water or scholarship"></label><div class="filters" role="group" aria-label="Filter services">'+filters+'</div></div><p class="match-count" role="status"></p>';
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
  document.querySelector('.match-count').textContent = matches.length ?
    matches.length+' '+(matches.length===1?'service':'services') : 'No services match. Try another search or category.';
  document.querySelector('#clear-directory').hidden = matches.length>0;
}

function neighborhood() {
  return '<div class="landscape'+(evening?' evening':'')+'" role="group" aria-label="Illustrated neighborhood shortcuts">'+
    '<img src="community.webp" alt=""><div class="lens"></div>'+
    '<button class="scene-toggle" type="button" aria-label="Evening colors" aria-pressed="'+evening+'">☾ Evening</button>'+
    '<a class="map-pin rail" href="#lift">⇅ <span>Station lifts</span></a>'+
    '<a class="map-pin park" href="#cool">☼ <span>Water &amp; shade</span></a></div>';
}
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
  if (event.target.id==='sample-batch') {
    document.getElementById('product').value='Demo Oats';
    document.getElementById('lot').value='DX-041';
    document.querySelector('#batch button[type="submit"]').focus();
  }
});
