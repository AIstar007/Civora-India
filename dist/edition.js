const editionNames=['Scholarships','Public notices','Station access','Water & shade','Product recalls','Field reports'];
const accents=['#fb6c48','#c4adff','#68bafa','#94dfad','#f3bf57','#ed9bb9'];
let savedStops=[];
try {
  const stored=JSON.parse(localStorage.getItem('civora.saved')||'[]');
  if(Array.isArray(stored)) savedStops=stored.filter(id=>Number.isInteger(id)&&id>=0&&id<6);
} catch {}
function printDeck(){
  const tabs=editionNames.map((name,i)=>'<button class="edition-tab" data-edition="'+i+'" aria-pressed="'+(i===currentStop)+'">'+name+'</button>').join('');
  return '<section class="press"><div class="press-heading"><h1>Community desk</h1><a href="#directory">Search directory ↓</a></div><div class="edition-tabs" role="group" aria-label="Explore services">'+tabs+'</div><div id="cover">'+cover()+'</div><details class="neighborhood-drawer"><summary>Explore the neighborhood map</summary>'+neighborhood()+'</details></section>';
}
function cover(){
  const s=services[currentStop], saved=savedStops.includes(currentStop);
  return '<div class="poster" style="--accent:'+accents[currentStop]+'"><div class="poster-art" aria-label="Swipe to explore services"><img src="print-'+currentStop+'.webp" alt=""><div class="poster-rail"><button data-turn="-1" aria-label="Previous service">←</button><span>'+String(currentStop+1).padStart(2,'0')+' / 06</span><button data-turn="1" aria-label="Next service">→</button></div></div><div class="poster-copy"><small>'+s[2]+'</small><h2>'+s[3]+'</h2><p>'+s[4]+'</p><div class="poster-actions"><a href="#'+s[0]+'">Open service ↗</a><button data-bookmark aria-pressed="'+saved+'">'+(saved?'★ Saved':'☆ Save shortcut')+'</button></div></div></div>';
}
function displayEdition(index,focusSelector){
  selectStop(index);
  document.getElementById('cover').innerHTML=cover();
  document.querySelectorAll('[data-edition]').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===currentStop)));
  if(focusSelector)document.querySelector(focusSelector)?.focus({preventScroll:true});
}
function shortcuts(){
  return savedStops.length?'<div class="shortcuts"><b>Saved shortcuts</b>'+savedStops.map(i=>'<a href="#'+services[i][0]+'">'+editionNames[i]+' ↗</a>').join('')+'</div>':'';
}
document.addEventListener('click',event=>{
  const target=event.target.closest('[data-turn],[data-edition],[data-bookmark],[data-step],[data-stop]');
  if(!target || !document.getElementById('cover'))return;
  if(target.hasAttribute('data-bookmark')){
    savedStops=savedStops.includes(currentStop)?savedStops.filter(i=>i!==currentStop):[...savedStops,currentStop];
    try{localStorage.setItem('civora.saved',JSON.stringify(savedStops))}catch{}
    target.setAttribute('aria-pressed',String(savedStops.includes(currentStop)));
    target.textContent=savedStops.includes(currentStop)?'★ Saved':'☆ Save shortcut';
    document.getElementById('saved-list').innerHTML=shortcuts();
    return;
  }
  if(target.dataset.turn)displayEdition(currentStop+Number(target.dataset.turn),'[data-turn="'+target.dataset.turn+'"]');
  else if(target.dataset.edition!==undefined)displayEdition(Number(target.dataset.edition));
  else {document.getElementById('cover').innerHTML=cover();document.querySelectorAll('[data-edition]').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===currentStop)))}
});
let drag=null;
document.addEventListener('pointerdown',event=>{
  const art=event.target.closest('.poster-art');
  if(!art||event.target.closest('button')||event.button!==0)return;
  drag={x:event.clientX,y:event.clientY,id:event.pointerId,art};
  art.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove',event=>{
  if(drag?.id===event.pointerId&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    drag.art.style.setProperty('--tilt',Math.max(-5,Math.min(5,(event.clientX-drag.x)/22))+'deg');
});
function endDrag(event){
  if(drag?.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  drag.art.style.removeProperty('--tilt');drag=null;
  if(event.type==='pointerup'&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))displayEdition(currentStop+(dx<0?1:-1));
}
document.addEventListener('pointerup',endDrag);
document.addEventListener('pointercancel',endDrag);
