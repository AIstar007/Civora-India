import http from 'node:http';
import {execFileSync} from 'node:child_process';
execFileSync('python3',['scripts/build-worker.py']);
const {default:worker}=await import('../dist/server/index.js');
const arg=process.argv.indexOf('--port'),port=Number(arg>=0?process.argv[arg+1]:process.env.PORT||5173);
http.createServer(async(req,res)=>{
  try{const response=await worker.fetch(new Request(new URL(req.url,'http://localhost'),{method:req.method}),{}, {waitUntil:()=>{}});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}
  catch{res.writeHead(500);res.end()}
}).listen(port,'0.0.0.0');
