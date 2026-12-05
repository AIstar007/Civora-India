(()=>{
 const c=Civora,files=new Map();let encoder;
 async function data(url){if(!files.has(url))files.set(url,fetch(url).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{files.delete(url);throw e}));return files.get(url)}
 const hints={'Places of worship':'religious temple mandir mosque masjid church gurudwara gurdwara shrine','RTO offices':'rto transport office driver licensing','Police stations':'police thana','Public toilets':'toilet bathroom restroom','Food & visits':'restaurant eat food','Government offices':'government building office','Courts':'court courthouse','Hospitals':'hospital clinic','Metro stations':'metro station','Bus stops':'bus stop','Passport offices':'passport office','Parks':'park garden','Drinking water':'drinking water fountain','Post offices':'post office','Water offices':'water board office'};
 const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(t=>!['a','the','is','me','my','where','can','near','to','for','how','do','i','of','in','find','please','want','are','what','about'].includes(t))||[];
 function rank(q,text){const words=tokens(text);return tokens(q).reduce((score,t)=>score+(words.includes(t)?2:words.some(w=>w.length>3&&(t.startsWith(w)||w.startsWith(t)))?.8:0),0)}
 async function semantic(q,rows){
  if(!encoder)encoder=import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js').then(async lib=>{lib.env.allowLocalModels=false;lib.env.backends.onnx.wasm.numThreads=1;return lib.pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2')}).catch(e=>{encoder=null;throw e});
  const pipe=await encoder;const texts=[q,...rows.map(r=>r[2]+' '+r[3])];const result=(await pipe(texts,{pooling:'mean',normalize:true})).tolist();
  return rows.map((r,i)=>({r,sim:result[i+1].reduce((s,v,j)=>s+v*result[0][j],0)}));
 }
 const topics={environment:'pollution air environment climate',water:'water jal',transport:'transport bus vehicle',health:'health hospital',revenue:'revenue property land',labour:'labour labor jobs employment',families:'women child family',welfare:'welfare benefits',disaster:'disaster flood earthquake'};
 function regionFor(query,portals){
  const norm=s=>s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,' ').trim();
  const terms=' '+norm(query)+' ';
  const named=Object.keys(portals).find(s=>terms.includes(' '+norm(s)+' '));
  return named||(/\b(national|india)\b/i.test(query)?null:/\b(mysuru|mysore|bengaluru|bangalore)\b/i.test(query)?'Karnataka':c.area?.state);
 }
 c.answer=async function(raw,previous){
  const readingLanguage=c.lang;let answerLanguage='en';
  let q=raw,notes=[];if(readingLanguage!=='en'||/[^\u0000-\u024f]/.test(raw)){try{q=await c.translate(raw,'auto','en')}catch{notes.push('Query translation unavailable.')}}
  const ordinal=q.match(/^(?:(?:open|show|explain|choose|select|tell me about)\s+)?(?:the\s+)?(first|second|third|fourth|last)(?:\s+(?:one|option|service|result|link))?[.!?]*$/i);
  const follow=previous?.links?.length&&(ordinal||/^(?:how (?:do|can) i (?:apply|register|use it)(?: for (?:it|that))?|what (?:documents(?: (?:are required|do i need))?|is the fee|is the deadline)|(?:tell me )?more(?: details)?|where (?:do|can) i apply|what about (?:it|that)|(?:open|show) (?:it|that)|what next)\s*[?.!]*$/i.test(q.trim()));
  let selected;
  if(follow){
    const n=ordinal?['first','second','third','fourth'].indexOf(ordinal[1].toLowerCase()):0;
    selected=previous.links[n<0?previous.links.length-1:n];
  }
  const near=Object.entries(hints).map(([k,h])=>[k,rank(q,k+' '+h)]).sort((a,b)=>b[1]-a[1])[0];
  const nearby=/near|nearest|local|where|visit|around|station|toilet|temple|mosque|church|rto|office|museum|park/i.test(q);
  let text,links=[];
  if(follow){
   if(selected){
    const [name,url]=selected;
    const [services,overseas,exams]=await Promise.all(['online-services.json','overseas.json','exams.json'].map(data));
    const service=services.find(r=>r[4]===url),entry=overseas.find(r=>r[2]===url&&r[0]===name)||exams.find(r=>r[4]===url);
    text=name+'. '+(service?.[3]||entry?.[1]||'Use the linked source for the current instructions and next steps.');
    links=[[name,url],...(service?.[5]?.actions||[])];
   }else{text='That option is outside the previous list. Choose one of these services.';links=previous.links}
  }else if(/\b(nris?|oci|diaspora|overseas|abroad|consular|consulate|embassy|apostille|emigrate|norka|apnrts|gujarat card|rajasthani association)\b/i.test(q)){
   const rows=await data('overseas.json');
   const sorted=rows.map(r=>({r,score:rank(q,r[0])*2+rank(q,[r[1],r[3],r[4]].join(' '))})).sort((a,b)=>b.score-a.score);
   text='Overseas services depend on citizenship, residence and consular jurisdiction. Check the responsible authority’s instructions.';
   links=sorted.filter(x=>x.score>0).slice(0,4).map(x=>[x.r[0],x.r[2]]);links.push(['Browse overseas and NRI services','guide.html#overseas']);
  }else if(/\b(exams?|examinations?|recruitment|upsc|ssc|jee|neet|cuet|ctet|ibps|rrb|clat|nios|cbse|nda|chsl|tnpsc|bpsc|mpsc|psc)\b/i.test(q)&&!/scholarship/i.test(q)){
   const [exams,portals]=await Promise.all([data('exams.json'),data('state-portals.json')]);
   const state=regionFor(q,portals),results=exams.filter(r=>!state||r[0]==='India'||r[0]===state)
    .map(r=>({r,score:rank(q,r.slice(0,4).join(' '))+rank(q,r[2])+(state===r[0]?2:0)}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
   text='Check the exam authority’s current notification for eligibility, registration and dates.';
   links=results.slice(0,4).map(x=>[x.r[2],x.r[4]]);links.push(['Browse exam authorities','guide.html#exams']);
  }else if(/scholarship/i.test(q)&&/deadline|closing|open|last date/i.test(q)){
   let d,mode='Publisher listing';try{const r=await fetch('/api/schemes');if(!r.ok)throw Error();d=await r.json()}catch{d=await data('schemes-snapshot.json');mode='Saved listing'}
   const matches=d.items.slice().sort((a,b)=>rank(q,b.title)-rank(q,a.title)).slice(0,2);
   text=mode+' · '+new Date(d.checkedAt).toLocaleDateString('en-IN')+' · '+matches.map(r=>r.title+' — '+r.dates.filter(v=>/application open till/i.test(v)).join(', ')).join(' · ');
   links=[['Check all scheme deadlines','index.html#verify'],['National Scholarship Portal','https://scholarships.gov.in/']];
  }else if(/weather|temperature/i.test(q)&&(/delhi/i.test(q)||c.area?.state==='Delhi')){
   try{const r=await fetch('/api/weather');if(!r.ok)throw Error();const d=await r.json();text='Central Delhi · '+d.temperature+' °C, feels like '+d.feels+' °C · '+d.time+' IST'}catch{text='The central Delhi weather feed is unavailable.'}links=[['Delhi weather and drinking water','index.html#cool'],['India Meteorological Department','https://mausam.imd.gov.in/']];
  }else if(/notice|bulletin|announcement|latest news|public update/i.test(q)){
   const portals=await data('state-portals.json'),state=regionFor(q,portals);
   if(state&&state!=='Delhi'){
    const archives=await data('regional-notices.json');links=[...(archives[state]||[]),[state+' government','https://'+portals[state]+'/']];
    text='Official publication sources for '+state+'. Open a publisher to check its latest notices.';
   }else{
   const ranked=Object.entries(topics).map(([k,v])=>[k,rank(q,v)]).sort((a,b)=>b[1]-a[1]);
   const k=(state==='Delhi')?(ranked[0][1]?ranked[0][0]:'environment'):'india';
   let feed,mode='Publisher feed';try{const res=await fetch('/api/board/'+k);if(!res.ok)throw Error();feed=await res.json()}catch{feed=(await data('board-snapshots.json'))[k];try{const r=await fetch('/api/edition/'+k);if(r.ok){const d=await r.json();if(Date.parse(d.checkedAt)>Date.parse(feed.checkedAt))feed=d}}catch{}mode='Saved edition'}
   text=mode+' · '+feed.publisher+' · retrieved '+new Date(feed.checkedAt).toLocaleDateString('en-IN');links=feed.items.slice().sort((a,b)=>rank(q,b.title)-rank(q,a.title)).slice(0,4).map(r=>[r.title,r.url]);links.push(['Browse public notices','guide.html#notices']);}
  }else if(nearby&&near?.[1]&&!/apply|renew|eligibility|application status/i.test(q)){
   if(!c.area){text='Choose your area or enter a PIN in the nearby guide to find '+near[0].toLowerCase()+'.';links=[['Find places across India','guide.html?kind='+encodeURIComponent(near[0])+'#nearby']]}
   else{let rows=[];try{const d=await c.nearby(near[0]);rows=d.items;text=rows.length?'Mapped '+near[0].toLowerCase()+' near '+c.area.town+(d.directory?' · postal directory edition':' · checked '+new Date(d.checkedAt).toLocaleDateString('en-IN')):'No matching places were returned for this area.'}catch{text='The live map source is unavailable for this search.'}links=rows.slice(0,4).map(r=>[r[1],'https://www.google.com/maps/dir/?api=1&destination='+r[2]+','+r[3]]);links.push(['Open area search','guide.html?kind='+encodeURIComponent(near[0])+'#nearby'])}
  }else{
   const services=await data('online-services.json'),portals=await data('state-portals.json');let rows=[...services,...Object.entries(portals).map(([s,h])=>[s,'Government portal',s+' government','State or union territory services and notices','https://'+h+'/'])];
   const place=regionFor(q,portals);
   if(place)rows=rows.filter(r=>r[0]===place||r[0]==='India');
   let scored=rows.map(r=>({r,n:rank(q,r.slice(0,4).join(' '))}));
   const deadline=new Promise(resolve=>setTimeout(()=>resolve(null),2800));
   try{const candidates=scored.sort((a,b)=>b.n-a.n).slice(0,20);const sem=await Promise.race([semantic(q,candidates.map(x=>x.r)),deadline]);if(sem)for(const [i,s] of sem.entries())if(s.sim>.30)candidates[i].n+=s.sim*5}catch{}
   scored=scored.filter(x=>x.n>0).sort((a,b)=>(b.n+(b.r[0]===place?2:0))-(a.n+(a.r[0]===place?2:0)));
   text=scored.length?'Relevant services · open the publisher for current eligibility, fees and application status.':'Try a service name, a nearby place type or a public notice topic.';links=scored.slice(0,4).map(x=>[x.r[2]+' · '+x.r[0],x.r[4]]);links.push(['Browse services and schemes',place?'guide.html?state='+encodeURIComponent(place)+'#online':'guide.html#online']);
  }
  const context={links:links.map(pair=>[...pair])};
  text=[text,...notes].join(' ');if(readingLanguage!=='en'){try{const [translated,translatedLinks]=await Promise.all([c.translate(text,'auto',readingLanguage),Promise.all(links.map(async ([t,u])=>[await c.translate(t,'auto',readingLanguage),u]))]);text=translated;links=translatedLinks;answerLanguage=readingLanguage}catch{text+=' Answer translation is unavailable.'}}
  return {text,links,language:answerLanguage,context};
 };
})();
