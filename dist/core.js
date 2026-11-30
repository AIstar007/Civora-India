const stages = ['Preparing','Submitted','Correction requested','Institute verified','Closed'];
const actions = ['Student · Check the application and submit through NSP.','Institute · Ask your nodal officer to confirm receipt.','Student · Review the defect in NSP and confirm the correction window.','Authority · Follow the next verification step in NSP.','No pending follow-up recorded.'];
const schemes = [
 {name:'PM-USP CSSS · Fresh',dates:['2026-11-30',null,null,null,null]},
 {name:'PM-USP CSSS · Renewal',dates:['2026-10-31','2026-11-15',null,'2026-11-30',null]},
 {name:'Practice scholarship · Example',dates:['2026-12-01',null,null,null,null]}
];
function deadline(scheme,stage,revised){return scheme===2 && stage===0 && revised?'2026-12-08':schemes[scheme].dates[stage]}
function availability(report,now){return report && now>=report.time && now-report.time<6*3600000?report.state:'Unknown'}
function recall(product,lot){const norm=s=>s.trim().toUpperCase();return norm(product)==='DEMO OATS' && norm(lot)==='DX-041'}
if(typeof module!=='undefined')module.exports={deadline,availability,recall};
