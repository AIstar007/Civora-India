const deskDialog = document.getElementById('desk-dialog');

function deskRow(route, title, detail, image) {
  return '<a class="desk-row" href="#'+route+'"><img src="print-'+image+'.webp" alt=""><span><b>'+title+'</b><small>'+detail+'</small></span><i aria-hidden="true">↗</i></a>';
}

function deskRecords() {
  const shortcuts = savedStops.map(id => deskRow(services[id][0],editionNames[id],services[id][2],id));
  return shortcuts.length?'<section><h3>Saved services</h3>'+shortcuts.join('')+'</section>':
    '<p>Save a service from its poster to find it here.</p><a class="desk-start" href="#directory">Browse services →</a>';
}

document.getElementById('open-desk').addEventListener('click',()=>{
  document.getElementById('desk-records').innerHTML=deskRecords();
  deskDialog.showModal();
});
deskDialog.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link)return;
  deskDialog.close();
});
