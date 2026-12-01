const official={
  nsp:'https://scholarships.gov.in/',schemes:'https://scholarships.gov.in/All-Scholarships',
  apply:'https://scholarships.gov.in/ApplicationForm/',otr:'https://scholarships.gov.in/otrapplication/#/login-page',
  notices:'https://scholarships.gov.in/student-announcements',
  metro:'https://delhimetrorail.com/pages/en/contact-us',feedback:'https://pcms.dmrc.org/careqr/',access:'https://delhimetrorail.com/otherdocuments/Divyangjan%20Website-6-03-21.pdf',
  water:'https://delhijalboard.delhi.gov.in/jalboard/about-us',waterHelp:'https://delhijalboard.delhi.gov.in/jalboard/contact-us',
  weather:'https://mausam.imd.gov.in/',recall:'https://foscos.fssai.gov.in/food-recall',
  foodHelp:'https://foscos.fssai.gov.in/consumergrievance/',grievance:'https://pgportal.gov.in/'
};
function sourceLink(key,label){return '<a class="source-action" href="'+official[key]+'">'+label+' ↗</a>'}
function info(title,body){return '<article><h3>'+title+'</h3>'+body+'</article>'}
function mapSearch(query,label){return '<a class="source-action" href="https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(query)+'">'+label+' ↗</a>'}
function scholarshipActions(){
  return info('Check your application with NSP','<p>For fresh and renewal applications from 2024–25 onward, sign in with your OTR to see the status recorded by NSP. New applicants can register or apply there.</p>'+sourceLink('apply','Sign in to NSP to apply or check status')+sourceLink('otr','Register for OTR')+'<a class="source-action" href="https://scholarships.gov.in/Students">Earlier applications and payment tracking ↗</a>');

}
function feedPanel(kind){
  const notice=kind==='notices';
  return '<article><small>'+(notice?'National Scholarship Portal':'Open-Meteo · Central Delhi')+'</small><h3>'+(notice?'Portal announcements':'Current weather estimate')+'</h3><div data-feed="'+kind+'" role="status">Loading source…</div><button data-refresh="'+kind+'">Refresh</button> '+(notice?sourceLink('notices','Official student notices'):sourceLink('weather','IMD forecasts and warnings')+' · <a href="https://open-meteo.com/">Weather data by Open-Meteo</a>')+'</article>';
}
async function loadFeed(box){
  if(!box)return;
  const kind=box.dataset.feed;
  const button=box.parentElement.querySelector('[data-refresh]');
  button.disabled=true;
  try{
    const res=await fetch('/api/'+kind,{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error();
    const data=await res.json();
    const ageHours=(Date.now()-Date.parse(data.time+'+05:30'))/3600000;
    const ageLabel=ageHours>2?'Older model estimate · ':'';
    const lines=kind==='notices'?data.items:[ageLabel+data.temperature+' °C · Feels like '+data.feels+' °C. Model time '+data.time.replace('T',' ')+' IST.'];
    if(!Array.isArray(lines)||!lines.length)throw Error();
    const label=document.createElement('small');
    label.textContent='Retrieved '+new Date(data.checkedAt).toLocaleString()+' · cached up to 15 minutes';
    box.replaceChildren(label);
    if(kind==='notices'){
      try{
        const prior=JSON.parse(localStorage.getItem('civora.notice-history')||'null');
        const additions=Array.isArray(prior)?lines.filter(text=>!prior.includes(text)):[];
        const status=document.createElement('p');
        status.textContent=prior ? additions.length+' new or revised announcements since the last successful check on this device.' : 'First check on this device. Future checks compare the published text.';
        box.append(status);
        localStorage.setItem('civora.notice-history',JSON.stringify(lines));
        if(additions.length){
          const details=document.createElement('details'),title=document.createElement('summary');
          title.textContent='Read new or revised announcements';details.append(title);
          for(const text of additions){const item=document.createElement('p');item.textContent=text;details.append(item)}
          box.append(details);
        }
      }catch{}
    }
    for(const text of lines){
      const p=document.createElement('p');p.textContent=text;box.append(p);
    }
  }catch{box.textContent='The source could not be refreshed. Use the official link below for the latest information.'}
  finally{button.disabled=false}
}
function realNotices(){return feedPanel('notices')+info('Check dates before acting','<p>Notices may cover different years and application types. Check the latest listing for your scheme before submitting.</p>'+sourceLink('schemes','Find my scheme'))}
function foodLookup(){return info('Search India’s food recall register','<p>Keep the packet with you. Open FoSCoS Food Recall, find the product or food business, then compare the brand, batch or lot number, recall dates and status against the label. A missing result does not establish product safety.</p>'+sourceLink('recall','Search official food recalls'))+info('Raise a food safety concern','<p>Use Food Safety Connect to send the regulator the product and business details.</p>'+sourceLink('foodHelp','Open Food Safety Connect'))}
function waterDirectory(){return catalogPanel('water')+feedPanel('weather')+info('Find drinking water in Delhi','<p>Delhi Jal Board lists water ATM installations in areas including Dwarka, Narela and Holambi Kalan. The listings do not supply current opening hours, access conditions or dispenser status. Confirm availability before travelling.</p>'+sourceLink('water','Read Delhi Jal Board coverage')+mapSearch('drinking water ATM Delhi','Search mapped water points')+sourceLink('waterHelp','Contact Delhi Jal Board'))}
function metroAssistance(){
  return info('Confirm lift service or report a fault','<p>Before travelling, call DMRC and give the station name and gate or lift number from the directory below. For a written report, use DMRC’s Digital Feedback Book.</p><a class="source-action" href="tel:155370">Call DMRC · 155370</a>'+sourceLink('feedback','Report a metro issue to DMRC')+sourceLink('metro','DMRC contact details'));
}
function contactDesk(){return info('Lodge or track a grievance on CPGRAMS','<p>Sign in to file with the relevant authority. If you already filed, use the registration number on your acknowledgement to track the case.</p><a class="source-action" href="https://pgportal.gov.in/Signin">Sign in to lodge a grievance ↗</a><a class="source-action" href="https://pgportal.gov.in/Status">Track an existing grievance ↗</a>')+info('Contact the responsible service',sourceLink('feedback','Report a Delhi Metro issue')+sourceLink('waterHelp','Report a Delhi water problem')+sourceLink('foodHelp','Report a food safety concern')+sourceLink('grievance','Lodge or track a public grievance'))}
function publicSources(){return info('Sources and freshness','<p>NSP schemes, NSP announcements, OpenStreetMap water points and central Delhi weather are retrieved on demand and may be cached for 15 minutes. Weather values are model estimates. Read the retrieval and model timestamps before use.</p>'+sourceLink('nsp','NSP')+'<a href="https://open-meteo.com/en/docs">Open-Meteo documentation ↗</a>')+info('Delhi location coverage','<p>The searchable entrance directory contains complete station rows from DMRC’s published access guide. Lift operation has no verified live feed here. Use the DMRC helpline for current operating information. Water point coordinates come from OpenStreetMap via Overpass. Delhi Jal Board coverage is area-level.</p>'+sourceLink('access','DMRC access guide')+sourceLink('water','Delhi Jal Board'))+info('Food and civic services','<p>Recall searches, applications and grievances are completed with the responsible authority. CIVORA does not receive portal credentials or submission outcomes.</p>'+sourceLink('recall','FoSCoS recall register')+sourceLink('grievance','CPGRAMS'))}
