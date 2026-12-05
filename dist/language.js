(()=>{
 const c=Civora,cache=new Map(),records=new WeakMap(),attrs=new WeakMap();let timer,busy=false,changed=false;
 // Only public interface text is passed by the page translator. User fields and chats are excluded.
 async function translate(text,from,to){
  if(!text.trim()||from===to)return text;
  const key=[from,to,text].join('|');if(cache.has(key))return cache.get(key);
  const res=await fetch('https://translate.googleapis.com/translate_a/single?'+new URLSearchParams({client:'gtx',sl:from,tl:to==='mni'?'mni-Mtei':to,dt:'t',q:text}),{signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error('Translation unavailable');const d=await res.json();const out=d[0]?.map(s=>s[0]).join('');if(typeof out!=='string'||!out.trim())throw Error('Translation unavailable');cache.set(key,out);return out;
 }
 c.translate=translate;
 function unit(node,attr,items){
  let map=attrs.get(node);if(!map){map={};attrs.set(node,map)}
  const current=attr?node.getAttribute(attr):node.nodeValue;if(!current?.trim())return;
  let r=attr?map[attr]:records.get(node);
  if(!r||current!==r.last){r={base:current,last:current,lang:'en'};if(attr)map[attr]=r;else records.set(node,r)}
  if(r.lang!==c.lang)items.push({r,node,attr});
 }
 async function refresh(){
  if(busy){changed=true;return}busy=true;changed=false;const lang=c.lang,items=[];
  try{
   const root=document.body,walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   const skip='script,style,textarea,[translate=no],input,datalist';
   while(walker.nextNode()){const n=walker.currentNode;if(!n.parentElement.closest(skip))unit(n,null,items)}
   for(const n of root.querySelectorAll('[placeholder],[aria-label],img[alt]'))if(!n.closest('script,style,[translate=no]'))for(const a of ['placeholder','aria-label','alt'])if(n.hasAttribute(a))unit(n,a,items);
   let failed=false;
   function apply(item,value){const {node,attr,r}=item;if(lang!==c.lang||!node.isConnected||(attr?node.getAttribute(attr):node.nodeValue)!==r.last)return;if(lang!=='en')value=(r.base.match(/^\s*/)[0])+value.trim()+(r.base.match(/\s*$/)[0]);r.lang=lang;r.last=value;if(attr)node.setAttribute(attr,value);else node.nodeValue=value}
   for(let i=0;i<items.length&&lang===c.lang;){let group=[],size=0;while(i<items.length&&size<1500&&group.length<25){const it=items[i++];group.push(it);size+=it.r.base.length}
    if(lang==='en'){for(const item of group)apply(item,item.r.base);continue}
    try{const lines=group.map(item=>item.r.base.trim().replace(/\s+/g,' '));const translated=(await translate(lines.join('\n'),'auto',lang)).trim().split(/\s*\n\s*/);
     if(translated.length===group.length)group.forEach((it,k)=>apply(it,translated[k]));
     else for(const it of group)apply(it,await translate(it.r.base,'auto',lang));
    }catch{failed=true;break}
   }
   const status=document.getElementById('lang-state');const warning=failed?'Some text could not be translated. Change language to retry.':'';if(status&&status.textContent!==warning)status.textContent=warning;
  }finally{busy=false;if(changed)schedule()}
 }
 function schedule(){document.documentElement.lang=c.lang;document.documentElement.dir=['ur','ks','sd'].includes(c.lang)?'rtl':'ltr';clearTimeout(timer);timer=setTimeout(refresh,130)}
 new MutationObserver(events=>{if(events.some(e=>!e.target.parentElement?.closest('[translate=no]')&&(e.type==='childList'||records.get(e.target)?.last!==e.target.nodeValue)))schedule()}).observe(document.body,{subtree:true,childList:true,characterData:true});
 window.addEventListener('civora:language',schedule);schedule();
})();
