import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../integracoes/publicacao-gratuita/worker.mjs';
const origin='https://rankingdacompra.com.br';
const env={GITHUB_PUBLISH_TOKEN:'fixture-not-a-token'};
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const key={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture'};
async function token(change={}){const now=Math.floor(Date.now()/1000),body=encode({alg:'RS256',kid:'fixture'})+'.'+encode({aud:'rankingdacompra',iss:'https://securetoken.google.com/rankingdacompra',sub:'dRFqpTrb1TSv8dBTF6hJrAMnXx23',email:'conexao_digital@hotmail.com.br',exp:now+600,iat:now-5,auth_time:now-10,...change});return body+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(body))).toString('base64url');}
const request=t=>new Request('https://example.workers.dev/publish',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+t}});
test('publicação nega token ausente, usuário errado e expirado sem chamar GitHub',async()=>{
 const noNetwork=()=>{throw Error('não deveria chamar rede');};
 for(const t of ['',await token({sub:'outro'}),await token({exp:1})])assert.equal((await handle(request(t),env,noNetwork)).status,401);
 assert.equal((await handle(new Request('https://example.workers.dev/publish',{method:'POST'}),env,noNetwork)).status,403);
});
test('publicação autenticada aciona somente workflow fixo na main e preserva preços',async()=>{
 const calls=[];
 const fake=async(url,options)=>{calls.push([url,options]);if(url.includes('googleapis'))return Response.json({keys:[key]});if(url.includes('/runs?'))return Response.json({workflow_runs:[]});return new Response(null,{status:204});};
 const result=await handle(request(await token()),env,fake);assert.equal(result.status,202);
 const dispatch=calls.find(([url])=>url.endsWith('/dispatches'));
 assert.equal(dispatch[0],'https://api.github.com/repos/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml/dispatches');
 assert.deepEqual(JSON.parse(dispatch[1].body),{ref:'main',inputs:{preserve_published_prices:true}});
 assert.ok(!(await result.text()).includes(env.GITHUB_PUBLISH_TOKEN));
});
test('repetição recente é bloqueada sem disparar outro workflow',async()=>{
 const fake=async url=>{assert.ok(url.includes('/runs?'));return Response.json({workflow_runs:[{created_at:new Date().toISOString()}]});};
 assert.equal((await handle(request(await token()),env,fake)).status,429);
});
import {installationToken} from '../integracoes/publicacao-gratuita/worker.mjs';
import {createPrivateKey} from 'node:crypto';
const pkcs8=Buffer.from(await crypto.subtle.exportKey('pkcs8',pair.privateKey));
const fixtureKey=createPrivateKey({key:pkcs8,type:'pkcs8',format:'der'});
const appEnv={GITHUB_APP_ID:'Iv1_fixture',GITHUB_APP_INSTALLATION_ID:'12345',GITHUB_APP_PRIVATE_KEY:fixtureKey.export({type:'pkcs1',format:'pem'})};
test('App assina JWT válido e limita token a Actions e ao único repositório',async()=>{
 for(const type of ['pkcs1','pkcs8']){
  let calls=0;
  const fake=async(url,options)=>{
   calls++;assert.equal(url,'https://api.github.com/app/installations/12345/access_tokens');
   assert.equal(options.method,'POST');assert.deepEqual(JSON.parse(options.body),{repository_ids:[1300821562],permissions:{actions:'write'}});
   const jwt=options.headers.Authorization.slice(7),[header,body,signature]=jwt.split('.');
   assert.equal(JSON.parse(Buffer.from(header,'base64url')).alg,'RS256');
   const claims=JSON.parse(Buffer.from(body,'base64url')),now=Date.now()/1000;
   assert.equal(claims.iss,'Iv1_fixture');assert.ok(claims.iat<=now-59);assert.ok(claims.exp>now&&claims.exp<=now+540);
   assert.equal(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pair.publicKey,Buffer.from(signature,'base64url'),new TextEncoder().encode(header+'.'+body)),true);
   return Response.json({token:'fixture-installation',expires_at:new Date(Date.now()+3600000).toISOString()},{status:201});
  };
  assert.equal(await installationToken({...appEnv,GITHUB_APP_PRIVATE_KEY:fixtureKey.export({type,format:'pem'})},fake),'fixture-installation');
  assert.equal(calls,1);
 }
});
test('App cria nova credencial sob demanda e não depende de token pessoal',async()=>{
 let generations=0;const calls=[];
 const fake=async(url,options)=>{
  calls.push(url);
  if(url.endsWith('/access_tokens'))return Response.json({token:'fixture-app-'+(++generations),expires_at:new Date(Date.now()+3600000).toISOString()},{status:201});
  assert.equal(options.headers.Authorization,'Bearer fixture-app-'+generations);
  if(url.includes('/runs?'))return Response.json({workflow_runs:[]});
  assert.ok(url.endsWith('/dispatches'));return new Response(null,{status:204});
 };
 for(let i=0;i<2;i++)assert.equal((await handle(request(await token()),appEnv,fake)).status,202);
 assert.equal(generations,2);assert.equal(calls.filter(x=>x.endsWith('/dispatches')).length,2);
});
test('App incompleto, chave inválida e erro GitHub falham sem recorrer ao token antigo',async()=>{
 let calls=0;const noNetwork=()=>{calls++;throw Error('não deveria chamar rede');};
 for(const config of [{GITHUB_APP_ID:'123'},{...appEnv,GITHUB_APP_PRIVATE_KEY:'invalid'},{...appEnv,GITHUB_APP_INSTALLATION_ID:'../outro'}])assert.equal((await handle(request(await token()),{...env,...config},noNetwork)).status,502);
 assert.equal(calls,0);
 for(const response of [Response.json({}, {status:403}),Response.json({token:'fixture',expires_at:'invalid'},{status:201}),Response.json({token:'fixture',expires_at:new Date(0).toISOString()},{status:201})]){
  const r=await handle(request(await token()),{...env,...appEnv},async url=>{assert.ok(url.endsWith('/access_tokens'));return response;});
  assert.equal(r.status,502);assert.ok(!(await r.text()).includes('fixture'));
 }
});
test('App não cria credenciais antes de validar login e origem',async()=>{
 const noNetwork=()=>{throw Error('rede indevida');};
 assert.equal((await handle(request(''),appEnv,noNetwork)).status,401);
 assert.equal((await handle(new Request('https://example.workers.dev/publish',{method:'POST'}),appEnv,noNetwork)).status,403);
});
