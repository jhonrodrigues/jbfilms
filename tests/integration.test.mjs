import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('fluxo privado, fotos, importação de clipes e montagem MP4 sem chamadas pagas',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'cinema-test-')),port=35500+Math.floor(Math.random()*10000),base=`http://127.0.0.1:${port}`;
 const proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,PORT:String(port),DATA_DIR:dir,COOKIE_SECURE:'false',STUDIO_ADMIN_PASSWORD:'senha-teste-segura-123',STUDIO_VAULT_KEY:'ab'.repeat(32),STUDIO_ACTIONS_TOKEN:'x'.repeat(40),PUBLIC_URL:'https://example.test'},stdio:['ignore','pipe','pipe']});let log='';proc.stderr.on('data',b=>log+=b);proc.stdout.on('data',b=>log+=b);
 try{
  let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(base+'/health')).ok;if(ready)break}catch{}await delay(50)}assert.ok(ready,log);
  assert.equal((await fetch(base+'/api/bootstrap')).status,401);
  let login=await fetch(base+'/login',{method:'POST',body:new URLSearchParams({password:'senha-teste-segura-123'}),redirect:'manual'});assert.equal(login.status,303);const cookie=login.headers.get('set-cookie').split(';')[0];
  const call=(url,opts={})=>fetch(base+url,{...opts,headers:{cookie,...opts.headers}});
  assert.equal((await fetch(base+'/actions/listar_projetos',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);let actionSchema=await(await fetch(base+'/actions/openapi.json')).json();assert.equal(actionSchema.servers[0].url,'https://example.test');const boot=await (await call('/api/bootstrap')).json();assert.equal(boot.connected,false);let csrf=boot.csrf;
  let denied=await call('/api/state',{method:'POST',headers:{'content-type':'application/json','origin':'https://evil.example','x-studio-csrf':csrf},body:'{}'});assert.equal(denied.status,403);
  const project={id:'test-project',title:'Curta',type:'Filme com atores',style:6,step:0,ratio:'16:9',audience:'Geral',idea:'teste',characters:[{id:'person-a',name:'Pessoa',description:'Pessoa real com autorização'}],scenarios:[],script:'',scenes:[{id:'scene-a',title:'Cena 1',description:'Cena',duration:4,dialogue:'',art:0},{id:'scene-b',title:'Cena 2',description:'Cena',duration:4,dialogue:'',art:0}]};
  let saved=await call('/api/state',{method:'POST',headers:{'content-type':'application/json','x-studio-csrf':csrf},body:JSON.stringify({projects:[project],version:0})});assert.equal(saved.status,200,await saved.text());let action=await fetch(base+'/actions/listar_projetos',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+'x'.repeat(40)},body:'{}'});assert.equal(action.status,200);assert.equal((await action.json())[0].id,'test-project');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  async function upload(kind,target,file,mime){let f=new FormData();f.set('project',project.id);f.set('target',target);f.set('kind',kind);f.set('file',new Blob([file],{type:mime}),kind==='video'?'clip.mp4':'foto.png');let r=await call('/api/import',{method:'POST',headers:{'x-studio-csrf':csrf},body:f});let j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j}
  await upload('character','person-a',png,'image/png');await upload('character','person-a',png,'image/png');
  const source=path.join(dir,'one.mp4'),source2=path.join(dir,'two.mp4');
  for(const [dest,color] of [[source,'red'],[source2,'blue']]){let run=spawnSync('ffmpeg',['-loglevel','error','-y','-f','lavfi','-i',`color=${color}:size=320x240:rate=12:duration=0.5`,'-c:v','libx264','-pix_fmt','yuv420p',dest]);assert.equal(run.status,0,run.stderr?.toString())}
  await upload('video','scene-a',await readFile(source),'video/mp4');await upload('video','scene-b',await readFile(source2),'video/mp4');
  const audioId='a'.repeat(48),audioFile=path.join(dir,'media',audioId);let audioRun=spawnSync('ffmpeg',['-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:duration=0.2','-f','mp3',audioFile]);assert.equal(audioRun.status,0,audioRun.stderr?.toString());await writeFile(audioFile+'.meta',JSON.stringify({contentType:'audio/mpeg'}));let db=new DatabaseSync(path.join(dir,'studio.sqlite'));db.prepare("INSERT INTO studio_jobs(id,owner,project,target,kind,label,body,credits,revision,created,state,result,actual,archived) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(audioId,'admin',project.id,'scene-a','audio','Voz','{}',0,'imported',Date.now(),'success','[]',0,1);db.close();
  let start=await call('/api/render',{method:'POST',headers:{'x-studio-csrf':csrf,'content-type':'application/json'},body:JSON.stringify({project:project.id,useVoice:true})});let obj=await start.json();assert.equal(start.status,202,JSON.stringify(obj));
  let status;for(let i=0;i<200;i++){status=await (await call('/api/render/'+obj.id)).json();if(['completed','failed'].includes(status.status))break;await delay(100)}assert.equal(status.status,'completed',JSON.stringify(status));let movie=await call(status.url);assert.equal(movie.status,200);let bytes=Buffer.from(await movie.arrayBuffer());assert.ok(bytes.length>2000);let output=path.join(dir,'final.mp4');await writeFile(output,bytes);let info=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',output],{encoding:'utf8'});assert.equal(info.status,0,info.stderr);assert.ok(Number(info.stdout)>0.8,info.stdout);let volume=spawnSync('ffmpeg',['-i',output,'-af','volumedetect','-f','null','-'],{encoding:'utf8'});let peak=volume.stderr.match(/max_volume: ([\-0-9.]+) dB/);assert.ok(peak&&Number(peak[1])>-60,'Voz separada não foi incorporada: '+volume.stderr.slice(-600));
  let finished=await (await call('/api/exports')).json();assert.equal(finished.length,1);assert.equal(finished[0].project,project.id);let jobs=await (await call('/api/jobs')).json();assert.equal(jobs.filter(j=>j.kind==='image').length,2);assert.equal(jobs.filter(j=>j.kind==='video').length,2);assert.ok(jobs.every(j=>j.credits_estimated===0));
 }finally{proc.kill('SIGTERM');await new Promise(r=>proc.once('exit',r));await rm(dir,{recursive:true,force:true})}
});
