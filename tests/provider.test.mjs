import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import worker from '../worker/index.js';

test('orçamento usa fotos e estilo realista sem enviar geração paga',async()=>{
 const sql=await readFile(new URL('../drizzle/0000_studio.sql',import.meta.url),'utf8'),db=new DatabaseSync(':memory:');db.exec(sql);
 const DB={prepare(sql){return {bind(...a){return {async first(){return db.prepare(sql).get(...a)||null},async all(){return {results:db.prepare(sql).all(...a)}},async run(){return {meta:{changes:Number(db.prepare(sql).run(...a).changes)}}}}}}}};
 const blobs=new Map(),BUCKET={async put(k,v,opt){blobs.set(k,{v:Buffer.from(v),httpMetadata:opt.httpMetadata})},async get(k){let x=blobs.get(k);return x?{size:x.v.length,httpMetadata:x.httpMetadata,arrayBuffer:async()=>x.v}:null}};
 const env={DB,BUCKET,STUDIO_VAULT_KEY:'ab'.repeat(32)};let routes=[];const original=globalThis.fetch;globalThis.fetch=async url=>{routes.push(String(url));assert.match(String(url),/\/chat\/credit$/);return Response.json({code:200,data:400})};
 const request=(url,method='GET',data,csrf)=>worker.fetch(new Request('http://test'+url,{method,headers:{'oai-authenticated-user-id':'admin',...(csrf?{'x-studio-csrf':csrf}:{}),...(data instanceof FormData?{}:data?{'content-type':'application/json'}:{})},...(data?{body:data instanceof FormData?data:JSON.stringify(data)}:{})}),env);
 try{
  let boot=await(await request('/api/bootstrap')).json(),csrf=boot.csrf;
  let p={id:'p1',title:'Filme',characters:[{id:'jon',name:'Jon',description:'Homem de barba'}],scenarios:[],scenes:[{id:'c1',title:'Cena',description:'Passeia',duration:10,dialogue:''}],style:6,ratio:'16:9'};
  assert.equal((await request('/api/state','POST',{projects:[p],version:0},csrf)).status,200);
  let cfg=await request('/api/setup','POST',{key:'fake-test-key',password:'senha-de-teste-segura',limit:500},csrf);assert.equal(cfg.status,200,await cfg.text());
  let image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  for(let i=0;i<3;i++){let form=new FormData();form.set('project','p1');form.set('target','jon');form.set('kind','character');form.set('file',new Blob([image],{type:'image/png'}),'face.png');assert.equal((await request('/api/import','POST',form,csrf)).status,200)}
  let r=await request('/api/quote','POST',{project:'p1',target:'c1',target_kind:'scene',model:'muse'},csrf),quote=await r.json();assert.equal(r.status,200,JSON.stringify(quote));assert.equal(quote.credits_estimated,60);assert.equal(quote.usd_estimated,0.3);assert.equal(quote.charged,false);let job=JSON.parse(db.prepare('SELECT body FROM studio_jobs WHERE id=?').get(quote.id).body);assert.equal(job.model,'muse/video-2-0');assert.equal(job.input.reference_images.length,3);assert.match(job.input.prompt,/live action realista/i);assert.match(job.input.prompt,/@Image1/);assert.ok(job.input.reference_images.every(x=>x.startsWith('studio:')));assert.ok(routes.every(x=>x.endsWith('/chat/credit')));
 }finally{globalThis.fetch=original;db.close()}
});
