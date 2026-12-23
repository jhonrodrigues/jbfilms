import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
test('interface apresenta personagens reais e montagem em MP4',async()=>{
 const project={id:'p1',title:'Filme',type:'Filme com atores',style:6,step:1,ratio:'16:9',audience:'Geral',idea:'Ideia',characters:[{id:'a1',name:'Pessoa',description:'Pessoa real',voice:'Adulto calmo',art:6}],scenarios:[],script:'',scenes:[{id:'s1',title:'Cena',description:'Cena',duration:10,dialogue:'',art:0}],model:'Muse Video 2.0',mode:'Equilibrado'};
 let events={},root={innerHTML:''},modal={innerHTML:'',showModal(){},close(){}},toast={className:'',textContent:''};
 let nodes={'#app':root,'#modal':modal,'#toast':toast};let document={querySelector:q=>nodes[q],querySelectorAll:()=>[],addEventListener:(event,fn)=>events[event]=fn};
 let storage={getItem:()=>JSON.stringify({projects:[project],active:'p1',view:'work',selectedScene:0}),setItem:()=>{}};
 let fetch=async url=>({ok:true,json:async()=>url.endsWith('bootstrap')?{projects:[structuredClone(project)],version:1,connected:false,limit:180,csrf:'token'}:[]});
 const context={document,localStorage:storage,fetch,structuredClone,window:{},setTimeout,clearTimeout,setInterval,clearInterval,console,Date,Math,Number,String,JSON,URL,Blob,FormData};
 vm.runInNewContext(await readFile(new URL('../web/app.js',import.meta.url),'utf8'),context);await new Promise(r=>setTimeout(r,5));assert.match(root.innerHTML,/Fotos de referência/);assert.match(root.innerHTML,/Usar de outro projeto/);assert.match(root.innerHTML,/Estúdio visual/);
 function click(action,extra={}){events.click({target:{closest:()=>({dataset:{action,...extra}})}})}
 click('character-studio',{i:'0'});assert.match(modal.innerHTML,/Gerar 3 opções/);assert.match(modal.innerHTML,/Atualizar versões/);click('step',{step:'0'});assert.match(root.innerHTML,/Filme realista/);
 click('step',{step:'5'});assert.match(root.innerHTML,/Importar MP4/);
 click('step',{step:'6'});assert.match(root.innerHTML,/Montar filme MP4/);
});
