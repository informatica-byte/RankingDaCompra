import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import admin from '../video-feed-admin.js';
import analytics from '../videos/analytics.js';

const catalogue=[{id:'produto1',url:'https://rankingdacompra.com.br/produto/produto1.html'}];
const current={youtubeShowcaseEnabled:true,youtubeShowcaseTitle:'Seleção',youtubeShowcaseItems:[{youtubeUrl:'https://youtu.be/nzOv8It_lLE',productUrl:'https://rankingdacompra.com.br/produto/produto1.html'},{youtubeUrl:'https://youtu.be/QXMnKMMT-jo',productUrl:'https://rankingdacompra.com.br/produto/antigo.html'}],unrelated:'preservar'};

test('salvar seleção preserva vínculos antigos, ordem e fonte sem tocar produtos ou afiliados',()=>{
  const before=JSON.stringify(current);
  const result=admin.settings(current.youtubeShowcaseItems,true,'Nova seleção',catalogue,current);
  assert.deepEqual(result.youtubeShowcaseItems,current.youtubeShowcaseItems);
  assert.equal(JSON.stringify(current),before);
  assert.deepEqual(Object.keys(result).sort(),['youtubeShowcaseEnabled','youtubeShowcaseItems','youtubeShowcaseLinks','youtubeShowcaseTitle']);
});
test('novo vínculo exige página exata publicada; não aceita domínio enganoso, credenciais ou vídeo repetido',()=>{
  const good=current.youtubeShowcaseItems[0];
  for(const url of ['https://rankingdacompra.com.br.evil.test/produto/produto1.html','https://user:secret@rankingdacompra.com.br/produto/produto1.html','/produto/inexistente.html'])assert.throws(()=>admin.settings([{...good,productUrl:url}],true,'',catalogue,{}));
  assert.throws(()=>admin.settings([good,good],true,'',catalogue,current),/duas vezes/);
  assert.throws(()=>admin.settings([{...good,youtubeUrl:'javascript:alert(1)'}],true,'',catalogue,current));
  assert.equal(admin.settings([good],true,'',catalogue,{}).youtubeShowcaseItems.length,1);
});
test('configuração concorrente impede sobrescrita, mas alterações de outras áreas são preserváveis',()=>{
  assert.doesNotThrow(()=>admin.assertUnchanged({...current,unrelated:'outro valor'},current));
  assert.throws(()=>admin.assertUnchanged({...current,youtubeShowcaseItems:[]},current),/outra sessão/);
});
test('métrica do feed não envia URL de afiliado e não é chamada sem consentimento',()=>{
  const item={id:'produto1',title:'Produto',category:'Casa',affiliate:'https://meli.la/TokenExato?segredo=valor'};
  let calls=[];const host={RDCPrivacy:{analyticsAllowed:()=>false},RankingProductMetrics:{recordOffer:data=>calls.push(data)}};
  assert.equal(analytics.record(item,host),false);assert.equal(calls.length,0);
  host.RDCPrivacy.analyticsAllowed=()=>true;assert.equal(analytics.record(item,host),true);
  assert.equal(calls.length,1);assert.deepEqual(Object.keys(calls[0]).sort(),['category','id','marketplace','title']);
  assert.equal(JSON.stringify(calls).includes('TokenExato'),false);
  assert.equal(analytics.record({...item,affiliate:'https://meli.la.evil.test/x'},host),false);
});
test('ponte usa uma única vez os eventos existentes e preserva gate de consentimento',async()=>{
  const source=readFileSync('growth-tools.js','utf8'),start=source.indexOf('  function setupFunnelTracking()'),end=source.indexOf('\n  function ',start+12);
  const writes=[],ga=[],context={window:{RDCPrivacy:{analyticsAllowed:()=>false}},document:{documentElement:{dataset:{}},addEventListener(){},getElementById(){return null;}},recordFunnelMetric:(...args)=>{writes.push(args);return Promise.resolve(true);},recordAffiliateAnalytics:offer=>ga.push(offer)};
  vm.runInNewContext(source.slice(start,end)+'\nsetupFunnelTracking();setupFunnelTracking();',context);
  const item={id:'produto1',title:'Produto',category:'Casa',marketplace:'mercado_livre'};
  assert.equal(await context.window.RankingProductMetrics.recordOffer(item),false);assert.equal(writes.length,0);assert.equal(ga.length,0);
  context.window.RDCPrivacy.analyticsAllowed=()=>true;
  assert.equal(await context.window.RankingProductMetrics.recordOffer(item),true);
  assert.equal(writes.length,1);assert.equal(writes[0][0],'clique_oferta');assert.equal(writes[0][2],'video_feed');assert.equal(ga.length,1);
});
test('ambos os painéis usam transação, mesmo editor e nenhuma ativação automática de publicação',()=>{
  for(const file of ['dashboard.html','painel-celular.html']){
    const html=readFileSync(file,'utf8');assert.match(html,/id="video-feed-(?:dashboard|mobile)"/);assert.match(html,/video-feed-admin\.js/);assert.match(html,/RDCVideoFeedAdmin\.mount/);assert.match(html,/RDCVideoFeedAdmin\.assertUnchanged/);assert.match(html,/transaction\.set\(ref,settings,\{merge:true\}\)/);
  }
  const source=readFileSync('video-feed-admin.js','utf8');assert.doesNotMatch(source,/\/dispatches|firebasejs|addDoc\(|produtos.*\.set/);
  const workflow=readFileSync('.github/workflows/sync-mercadolivre.yml','utf8');
  assert.ok(workflow.indexOf('node scripts/informational-site.mjs')<workflow.indexOf('node scripts/build-informational-home.mjs'));
  assert.match(workflow,/git add -A[^\n]+videos\/dados\.json/);
});

test('afiliado por vídeo aceita Shopee e Mercado Livre sem alterar vínculo ou cadastro',()=>{
  for(const affiliateUrl of ['https://shope.ee/exato?x=1','https://s.shopee.com.br/exato','https://meli.la/exato']){
    const row={...current.youtubeShowcaseItems[0],affiliateUrl};
    assert.deepEqual(admin.settings([row],true,'',catalogue,current).youtubeShowcaseItems,[row]);
    assert.equal(analytics.offerData({id:'produto1',affiliate:affiliateUrl}).marketplace,affiliateUrl.includes('meli.la')?'mercado_livre':'shopee');
  }
  for(const affiliateUrl of ['https://shopee.com.br.evil.test/a','https://user@meli.la/a','http://meli.la/a','javascript:alert(1)'])
    assert.throws(()=>admin.settings([{...current.youtubeShowcaseItems[0],affiliateUrl}],true,'',catalogue,current),/HTTPS/);
});

test('vídeo direto aceita só YouTube e afiliado, sem catálogo nem produto',()=>{
  const row={youtubeUrl:'https://youtu.be/nzOv8It_lLE',affiliateUrl:'https://s.shopee.com.br/exato?x=1&y=2'};
  assert.deepEqual(admin.settings([row],true,'',[],{}).youtubeShowcaseItems,[{...row,productUrl:''}]);
  assert.throws(()=>admin.settings([{youtubeUrl:row.youtubeUrl}],true,'',[],{}),/afiliado/);
  assert.throws(()=>admin.settings([{...row,affiliateUrl:'https://evil.test/a'}],true,'',[],{}),/HTTPS/);
});

test('duas lojas no mesmo vídeo preservam URLs e rejeitam campo de loja trocado',()=>{
 const row={youtubeUrl:'https://youtu.be/nzOv8It_lLE',shopeeAffiliateUrl:'https://s.shopee.com.br/exato?a=1&b=2',mercadoLivreAffiliateUrl:'https://meli.la/outro'};
 const saved=admin.settings([row],true,'',[],{}).youtubeShowcaseItems[0];
 assert.deepEqual(admin.affiliateLinks(saved),[{store:'Shopee',url:row.shopeeAffiliateUrl},{store:'Mercado Livre',url:row.mercadoLivreAffiliateUrl}]);
 assert.throws(()=>admin.settings([{...row,shopeeAffiliateUrl:row.mercadoLivreAffiliateUrl}],true,'',[],{}),/loja/);
 assert.equal(admin.affiliateLinks({...row,affiliateUrl:row.shopeeAffiliateUrl}).length,2);
 for(const affiliate of [row.shopeeAffiliateUrl,row.mercadoLivreAffiliateUrl])assert.ok(analytics.offerData({id:'video_nzOv8It_lLE',affiliate}));
});

test('comparação transacional ignora ordem das chaves retornadas pelo Firestore, mas mantém ordem dos vídeos',()=>{
 const a={youtubeShowcaseItems:[{youtubeUrl:'a',productUrl:'b',shopeeAffiliateUrl:'c'}]};
 const b={youtubeShowcaseItems:[{shopeeAffiliateUrl:'c',productUrl:'b',youtubeUrl:'a'}]};
 assert.doesNotThrow(()=>admin.assertUnchanged(a,b));
 assert.throws(()=>admin.assertUnchanged(a,{youtubeShowcaseItems:[{...b.youtubeShowcaseItems[0],shopeeAffiliateUrl:'outro'}]}));
});

test('seleção aceita mais de vinte vídeos sem truncar e mantém proteção de tamanho',()=>{
 const rows=Array.from({length:35},(_,i)=>({youtubeUrl:'https://youtu.be/'+String(i).padStart(11,'a'),shopeeAffiliateUrl:'https://s.shopee.com.br/exato'+i}));
 const saved=admin.settings(rows,true,'',[],{});assert.equal(saved.youtubeShowcaseItems.length,35);
 assert.throws(()=>admin.settings([{...rows[0],shopeeAffiliateUrl:'https://s.shopee.com.br/'+ 'a'.repeat(800001)}],true,'',[],{}),/armazenamento/);
});
