export function districtItems(html,source,clean){
  for(const [table] of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)){
    const headers=Array.from(table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi),m=>clean(m[1]).toLowerCase());
    const title=headers.indexOf('title'),start=headers.findIndex(h=>h==='start date'||h==='date'),end=headers.indexOf('end date');
    if(title<0||start<0)continue;
    const items=[];
    for(const [row] of table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
      const cells=Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>m[1]);
      const name=clean(cells[title]),date=clean(cells[start]);
      if(!name||!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(date))continue;
      const href=cells.at(-1)?.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
      let url=source;
      if(href){try{const target=new URL(href,source);if(target.protocol==='https:'&&(target.origin===new URL(source).origin||target.hostname.endsWith('.s3waas.gov.in')))url=target.href}catch{}}
      const until=clean(cells[end]);
      items.push({title:name,url,date:end<0?date:'Listing from '+date+(until?' to '+until:''),description:clean(cells[headers.indexOf('description')])});
      if(items.length===30)break;
    }
    if(items.length)return items;
  }
  throw Error('No dated district records');
}
