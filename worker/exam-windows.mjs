function registrationDates(html){
  function date(label){
    const m=html.match(new RegExp(label+'\\s*</td>\\s*<td[^>]*>\\s*(\\d{2})/(\\d{2})/(\\d{4})','i'));
    return m&&[m[3],m[2],m[1]].join('-');
  }
  const start=date('Commencement of online registration of application'),end=date('Closure of registration of application');
  return start&&end&&start<=end?{start,end}:null;
}
export async function bankWindows(fetcher=fetch){
  async function page(url){const res=await fetcher(url,{signal:AbortSignal.timeout(6000)});if(!res.ok)throw Error();return res.text()}
  const html=await page('https://www.ibps.in/'),seen=new Set(),jobs=[];
  for(const m of html.matchAll(/<a\b[^>]*href="(https:\/\/ibpsreg\.ibps\.in\/[a-z0-9]+\/)"[^>]*>([\s\S]*?)<\/a>/gi)){
    if(seen.has(m[1]))continue;
    const employer=m[2].match(/<h4[^>]*>([^<]+)<\/h4>/i)?.[1],title=m[2].match(/<p[^>]*>([^<]+)<\/p>/i)?.[1];
    if(!employer||!title||!m[2].includes('Registration From'))continue;
    seen.add(m[1]);jobs.push({title:employer.trim()+' · '+title.trim(),url:m[1]});if(jobs.length===6)break;
  }
  const checkedAt=new Date().toISOString();
  const records=await Promise.all(jobs.map(async job=>{try{const dates=registrationDates(await page(job.url));return dates&&{...job,...dates,category:'Banking recruitment',phase:'Registration',checkedAt}}catch{return null}}));
  const items=records.filter(Boolean);if(!items.length)throw Error('No confirmed registration dates');
  return {items,checkedAt};
}
