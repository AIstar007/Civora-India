/* Region preferences and public postal index. Device coordinates stay in memory. */
window.Civora=(()=>{
 const read=k=>{try{return JSON.parse(localStorage.getItem('civora.'+k))}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem('civora.'+k,JSON.stringify(v))}catch{}};
 const languages={en:'English',as:'অসমীয়া',bn:'বাংলা',brx:'बड़ो',doi:'डोगरी',gu:'ગુજરાતી',hi:'हिन्दी',kn:'ಕನ್ನಡ',ks:'کٲشُر',gom:'कोंकणी',mai:'मैथिली',ml:'മലയാളം',mni:'মৈতৈলোন্',mr:'मराठी',ne:'नेपाली',or:'ଓଡ଼ିଆ',pa:'ਪੰਜਾਬੀ',sa:'संस्कृतम्',sat:'ᱥᱟᱱᱛᱟᱲᱤ',sd:'سنڌي',ta:'தமிழ்',te:'తెలుగు',ur:'اردو',lus:'Mizo',kha:'Khasi'};
 const regional={'Assam':'as','West Bengal':'bn','Tripura':'bn','Goa':'gom','Gujarat':'gu','Karnataka':'kn','Kerala':'ml','Lakshadweep':'ml','Maharashtra':'mr','Manipur':'mni','Mizoram':'lus','Odisha':'or','Punjab':'pa','Chandigarh':'pa','Tamil Nadu':'ta','Puducherry':'ta','Telangana':'te','Andhra Pradesh':'te','Jammu & Kashmir':'ks','Sikkim':'ne','Meghalaya':'kha','Ladakh':'en','Nagaland':'en','Arunachal Pradesh':'en'};
 let area=read('area'),position=null,lang=read('language')||'en',index;
 const emit=name=>window.dispatchEvent(new Event('civora:'+name));
 async function postal(){if(!index)index=(async()=>{const r=await fetch('postal.bin');if(!r.ok)throw Error();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()})().catch(e=>{index=null;throw e});return index}
 function pick(record,states){return {pin:record[0],town:record[1],state:states[record[2]],district:record[3],lat:record[4],lon:record[5],office:record.length>6}}
 const norm=v=>String(v).toLowerCase().trim().normalize('NFKC');
 async function search(q){
  const [states,rows]=await postal(),v=norm(q);if(v.length<2)return [];
  const aliases={bangalore:'bengaluru',bombay:'mumbai',calcutta:'kolkata',madras:'chennai'};
  const terms=[v,...Object.entries(aliases).filter(pair=>pair.includes(v)).flat()],found=[];
  for(const row of rows){const t=norm(row[1]),d=norm(row[3]),st=norm(states[row[2]]);let rank=terms.some(s=>s===row[0]||s===t)?0:terms.some(s=>t.startsWith(s))?1:terms.some(s=>d===s||st===s)?2:terms.some(s=>(t+' '+d+' '+st).includes(s))?3:4;if(rank<4)found.push([rank,row])}
  return found.sort((a,b)=>a[0]-b[0]).slice(0,/^[1-9]\d{5}$/.test(v)?Infinity:16).map(x=>pick(x[1],states));
 }
 function km(lat,lon,a,b){const r=Math.PI/180;return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a-lat)*r/2)**2+Math.cos(lat*r)*Math.cos(a*r)*Math.sin((b-lon)*r/2)**2)))}
 async function locate(){if(!navigator.geolocation)throw Error('Location unavailable');const p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{enableHighAccuracy:true,timeout:15000,maximumAge:60000}));const {latitude:lat,longitude:lon}=p.coords;return {area:await postalArea(lat,lon),position:[lat,lon]};}
 async function postalArea(lat,lon){const [states,rows]=await postal();let best=null,min=Infinity;
  for(const row of rows){if(Math.abs(row[4]-lat)>1||Math.abs(row[5]-lon)>1)continue;const d=km(lat,lon,row[4],row[5]);if(d<min){min=d;best=row}}
  if(!best||min>50)throw Error('No nearby Indian postal locality found');return pick(best,states);
 }
 const types=['Police stations','RTO offices','Places of worship','Government offices','Courts','Passport offices','Water offices','Bus stops','Metro stations','Public toilets','Parks','Drinking water','Hospitals','Post offices','Markets','Monuments','Museums','Libraries','Food & visits'];
 async function nearby(type){const c=center();if(!c)throw Error();if(type==='Post offices'){
   const [states,rows]=await postal();
   const items=rows.filter(r=>r.length>6 && (r[0]===area.pin || (Math.abs(r[4]-c[0])<.08 && Math.abs(r[5]-c[1])<.09 && km(...c,r[4],r[5])<=6)))
     .map(r=>[type,r[1],r[4],r[5],'Postal directory',[r[3],states[r[2]],'PIN '+r[0],r[6]==='Delivery'?'Delivery office':['Non Delivery','Non-Delivery'].includes(r[6])?'Non-delivery office':''].filter(Boolean).join(' · '),'https://www.indiapost.gov.in/']);
   items.sort((a,b)=>km(...c,a[2],a[3])-km(...c,b[2],b[3]));
   return {items,directory:true};
  }
  const res=await fetch('/api/nearby?'+new URLSearchParams({lat:c[0].toFixed(2),lon:c[1].toFixed(2),kind:type}));if(!res.ok)throw Error();const data=await res.json();data.items.sort((a,b)=>km(...c,a[2],a[3])-km(...c,b[2],b[3]));return data}
 function center(){return position||(area?[area.lat,area.lon]:null)}
 function setArea(a,p=null){area=a;position=p;save('area',a);save('locationMode',p?'gps':a?'manual':'all');save('visited',true);emit('region')}
 function language(l){if(!Object.hasOwn(languages,l))return;lang=l;save('language',l);emit('language')}
 return {get gpsPosition(){return position},get area(){return area},get lang(){return lang},languages,types,read,save,search,locate,postalArea,setArea,language,center,km,nearby,suggest:a=>regional[a?.state]||'hi'};
})();
