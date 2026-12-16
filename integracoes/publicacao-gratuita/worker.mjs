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
// Credenciais temporárias de instalação são criadas sob demanda, sem renovação mensal.
const REPOSITORY_ID=1300821562;
const ghHeaders=token=>({Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'RankingDaCompra-publicacao','Content-Type':'application/json'});
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const encode=value=>base64url(new TextEncoder().encode(JSON.stringify(value)));
function der(tag,bytes){
 const length=bytes.length<128?[bytes.length]:bytes.length<256?[129,bytes.length]:[130,bytes.length>>8,bytes.length&255];
 return Uint8Array.from([tag,...length,...bytes]);
}
export async function installationToken(env,fetcher=fetch){
 if(!/^[A-Za-z0-9_]{1,100}$/.test(env.GITHUB_APP_ID||'')||!/^\d{1,20}$/.test(env.GITHUB_APP_INSTALLATION_ID||''))throw Error('app-config');
 const pem=String(env.GITHUB_APP_PRIVATE_KEY||'').trim();
 const match=pem.match(/^-----BEGIN (RSA PRIVATE KEY|PRIVATE KEY)-----\s*([A-Za-z0-9+/=\s]+)\s*-----END \1-----$/);
 if(!match||pem.length>16000)throw Error('app-key');
 let bytes=Uint8Array.from(atob(match[2].replace(/\s/g,'')),c=>c.charCodeAt(0));
 if(match[1]==='RSA PRIVATE KEY')bytes=der(48,[2,1,0,48,13,6,9,42,134,72,134,247,13,1,1,1,5,0,...der(4,bytes)]);
 const key=await crypto.subtle.importKey('pkcs8',bytes,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const now=Math.floor(Date.now()/1000),body=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:env.GITHUB_APP_ID,iat:now-60,exp:now+540});
 const jwt=body+'.'+base64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(body))));
 const response=await fetcher('https://api.github.com/app/installations/'+env.GITHUB_APP_INSTALLATION_ID+'/access_tokens',{method:'POST',headers:ghHeaders(jwt),body:JSON.stringify({repository_ids:[REPOSITORY_ID],permissions:{actions:'write'}}),signal:AbortSignal.timeout(10000)});
 if(response.status!==201)throw Error('app-token');
 const result=await response.json();
 if(typeof result.token!=='string'||!result.token||!Number.isFinite(Date.parse(result.expires_at))||Date.parse(result.expires_at)<=Date.now()+60000)throw Error('app-token');
 return result.token;
}
export async function handle(request,env,fetcher=fetch){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'};
 const reply=(status,message)=>new Response(JSON.stringify({message}),{status,headers});
 if(request.headers.get('Origin')!==ORIGIN)return reply(403,'Origem não autorizada.');
 if(new URL(request.url).pathname!=='/publish')return reply(404,'Rota inexistente.');
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return reply(405,'Método não permitido.');
 const appConfigured=Boolean(env.GITHUB_APP_ID||env.GITHUB_APP_INSTALLATION_ID||env.GITHUB_APP_PRIVATE_KEY);
 if(!appConfigured&&!env.GITHUB_PUBLISH_TOKEN)return reply(503,'Publicação não configurada. Seus vídeos continuam salvos.');
 try{await verify(request.headers.get('Authorization')?.replace(/^Bearer /,''),fetcher);}catch{return reply(401,'Entre novamente no painel para publicar.');}
 try{
  const token=appConfigured?await installationToken(env,fetcher):env.GITHUB_PUBLISH_TOKEN;
  const headersGithub=ghHeaders(token);
  const recent=await fetcher(API+'/runs?branch=main&event=workflow_dispatch&per_page=1',{headers:headersGithub,signal:AbortSignal.timeout(10000)});
  if(!recent.ok)return reply(502,'Não foi possível consultar a publicação. Seus vídeos continuam salvos.');
  const last=(await recent.json()).workflow_runs?.[0];
  if(last&&Date.now()-Date.parse(last.created_at)<90000)return reply(429,'Vídeos salvos. Aguarde 90 segundos entre pedidos de publicação.');
  const result=await fetcher(API+'/dispatches',{method:'POST',headers:headersGithub,body:JSON.stringify({ref:'main',inputs:{preserve_published_prices:true}}),signal:AbortSignal.timeout(15000)});
  if(result.status!==204)return reply(502,'Vídeos salvos, mas não foi possível iniciar a publicação.');
  return reply(202,'Publicação iniciada.');
 }catch{return reply(502,'Vídeos salvos. Não foi possível confirmar o pedido; aguarde antes de tentar novamente.');}
}
export default {fetch(request,env){return handle(request,env);}};
