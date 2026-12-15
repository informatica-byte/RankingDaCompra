import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../video-publish.js',import.meta.url),'utf8');
function fixture({enabled=true,endpoint='https://example.workers.dev/publish',accepted=true,published={video:'new'}}={}){
 const calls=[],status={textContent:''};
 const window={RDCVideoFeedAdmin:{signature:JSON.stringify}};
 const fetch=async(url,options)=>{calls.push({url,options});if(url==='/video-publish-config.json')return Response.json({enabled,endpoint});if(url==='/site-config.json')return Response.json(published);return Response.json({message:'Vídeos salvos. Falha ao publicar.'},{status:accepted?202:502});};
 vm.runInNewContext(source,{window,fetch,URL,AbortSignal,setTimeout:callback=>callback()});
 return {calls,status,run:()=>window.RDCPublishVideos(async()=>'fixture-only',{video:'new'},status)};
}
test('ponte publica somente após autenticação e confirmação do conteúdo público',async()=>{
 const f=fixture();await f.run();assert.match(f.status.textContent,/Publicado!/);assert.equal(f.calls[1].options.headers.Authorization,'Bearer fixture-only');assert.equal(f.calls[1].options.method,'POST');
});
test('ponte mantém mensagem de pendência quando site ainda não atualizou',async()=>{
 const f=fixture({published:{video:'old'}});await f.run();assert.doesNotMatch(f.status.textContent,/Publicado!/);assert.match(f.status.textContent,/Ainda não confirmamos/);
});
test('ponte não anuncia publicação quando despacho falha',async()=>{
 const f=fixture({accepted:false});await assert.rejects(f.run(),/Vídeos salvos/);assert.equal(f.calls.length,2);
});
test('ponte desativada ou endpoint inválido nunca transmite credencial',async()=>{
 for(const options of [{enabled:false},{endpoint:'https://attacker.example/publish'},{endpoint:'https://example.workers.dev/publish?token=x'}]){const f=fixture(options);await assert.rejects(f.run());assert.equal(f.calls.length,1);}
});
