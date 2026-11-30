// All provider text is rendered as text. Only validated official or generated map URLs become links.
const catalogs = {
  schemes:{title:'Scholarships listed by NSP',label:'Search scheme names',source:'NSP',url:official.schemes},
  stations:{title:'Delhi Metro entrance finder',label:'Search station or landmark',source:'DMRC access guide',url:official.access},
  water:{title:'Mapped drinking-water points',label:'Filter point names',source:'© OpenStreetMap contributors · ODbL',url:'https://www.openstreetmap.org/copyright'}
};
function catalogPanel(kind){
  const spec=catalogs[kind];
  return '<article data-catalog="'+kind+'"><h3>'+spec.title+'</h3><label>'+spec.label+'<input data-query type="search"></label>'+
    (kind==='water'?'<button type="button" data-near>Sort by distance from me</button><small data-geo role="status"></small><p>Delhi area · Mapped locations only. Check local signs for access, fees and water quality.</p>':'')+
    '<p data-stamp role="status">Loading records…</p><div data-results></div><button data-more hidden>Show more results</button><p><a href="'+spec.url+'">'+spec.source+' ↗</a></p></article>';
}
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
function resultLink(label,url){const a=element('a',label+' ↗');a.href=url;a.className='source-action';return a}
function distanceKm(point,center){
  const rad=Math.PI/180, dy=(point.lat-center.lat)*rad,dx=(point.lon-center.lon)*rad;
  const h=Math.sin(dy/2)**2+Math.cos(center.lat*rad)*Math.cos(point.lat*rad)*Math.sin(dx/2)**2;
  return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));
}
function showRecord(kind,item,center){
  const row=document.createElement('section');row.className='provider-record';
  row.append(element('h4',item.title));
  if(kind==='schemes'){
    item.dates.forEach(text=>row.append(element('p',text)));
    if(item.guidelines&&/^https:\/\/scholarships\.gov\.in\/public\/schemeGuidelines\/[\w.-]+\.pdf$/.test(item.guidelines))row.append(resultLink('Scheme specifications',item.guidelines));
    row.append(resultLink('Open NSP application portal',official.apply));
  }else if(kind==='stations'){
    row.append(element('p',item.entry+' · '+item.detail));
    if(item.inside!=='-')row.append(element('p','From entrance to fare gates: '+item.inside));
    row.append(resultLink('Station on map','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(item.title+' metro station Delhi')));
  }else{
    row.append(element('p',(center?distanceKm(item,center).toFixed(1)+' km away · ':'')+item.lat.toFixed(5)+', '+item.lon.toFixed(5)));
    if(item.access||item.fee)row.append(element('p',[item.access&&'Mapped access: '+item.access,item.fee&&'Mapped fee: '+item.fee].filter(Boolean).join(' · ')));
    row.append(resultLink('Directions','https://www.google.com/maps/dir/?api=1&destination='+item.lat+','+item.lon),resultLink('Map record','https://www.openstreetmap.org/node/'+item.id));
  }
  return row;
}
async function startCatalog(panel){
  if(!panel)return;
  const kind=panel.dataset.catalog, stamp=panel.querySelector('[data-stamp]'),output=panel.querySelector('[data-results]');
  const query=panel.querySelector('[data-query]'),more=panel.querySelector('[data-more]');
  let data,center=null,limit=5,loadedFrom='';
  function paint(){
    if(!data)return;
    const term=query.value.trim().toLowerCase();
    const matches=data.items.filter(i=>(i.title+' '+(i.detail||'')).toLowerCase().includes(term));
    if(center)matches.sort((a,b)=>distanceKm(a,center)-distanceKm(b,center));
    output.replaceChildren(...matches.slice(0,limit).map(item=>showRecord(kind,item,center)));
    more.hidden=matches.length<=limit;
    stamp.textContent=matches.length+' results · '+loadedFrom+' · '+(data.sourceTime||data.checkedAt).slice(0,16).replace('T',' ')+(kind==='stations'?'':' UTC');
  }
  query.oninput=()=>{limit=5;paint()};
  more.onclick=()=>{limit+=10;paint()};
  const near=panel.querySelector('[data-near]');
  if(near)near.onclick=()=>{
    const status=panel.querySelector('[data-geo]');
    if(!navigator.geolocation){status.textContent='Location unavailable. Browse the mapped points below.';return}
    near.disabled=true;status.textContent='Waiting for location permission…';
    navigator.geolocation.getCurrentPosition(p=>{center={lat:p.coords.latitude,lon:p.coords.longitude};limit=5;paint();status.textContent='Sorted within this Delhi coverage area. Your location stays on this device.';near.disabled=false},()=>{status.textContent='Location unavailable. Browse the mapped points below.';near.disabled=false},{timeout:10000});
  };
  async function read(url,timeout){
    const response=await fetch(url,{signal:AbortSignal.timeout(timeout)});
    if(!response.ok)throw Error();
    const body=await response.json();if(!Array.isArray(body.items)||!body.checkedAt)throw Error();return body;
  }
  try{data=await read('/'+kind+'-snapshot.json',5000);loadedFrom='Publisher snapshot';paint()}catch{}
  if(kind!=='stations'){
    try{data=await read('/api/'+kind,21000);loadedFrom='Provider feed';paint()}
    catch{if(data){loadedFrom='Refresh unavailable; saved source snapshot';paint()}}
  }
  if(!data)stamp.textContent='Records unavailable. Open the source below.';
}
