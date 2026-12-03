(()=>{
 const head=document.querySelector('.civic-head'),toggle=head.querySelector('.menu-toggle'),nav=head.querySelector('nav');
 function menu(open){toggle.setAttribute('aria-expanded',String(open));head.classList.toggle('menu-open',open)}
 function mark(){
  const section=location.pathname.endsWith('guide.html')?'guide':location.pathname.endsWith('research.html')||location.hash==='#sources'?'sources':'desk';
  for(const a of nav.querySelectorAll('[data-section]')){
   if(a.dataset.section===section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  }
 }
 toggle.addEventListener('click',()=>menu(toggle.getAttribute('aria-expanded')==='false'));
 head.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('menu-open')){menu(false);toggle.focus()}});
 nav.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
 document.addEventListener('click',e=>{if(!head.contains(e.target))menu(false)});
 window.addEventListener('hashchange',mark);mark();
 document.querySelector('.to-top').addEventListener('click',()=>{head.querySelector('.civic-brand').focus({preventScroll:true});window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
})();
