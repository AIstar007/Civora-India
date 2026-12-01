const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const app={querySelector:()=>null,insertAdjacentHTML(_,html){this.innerHTML+=html}};
const sandbox={location:{hash:'#verify'},document:{querySelector:()=>app,querySelectorAll:()=>[]},window:{},addEventListener(){},accents:[],stops:Array.from({length:6},()=>['']),currentStop:0};
vm.createContext(sandbox);
for(const file of ['public-services','directory-data','app'])vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),sandbox);
for(const [route,targets] of Object.entries({
  'verify/1':['https://scholarships.gov.in/ApplicationForm/','data-catalog="schemes"'],
  'community/0':['https://pcms.dmrc.org/careqr/','https://pgportal.gov.in/Signin','https://pgportal.gov.in/Status'],
  'lift/report-0':['tel:155370','https://pcms.dmrc.org/careqr/','data-catalog="stations"']
})){
  sandbox.location.hash='#'+route;vm.runInContext('render()',sandbox);
  for(const target of targets)assert(app.innerHTML.includes(target),target);
  assert.doesNotMatch(app.innerHTML,/self-reported stage|save observation|track on this device|personal station observation/i);
}
console.log('Official provider links and legacy route checks passed');
