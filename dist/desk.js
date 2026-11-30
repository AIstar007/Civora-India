const deskDialog = document.getElementById('desk-dialog');

function deskRow(route, title, detail, image) {
  return '<a class="desk-row" href="#'+route+'"><img src="print-'+image+'.webp" alt=""><span><b>'+title+'</b><small>'+detail+'</small></span><i aria-hidden="true">↗</i></a>';
}

function deskRecords() {
  const shortcuts = savedStops.map(id => deskRow(services[id][0],editionNames[id],services[id][2],id));
  const cases = state.cases.map(item => {
    const due = deadline(item.id,item.stage,state.revised);
    return deskRow('verify/'+item.id,schemes[item.id].name,stages[item.stage]+(due?' · Due '+due:''),0);
  });
  const reports = places.map((place,id)=>({place,report:state.reports[id],id}))
    .filter(item=>item.report).sort((a,b)=>b.report.time-a.report.time)
    .map(({place,report,id})=>deskRow(place[2]+'/place-'+id,place[0],
      'Practice record · '+availability(report,Date.now())+' · '+new Date(report.time).toLocaleString(),place[2]==='cool'?3:2));
  function group(name,rows) {
    return rows.length?'<section><h3>'+name+'</h3>'+rows.join('')+'</section>':'';
  }
  return group('Saved services',shortcuts)+group('My applications',cases)+group('Latest facility observations',reports) ||
    '<p>Your saved services, tracked applications and practice observations appear here on this device.</p><a class="desk-start" href="#directory">Browse services →</a>';
}

document.getElementById('open-desk').addEventListener('click',()=>{
  document.getElementById('desk-records').innerHTML=deskRecords();
  deskDialog.showModal();
});
deskDialog.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link)return;
  deskDialog.close();
  if(location.hash===link.hash)focusDeskDestination();
});
function focusDeskDestination(){
  const match=location.hash.match(/^#(?:lift|cool)\/place-([0-3])$/);
  if(match){
    const link=document.querySelector('a[href="#community/'+match[1]+'"]');
    link?.focus();
  }else if(/^#verify\/[0-2]$/.test(location.hash)) focusCase();
}
window.addEventListener('hashchange',focusDeskDestination);
focusDeskDestination();
