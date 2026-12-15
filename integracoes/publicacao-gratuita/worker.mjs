// Worker gratuito: sem banco, sem cron e sem credenciais no navegador.
const ORIGIN='https://rankingdacompra.com.br';
const PROJECT='rankingdacompra';
const UID='dRFqpTrb1TSv8dBTF6hJrAMnXx23';
const EMAIL='conexao_digital@hotmail.com.br';
const API='https://api.github.com/repos/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml';
let keyCache={expires:0,keys:[]};
const decode=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export async function verify(token,fetcher=fetch){
 if(typeof token!=='string'||token.length>12000)throw Error('auth');
 const parts=token.split('.');if(parts.length!==3)throw Error('auth');
 const header=JSON.parse(new TextDecoder().decode(decode(parts[0]))),claims=JSON.parse(new TextDecoder().decode(decode(parts[1])));
 const now=Math.floor(Date.now()/1000);
 if(header.alg!=='RS256'||typeof header.kid!=='string'||header.kid.length>150||claims.aud!==PROJECT||claims.iss!=='https://securetoken.google.com/'+PROJECT||claims.sub!==UID||claims.email!==EMAIL||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now||!Number.isFinite(claims.auth_time)||claims.auth_time>now)throw Error('auth');
 if(keyCache.expires<Date.now()){
  const r=await fetcher('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('auth');const data=await r.json();if(!Array.isArray(data.keys))throw Error('auth');keyCache={keys:data.keys,expires:Date.now()+3600000};
 }
 const jwk=keyCache.keys.find(key=>key.kid===header.kid);if(!jwk)throw Error('auth');
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1])))throw Error('auth');
 return claims.sub;
}
export async function handle(request,env,fetcher=fetch){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'};
 const reply=(status,message)=>new Response(JSON.stringify({message}),{status,headers});
 if(request.headers.get('Origin')!==ORIGIN)return reply(403,'Origem não autorizada.');
 if(new URL(request.url).pathname!=='/publish')return reply(404,'Rota inexistente.');
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return reply(405,'Método não permitido.');
 if(!env.GITHUB_PUBLISH_TOKEN)return reply(503,'Publicação não configurada. Seus vídeos continuam salvos.');
 try{await verify(request.headers.get('Authorization')?.replace(/^Bearer /,''),fetcher);}catch{return reply(401,'Entre novamente no painel para publicar.');}
 const ghHeaders={Authorization:'Bearer '+env.GITHUB_PUBLISH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'RankingDaCompra-publicacao','Content-Type':'application/json'};
 try{
  const recent=await fetcher(API+'/runs?branch=main&event=workflow_dispatch&per_page=1',{headers:ghHeaders,signal:AbortSignal.timeout(10000)});
  if(!recent.ok)return reply(502,'Não foi possível consultar a publicação. Seus vídeos continuam salvos.');
  const last=(await recent.json()).workflow_runs?.[0];
  if(last&&Date.now()-Date.parse(last.created_at)<90000)return reply(429,'Vídeos salvos. Aguarde 90 segundos entre pedidos de publicação.');
  const result=await fetcher(API+'/dispatches',{method:'POST',headers:ghHeaders,body:JSON.stringify({ref:'main',inputs:{preserve_published_prices:true}}),signal:AbortSignal.timeout(15000)});
  if(result.status!==204)return reply(502,'Vídeos salvos, mas não foi possível iniciar a publicação.');
  return reply(202,'Publicação iniciada.');
 }catch{return reply(502,'Vídeos salvos. Não foi possível confirmar o pedido; aguarde antes de tentar novamente.');}
}
export default {fetch(request,env){return handle(request,env);}};
