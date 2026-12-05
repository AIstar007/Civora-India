'use strict';
const $=id=>document.getElementById(id);
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
const link=(title,url)=>Object.assign(el('a',title),{href:url});
const memo=new Map();
function dataset(file){
  if(!memo.has(file))memo.set(file,fetch(file).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{memo.delete(file);throw e}));
  return memo.get(file);
}
function control(title,input){
  const label=el('label',title);label.append(input);
  if(input.tagName==='SELECT'){
    // Native pickers retain keyboard and touch handling. Show their full selection on small screens.
    label.classList.add('guide-picker');
    const selection=el('span');selection.className='guide-selection';selection.setAttribute('aria-hidden','true');selection.setAttribute('translate','no');
    const sync=()=>{selection.textContent=input.selectedOptions[0]?.textContent||''};
    label.append(selection);input.addEventListener('change',sync);
    new MutationObserver(sync).observe(input,{subtree:true,childList:true,characterData:true});
    sync();
  }
  $('controls').append(label);return input;
}
function select(title,options,selected){
  const s=el('select');for(const v of options)s.add(new Option(v,v));s.value=selected;return control(title,s);
}
function search(label,placeholder){
  const input=el('input');input.type='search';input.placeholder=placeholder;return control(label,input);
}
function card(tag,title,description,actions){
  const a=el('article'),links=el('div');links.className='actions';links.append(...actions);
  a.append(el('small',tag),el('h3',title));if(description)a.append(el('p',description));a.append(links);return a;
}
let generation=0,locationFix=null;
function listing(rows,render,empty){
  let count=0;$('results').replaceChildren();
  function more(){const end=Math.min(count+24,rows.length);for(;count<end;count++)$('results').append(render(rows[count]));
    $('status').textContent=rows.length?'Showing '+count+' of '+rows.length.toLocaleString()+' matches.':empty;$('more').hidden=count===rows.length;}
  $('more').onclick=more;more();
}
function matches(row,q){const text=row.join(' ').toLocaleLowerCase();return q.trim().toLocaleLowerCase().split(/\s+/).every(word=>text.includes(word));}
function distance(r){
  if(!locationFix||r[2]==null)return Infinity;
  const rad=Math.PI/180,[lat,lon]=locationFix;
  return 6371*2*Math.asin(Math.min(1,Math.sqrt(Math.sin((r[2]-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(r[2]*rad)*Math.sin((r[3]-lon)*rad/2)**2)));
}
async function places(token){
  const data=await dataset('delhi-places.json');if(token!==generation)return;
  const types=[...new Set(data.map(r=>r[0]))].sort();
  const type=select('Place type',['All places',...types],'Metro stations');
  const q=search('Place, area or nearby metro','e.g. Chandni Chowk');
  const near=el('button',locationFix?'Clear nearby sorting':'Sort by my location'),feedback=el('span');feedback.role='status';$('controls').append(near,feedback);
  near.onclick=()=>{if(locationFix){locationFix=null;near.textContent='Sort by my location';feedback.textContent='';draw();return}
    if(!navigator.geolocation){feedback.textContent='Location unavailable. Search by area.';return}
    near.disabled=true;feedback.textContent='Locating…';
    navigator.geolocation.getCurrentPosition(p=>{if(token!==generation)return;locationFix=[p.coords.latitude,p.coords.longitude];near.disabled=false;near.textContent='Clear nearby sorting';feedback.textContent='Sorted by straight-line distance.';draw()},()=>{near.disabled=false;feedback.textContent='Location unavailable. Search by area.'},{timeout:10000});};
  function draw(){
    let rows=data.filter(r=>(type.value==='All places'||r[0]===type.value)&&matches([r[0],r[1],r[5],r[7]],q.value));
    if(locationFix)rows=rows.map(r=>[distance(r),r]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    listing(rows,r=>{const km=distance(r);const detail=['Atlas edition · December 2026',r[5],r[7]&&r[0]!=='Metro stations'?'Nearest mapped metro: '+r[7]:'',Number.isFinite(km)?km.toFixed(1)+' km away':''].filter(Boolean).join(' · ');
      const source=r[6]||(r[0]==='Metro stations'?'https://otd.delhi.gov.in/data/staticDMRC/':'https://otd.delhi.gov.in/data/static/');
      return card(r[0],r[1],detail,[link('Directions ↗','https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(r[2]==null?r[1]+', Delhi, India':r[2]+','+r[3])),link(r[4]+' ↗',source)]);
    },'No matching places in this collection. Try a nearby metro station or another category.');
  }
  type.onchange=q.oninput=draw;draw();
}
async function online(token){
  const [base,portals,overseasEntries]=await Promise.all([dataset('online-services.json'),dataset('state-portals.json'),dataset('overseas.json')]);if(token!==generation)return;
  const state=Civora.area?.state;
  const diaspora=overseasEntries.filter(r=>r[3]==='State diaspora services').map(r=>[r[4],'NRI & diaspora',r[0],r[1],r[2],r[5]]);
  const data=[...base,...diaspora,...Object.entries(portals).map(([name,host])=>[name,'Regional government',name+' government','Find regional departments, schemes and public notices.','https://'+host+'/'])];

  const region=select('Jurisdiction',['All','India',...Object.keys(portals).sort()],Object.hasOwn(portals,new URLSearchParams(location.search).get('state'))?new URLSearchParams(location.search).get('state'):(state||'All')),topic=select('Topic',['All topics',...new Set(data.map(x=>x[1]).sort())],'All topics'),q=search('Service or need','e.g. ration, passport, pension');
  function draw(){data.sort((a,b)=>Number(b[0]===region.value)-Number(a[0]===region.value));listing(data.filter(r=>(region.value==='All'||r[0]==='India'||region.value===r[0])&&(topic.value==='All topics'||topic.value===r[1])&&matches(r.slice(0,4),q.value)),r=>card((r[5]?.locality?r[5].locality+' · '+r[0]:r[0]==='India'?'National · India':r[0]+' · State / UT')+' · '+r[1],r[2],r[3]+' · '+(r[5]?.checked?'Links reviewed '+r[5].checked:'Directory edition · December 2026'),[link(r[5]?.label||'Open official service',r[4]),...(r[5]?.actions||[]).map(([label,url])=>link(label,url))]),'No matching service. Try a broader topic or another jurisdiction.')}
  region.onchange=topic.onchange=q.oninput=draw;draw();
}
async function notices(token){
  const [snapshot,archives,portals]=await Promise.all([dataset('board-snapshots.json'),dataset('regional-notices.json'),dataset('state-portals.json')]);
  if(token!==generation)return;
  const requested=new URLSearchParams(location.search).get('state');
  const selected=Object.hasOwn(portals,requested)?requested:Civora.area?.state||'India';
  const region=select('Jurisdiction',['India',...Object.keys(portals).sort()],selected),source=control('Publisher',el('select')),publisherLink=link('Publisher archive ↗','#');$('controls').append(publisherLink);
  let request=0;
  function sources(){
    const state=region.value;
    const feeds=Object.entries(snapshot).filter(([k,v])=>(v.region||(k==='india'?'India':'Delhi'))===state);
    source.replaceChildren();source.parentElement.hidden=publisherLink.hidden=!feeds.length;
    document.getElementById('regional-archives')?.remove();
    if(archives[state]?.length){
      const panel=el('details');panel.id='regional-archives';panel.append(el('summary',state+' official archives'));
      for(const [label,url] of archives[state]){const line=el('p');line.append(link(label,url));panel.append(line)}
      $('controls').append(panel);
    }
    if(!feeds.length){
      request++;$('status').textContent='Read current postings at the official publisher. This region has directory coverage.';
      $('results').replaceChildren(...(archives[state]||[]).map(([label,url])=>card(state,label,'',[link('Read publications',url)])),card(state,state+' government','Browse regional departments.',[link('Open government portal','https://'+portals[state]+'/')]));
      return;
    }
    for(const [key,board] of feeds)source.add(new Option(board.publisher,key));draw();}
  async function draw(){
    const id=++request,key=source.value,copy=snapshot[key];publisherLink.href=copy.source;
    function display(board,mode){$('results').replaceChildren(...board.items.map(r=>card(r.date||board.publisher,r.title,r.description||'',[link(r.url===board.source?'Read publisher listing':'Read original ↗',r.url)])));
      $('status').textContent=mode+' · Retrieved '+new Date(board.checkedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · '+board.items.length+' notices';}
    display(copy,'Saved edition · checking publisher');
    try{const res=await fetch('/api/board/'+key);if(!res.ok)throw Error();const fresh=await res.json();if(id===request&&token===generation)display(fresh,'Publisher feed')}
    catch{let saved=copy;try{const r=await fetch('/api/edition/'+key);if(r.ok){const d=await r.json();if(Date.parse(d.checkedAt)>Date.parse(copy.checkedAt))saved=d}}catch{}
      if(id===request&&token===generation)display(saved,'Publisher unavailable · saved edition')}
  }
  region.onchange=sources;source.onchange=draw;sources();
}
async function nearby(token){
  const c=Civora,area=c.area;
  const locate=el('button',area?'Update from my location':'Use my location');locate.onclick=c.requestLocation;$('controls').append(locate);
  const choose=el('button',area?'Change area':'Choose area or enter PIN');choose.onclick=c.openRegion;$('controls').append(choose);
  if(!area){$('status').textContent='Choose a location to search across India, or explore the Delhi atlas without sharing a location.';$('results').append(card('Delhi','Explore the Delhi atlas','Browse published transit stops and mapped amenities.',[link('Open Delhi atlas','#places')]));return}
  const preferred=new URLSearchParams(location.search).get('kind');
  const type=select('Place type',c.types,c.types.includes(preferred)?preferred:'Post offices');
  const serviceURL='guide.html?state='+encodeURIComponent(area.state)+'#online';
  $('controls').append(link('Services in '+area.state,serviceURL));
  const mapSearch=link('Search this area on Maps','#');$('controls').append(mapSearch);let version=0;
  async function draw(){
    const v=++version,k=type.value;mapSearch.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([k,area.town,area.pin,area.state,'India'].join(', '));
    $('results').replaceChildren();$('more').hidden=true;$('status').textContent='Checking mapped places near '+area.town+'…';
    try{const d=await c.nearby(k);if(v!==version||token!==generation)return;
      listing(d.items,r=>{
        const distance=c.km(...c.center(),r[2],r[3]).toFixed(1)+' km from '+(c.gpsPosition?'your device':'the selected locality');
        const directions=link('Directions','https://www.google.com/maps/dir/?api=1&destination='+r[2]+','+r[3]);
        const result=card(k,r[1],[r[5],distance].filter(Boolean).join(' · '),[directions,link(d.directory?'India Post services':'Source record',r[6])]);
        const details=el('details'),summary=el('summary','View on map');details.append(summary);
        details.ontoggle=()=>{if(!details.open||details.querySelector('iframe'))return;
          const frame=el('iframe');frame.title='Map of '+r[1];frame.loading='lazy';
          const y=r[2],x=r[3];frame.src='https://www.openstreetmap.org/export/embed.html?'+new URLSearchParams({bbox:[x-.012,y-.008,x+.012,y+.008].join(','),layer:'mapnik',marker:y+','+x});details.append(frame)};
        result.append(details);return result;
      },d.directory?'No geocoded post offices found for this PIN or within 6 km. Try India Post or search this area on Maps.':'No mapped records found. Local coverage may be incomplete. Try the state service directory or search this area on Maps.');
      $('status').textContent+=' · '+[area.town,area.district,area.state,area.pin].filter(Boolean).join(', ')+(d.directory?' · Postal directory edition. Check hours and services with India Post.':' · OpenStreetMap checked '+new Date(d.checkedAt).toLocaleString('en-IN'));
      if(d.directory&&!d.items.length)$('results').append(link('Open India Post','https://www.indiapost.gov.in/'));
    }catch{if(v===version&&token===generation){$('status').textContent='The live map publisher is unavailable. Search this area on Maps or try again.';const retry=el('button','Retry');retry.onclick=draw;$('results').append(retry)}}
  }
  if(area.state==='Delhi')$('controls').append(link('Delhi Metro station access guide','index.html#lift'));
  type.onchange=draw;draw();
}
async function exams(token){
  const [rows,portals,saved]=await Promise.all([dataset('exams.json'),dataset('state-portals.json'),dataset('exam-windows.json')]);
  if(token!==generation)return;
  const view=select('Browse',['Application windows','Exam authorities'],'Application windows');
  let windows=saved.items;
  const scope=select('Include national exams and',['All regions',...Object.keys(portals).sort()],Civora.area?.state||'All regions');
  const category=select('Exam type',['All types',...new Set(rows.map(r=>r[1]))],'All types');
  const q=search('Exam or authority','e.g. NEET, SSC, Class XII');
  function draw(){
    if(view.value==='Application windows'){
      const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
      const found=windows.filter(w=>(category.value==='All types'||category.value===w.category)&&matches([w.title,w.phase,w.category,'India'],q.value));
      const phase=w=>w.end<today?'Published window ended':w.start>today?'Upcoming window':'Within published dates';
      found.sort((a,b)=>Number(a.end<today)-Number(b.end<today)||a.end.localeCompare(b.end));
      listing(found,w=>card('India · '+phase(w),w.title,w.phase+' · '+w.start+' to '+w.end+' · Source checked '+new Date(w.checkedAt).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}),[link('Check official dates',w.url)]),'No dated window matches. Browse exam authorities for other national and regional notices.');
      scope.parentElement.hidden=true;return;
    }
    scope.parentElement.hidden=false;
    const filtered=rows.filter(r=>(scope.value==='All regions'||r[0]==='India'||r[0]===scope.value)&&(category.value==='All types'||category.value===r[1])&&matches(r.slice(0,4),q.value));
    filtered.sort((a,b)=>Number(b[0]===scope.value)-Number(a[0]===scope.value));
    listing(filtered,r=>card(r[0]+' · '+r[1],r[2],r[3],[link('Open exam authority',r[4])]),'No matching exam source. Try another exam type, region or abbreviation.');
  }
  view.onchange=scope.onchange=category.onchange=q.oninput=draw;draw();
  try{const res=await fetch('/api/exam-windows');if(!res.ok)return;const fresh=await res.json();
    if(token!==generation||!fresh.items?.length)return;
    const urls=new Set(fresh.items.map(w=>w.url));windows=[...fresh.items,...saved.items.filter(w=>!urls.has(w.url))];draw();
  }catch{}
}
async function overseas(token){
  const [entries,portals]=await Promise.all([dataset('overseas.json'),dataset('state-portals.json')]);if(token!==generation)return;
  const state=select('Home state or union territory',['All regions',...Object.keys(portals).sort()],'All regions');
  const audience=select('Who is the service for?',['Everyone',...new Set(entries.map(r=>r[3]).filter(v=>v!=='All audiences'))],'Everyone');
  const q=search('Service or authority','e.g. OCI, passport, Gujarat Card');
  function draw(){
    const regional=entries.filter(r=>r[4]===state.value);
    const eligible=state.value==='All regions'?entries:[...regional,...entries.filter(r=>r[4]==='Overseas')];
    const matchesAudience=r=>audience.value==='Everyone'||r[3]==='All audiences'||r[3]===audience.value;
    listing(eligible.filter(r=>matchesAudience(r)&&matches([r[0],r[1],r[3],r[4],['Indian citizens abroad','State diaspora services','All audiences'].includes(r[3])?'NRI non-resident Indian':''],q.value)),r=>{
      const guidance=r[5];return card(r[4]+' · '+r[3],r[0],r[1]+(guidance?' Source reviewed '+guidance.checked+'.':''),[link(guidance?.label||'Open official guidance',r[2])]);
    },'No matching overseas service. Try another audience or search term.');
    if(state.value!=='All regions'&&!regional.length){
      $('status').append(' Civora has no verified diaspora listing for '+state.value+' yet. ',link('Browse the state or territory portal','https://'+portals[state.value]+'/'));
    }
  }
  state.onchange=audience.onchange=q.oninput=draw;draw();
}
const views={overseas:['Overseas & NRI services','Indian citizens living abroad and foreign nationals with OCI status use different procedures. Choose the service that matches your citizenship, residence and purpose.',overseas],exams:['Exams & recruitment','Check published registration windows or browse national and regional exam authorities. Dates are shown in Indian time. Confirm extensions, closing times and eligibility in the official notice.',exams],nearby:['Places near you','Find post offices for your PIN and within 6 km, or choose another place type to search local map records. Distances are straight-line estimates.',nearby],places:['Explore Delhi','Find a stop, plan a visit or locate a public amenity. This collection covers Delhi and parts of its connected transit network. Mapped locations do not confirm opening hours or accessibility.',places],online:['Services & schemes','Choose a state or union territory to see regional services alongside national services. District and municipal guides name their local jurisdiction.',online],notices:['Public notices','Choose a jurisdiction for regional publications, Delhi department notices or national releases from the Press Information Bureau. Each title opens the original publication. For urgent alerts, check the issuing authority directly.',notices]};
async function route(){
  const key=Object.hasOwn(views,location.hash.slice(1))?location.hash.slice(1):'nearby',token=++generation;
  for(const a of document.querySelectorAll('.mast nav a')){if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  const [title,intro,load]=views[key];document.title=title+' · Civora';$('heading').textContent=title;$('intro').textContent=intro;
  $('controls').replaceChildren();$('results').replaceChildren();$('more').hidden=true;$('status').textContent='Loading…';
  try{await load(token)}catch{if(token===generation)$('status').textContent='Could not load the guide. Refresh to try again.'}
}
window.addEventListener('hashchange',route);window.addEventListener('civora:region',route);route();
let day=new Date().toDateString();
function checkDay(){const now=new Date().toDateString();if(!document.hidden&&day!==now){day=now;route()}}
setInterval(checkDay,60000);document.addEventListener('visibilitychange',checkDay);
