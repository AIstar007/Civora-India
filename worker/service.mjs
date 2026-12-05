import {bankWindows} from './exam-windows.mjs';
import {nearbyResponse} from './nearby.mjs';
import {boardSources,boardResponse} from './bulletins.mjs';
import {catalogResponse} from './catalog.mjs';
const scholarshipHost='https://scholarships.gov.in/';
const weatherSource='https://api.open-meteo.com/v1/forecast?latitude=28.63&longitude=77.22&current=temperature_2m,apparent_temperature&timezone=Asia%2FKolkata';
export function announcements(html){
  const section=html.replace(/<!--[\s\S]*?-->/g,'').match(/id=["']table_scroll["'][^>]*>([\s\S]*?)<\/div>/i);
  if(!section) throw Error('Announcement section unavailable');
  const items=Array.from(section[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi),match=>
    match[1].replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
  ).filter(Boolean).slice(0,30);
  if(!items.length)throw Error('Empty announcements');
  return items;
}
export async function sourceResponse(kind,fetcher=fetch){
  const init={signal:AbortSignal.timeout(8000)};
  const data=await fetcher(kind==='notices'?scholarshipHost:weatherSource,init);
  if(!data.ok)throw Error('Source unavailable');
  const checkedAt=new Date().toISOString();
  if(kind==='notices')return {items:announcements(await data.text()),checkedAt};
  const {current,current_units}=await data.json();
  if(!Number.isFinite(current?.temperature_2m)||!Number.isFinite(current?.apparent_temperature)||current_units?.temperature_2m!=='°C'||current_units?.apparent_temperature!=='°C'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(current.time))throw Error('Incomplete weather');
  return {temperature:current.temperature_2m,feels:current.apparent_temperature,time:current.time,checkedAt};
}
export default {async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/edition/')){
    const topic=url.pathname.slice(13);
    if(!Object.hasOwn(boardSources,topic))return new Response(null,{status:404});
    if(!env?.BUCKET)return Response.json({error:'Edition storage unavailable'},{status:503});
    const key='editions/'+topic+'.json';
    if(request.method==='POST'){
      try{const prior=await env.BUCKET.get(key);const prev=prior?await prior.json():null;
        if(prev&&Date.now()-Date.parse(prev.checkedAt)<3600000)return Response.json({checkedAt:prev.checkedAt,count:prev.items.length});
        const current=await boardResponse(topic);await env.BUCKET.put(key,JSON.stringify(current));
        return Response.json({checkedAt:current.checkedAt,count:current.items.length});
      }catch{return Response.json({error:'Could not update this publisher'},{status:503})}
    }
    if(request.method==='GET'){const obj=await env.BUCKET.get(key);return obj?new Response(obj.body,{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}}):new Response(null,{status:404})}
    return new Response(null,{status:405});
  }
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  if(url.pathname==='/api/exam-windows'){try{return Response.json(await bankWindows(),{headers:{'Cache-Control':'public,max-age=900'}})}catch{return Response.json({error:'Publisher unavailable'},{status:503})}}
  if(url.pathname==='/api/nearby')return nearbyResponse(url,ctx);
  const boardKey=url.pathname.startsWith('/api/board/')?url.pathname.slice(11):'';
  const board=Object.hasOwn(boardSources,boardKey);
  if(board||['/api/notices','/api/weather','/api/schemes','/api/water'].includes(url.pathname)){
    try{
      const kind=url.pathname.slice(5);
      const payload=board?await boardResponse(boardKey):['schemes','water'].includes(kind)?await catalogResponse(kind):await sourceResponse(kind);
      const response=Response.json(payload,{headers:{'Cache-Control':'public, max-age=900'}});
      return response;
    }catch{return Response.json({error:'Source temporarily unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
  }
  const file=assets[url.pathname==='/'?'/index.html':url.pathname];
  if(!Array.isArray(file))return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':file[0],'Cache-Control':'no-cache'}});
}};
