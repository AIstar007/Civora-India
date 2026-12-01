const placeTags={
  'Police stations':'["amenity"="police"]','RTO offices':'["name"~"transport office|(^| )RTO( |$)|motor vehicles department|licensing authority","i"]',
  'Places of worship':'["amenity"="place_of_worship"]','Government offices':'["office"="government"]','Courts':'["amenity"="courthouse"]',
  'Passport offices':'["name"~"passport|seva kendra.*passport","i"]','Water offices':'["name"~"water board|jal board|jal sansthan|jal nigam","i"]',
  'Bus stops':'["highway"="bus_stop"]','Metro stations':'["railway"="station"]["station"="subway"]','Public toilets':'["amenity"="toilets"]',
  'Parks':'["leisure"="park"]','Drinking water':'["amenity"="drinking_water"]','Hospitals':'["amenity"="hospital"]','Post offices':'["amenity"="post_office"]',
  'Markets':'["amenity"="marketplace"]','Monuments':'["historic"~"monument|fort|tomb"]','Museums':'["tourism"="museum"]','Libraries':'["amenity"="library"]','Food & visits':'["amenity"="restaurant"]["name"]'
};
export async function nearbyResponse(url,ctx,fetcher=fetch){
  const lat=Number(url.searchParams.get('lat')),lon=Number(url.searchParams.get('lon')),kind=url.searchParams.get('kind');
  if(!Object.hasOwn(placeTags,kind)||!(lat>=6&&lat<=38&&lon>=68&&lon<=98))return Response.json({error:'Invalid area or category'},{status:400});
  const y=lat.toFixed(2),x=lon.toFixed(2),tag=placeTags[kind];
  const cache=globalThis.caches?.default,key=new Request(url.origin+'/api/nearby?'+new URLSearchParams({lat:y,lon:x,kind}));
  const hit=await cache?.match(key);if(hit)return hit;
  const bounds=[Number(y)-.055,Number(x)-.065,Number(y)+.055,Number(x)+.065].map(v=>v.toFixed(3)).join(',');
  const q='[out:json][timeout:15];nwr'+tag+'('+bounds+');out center 150;';
  for(const host of ['https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter']){
    try{const res=await fetcher(host+'?data='+encodeURIComponent(q),{signal:AbortSignal.timeout(10000)});if(!res.ok)continue;
      const d=await res.json();if(!Array.isArray(d.elements)||d.remark)continue;
      const items=d.elements.filter(n=>!['no','private'].includes(n.tags?.access)&&Number.isFinite((n.center||n).lat)&&Number.isFinite((n.center||n).lon)).map(n=>[kind,n.tags?.['name:en']||n.tags?.name||kind,(n.center||n).lat,(n.center||n).lon,'OpenStreetMap',[n.tags?.['addr:street'],n.tags?.religion].filter(Boolean).join(' · '),'https://www.openstreetmap.org/'+n.type+'/'+n.id,'']);
      const response=Response.json({items,checkedAt:new Date().toISOString()},{headers:{'Cache-Control':'public,max-age=3600'}});if(cache)ctx.waitUntil(cache.put(key,response.clone()));return response;
    }catch{}
  }
  return Response.json({error:'Map publisher unavailable'},{status:503});
}
