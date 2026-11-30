const schemesUrl='https://scholarships.gov.in/All-Scholarships';
const waterQuery='[out:json][timeout:16];node(28.48,77.05,28.79,77.36)["amenity"="drinking_water"];out 150;';
const waterUrl='https://maps.mail.ru/osm/tools/overpass/api/interpreter?data='+encodeURIComponent(waterQuery);
function clean(value){
  return value.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
}
export function parseSchemes(html){
  const rows=html.replace(/<!--[\s\S]*?-->/g,'').split(/<h6\s*>/i).slice(1);
  const items=[];
  for(const row of rows){
    const title=clean(row.split(/<\/h6>/i)[0]);
    const dates=Array.from(row.matchAll(/<span\b[^>]*>([^<>]+)<\/span>/gi),m=>clean(m[1])).filter(text=>/\d{2}-\d{2}-\d{4}/.test(text));
    if(!title||!dates.length)continue;
    const pdf=row.match(/href="(https:\/\/scholarships\.gov\.in\/public\/schemeGuidelines\/[\w.-]+\.pdf)"[^>]*>\s*Specifications/i)?.[1];
    items.push({title,dates,guidelines:pdf&&!pdf.includes('not_available')?pdf:null});
  }
  if(!items.length)throw Error('NSP layout unavailable');
  return items;
}
export function parseWater(data){
  if(data.remark||!Array.isArray(data.elements)||!data.osm3s?.timestamp_osm_base)throw Error('Incomplete map');
  return data.elements.filter(n=>n.type==='node'&&Number.isSafeInteger(n.id)&&Number.isFinite(n.lat)&&Number.isFinite(n.lon)&&n.tags?.amenity==='drinking_water'&&!['private','no'].includes(n.tags.access)).map(n=>({id:n.id,lat:n.lat,lon:n.lon,title:n.tags['name:en']||n.tags.name||'Mapped drinking water point',access:n.tags.access||null,fee:n.tags.fee||null}));
}
export async function catalogResponse(kind,fetcher=fetch){
  const res=await fetcher(kind==='schemes'?schemesUrl:waterUrl,{signal:AbortSignal.timeout(18000)});
  if(!res.ok)throw Error('Provider unavailable');
  const checkedAt=new Date().toISOString();
  if(kind==='schemes')return {items:parseSchemes(await res.text()),checkedAt};
  const data=await res.json();
  return {items:parseWater(data),checkedAt,sourceTime:data.osm3s.timestamp_osm_base};
}
