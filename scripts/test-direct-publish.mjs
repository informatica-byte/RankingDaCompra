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
