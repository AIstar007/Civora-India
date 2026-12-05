import {districtItems} from './district.mjs';
import districtSources from './district-sources.json' with {type:'json'};
export const boardSources = Object.fromEntries([
  ['environment','Environment','environment'],['transport','Transport','transport'],
  ['health','Health & family welfare','health'],['revenue','Revenue & district administration','revenue'],
  ['labour','Labour & employment','labour'],['water','Delhi Jal Board','delhijalboard'],
  ['families','Women & child development','wcd'],['welfare','Social welfare','socialwelfare'],
  ['disaster','Disaster management','ddma']
].map(([key,label,host])=>[key,{label,url:'https://'+host+'.delhi.gov.in/notifications'}]));
boardSources.india={label:'Press Information Bureau',url:'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3'};
Object.assign(boardSources,districtSources);
function boardText(s=''){
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#0?39;|&apos;/gi,"'").replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g,' ').trim();
}
export function parseBulletins(key,html){
  const src=boardSources[key], items=[], seen=new Set();
  if(src.region)return {items:districtItems(html,src.url,boardText),source:src.url,publisher:src.label,region:src.region,checkedAt:new Date().toISOString()};
  for(const block of html.matchAll(key==='india'?/<item>([\s\S]*?)<\/item>/gi:/<li>\s*<div class="notification-view">([\s\S]*?)<\/li>/gi)){
    const field=(re)=>boardText(block[1].match(re)?.[1]);
    const title=field(key==='india'?/<title>([\s\S]*?)<\/title>/i:/class="tab-title">([\s\S]*?)<\/div>/i);
    const href=field(key==='india'?/<link>([\s\S]*?)<\/link>/i:/class="tab-view"[^>]*href="([^"]+)"/i);
    if(!title||!href)continue;
    let url;
    try{url=new URL(href,src.url)}catch{continue}
    if(url.origin!==new URL(src.url).origin||seen.has(url.href))continue;
    seen.add(url.href);
    items.push({title,url:url.href,date:field(key==='india'?/<pubDate>(.*?)<\/pubDate>/i:/class="tab-date">([\s\S]*?)<\/div>/i).replace(/^Date\s*:\s*/i,'')});
    if(items.length===30)break;
  }
  if(!items.length)throw Error('No published records parsed');
  return {items,source:src.url,publisher:src.label,checkedAt:new Date().toISOString()};
}
export async function boardResponse(key){
  const res=await fetch(boardSources[key].url,{signal:AbortSignal.timeout(7000)});
  if(!res.ok)throw Error('Publisher unavailable');
  return parseBulletins(key,await res.text());
}
