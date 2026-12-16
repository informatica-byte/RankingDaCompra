import test from 'node:test';
import assert from 'node:assert/strict';
import seo from '../video-seo.js';
import admin from '../video-feed-admin.js';
import {publicSiteConfig} from './public-site-config.mjs';
import {parseYoutubeMetadata} from './video-metadata.mjs';

test('datas vêm de metadados reais e títulos vazios ou de calendário não viram nome de produto',()=>{
 const data=parseYoutubeMetadata('<meta content="2026-12-15T10:04:43-08:00" itemprop="datePublished"><meta name="title" content="15 de dezembro de 2026">','5gamd_LEnsk');
 assert.equal(data.uploadDate,'2026-12-15T10:04:43-08:00');assert.equal(data.title,undefined);
 assert.equal(parseYoutubeMetadata('<meta itemprop="datePublished" content="2099-01-01T00:00:00Z">','5gamd_LEnsk').uploadDate,undefined);
 assert.equal(parseYoutubeMetadata('<meta name="title" content="Sem título">','5gamd_LEnsk').title,undefined);
 assert.equal(parseYoutubeMetadata('<meta property="og:title" content="Porta-papel &amp; prateleira">','5gamd_LEnsk').title,'Porta-papel & prateleira');
 assert.throws(()=>parseYoutubeMetadata('', '../private'));
});
test('preenchimento solicita análise do vídeo, não altera links nem inventa data',async()=>{
 const input={youtubeUrl:'https://www.youtube.com/watch?v=5gamd_LEnsk',affiliateUrls:['https://s.shopee.com.br/exato?a=1']},before=JSON.stringify(input);let calls=0;
 const result=await seo.suggest(async request=>{calls++;assert.equal(request.contents[0].parts[1].fileData.fileUri,input.youtubeUrl);assert.match(request.contents[0].parts[0].text,/Não invente/);assert.match(request.contents[0].parts[0].text,/Não crie data/);return {response:{text:()=>JSON.stringify({videoTitle:'Porta-papel de parede',videoDescription:'O vídeo mostra um suporte de parede com prateleira.',affiliateUrl:'https://evil.test',uploadDate:'inventada'})}};},input);
 assert.equal(calls,1);assert.equal(JSON.stringify(input),before);assert.deepEqual(Object.keys(result),['videoTitle','videoDescription']);
});
test('IA sem identificação ou indisponível não gera conteúdo substituto falso',async()=>{
 for(const text of ['{}','[]','{"videoTitle":"","videoDescription":""}','texto solto'])assert.throws(()=>seo.parse(text));
 await assert.rejects(seo.suggest(async()=>{throw Error('quota');},{youtubeUrl:'https://www.youtube.com/watch?v=5gamd_LEnsk'}),/quota/);
 let calls=0;await assert.rejects(seo.suggest(()=>{calls++;},{youtubeUrl:'https://evil.test/watch?v=5gamd_LEnsk'}));assert.equal(calls,0);
});
test('metadados editáveis passam pelo salvamento e publicação sem trocar afiliados ou expor campos internos',()=>{
 const row={youtubeUrl:'https://youtu.be/5gamd_LEnsk',productUrl:'',shopeeAffiliateUrl:'https://s.shopee.com.br/exato?x=1&y=2',mercadoLivreAffiliateUrl:'https://meli.la/exato',videoTitle:'Porta-papel de parede',videoDescription:'Vídeo do suporte com prateleira.',private:'não publicar'};
 const settings=admin.settings([row],true,'Seleção',[],{}),publicValue=publicSiteConfig({},settings).youtubeShowcaseItems[0];
 for(const key of ['youtubeUrl','shopeeAffiliateUrl','mercadoLivreAffiliateUrl','videoTitle','videoDescription'])assert.equal(publicValue[key],row[key]);
 assert.equal(publicValue.private,undefined);
 assert.equal(seo.fields({videoTitle:'a'.repeat(200),videoDescription:'b'.repeat(600)}).videoTitle.length,140);
 assert.equal(seo.fields({videoTitle:'a'.repeat(200),videoDescription:'b'.repeat(600)}).videoDescription.length,500);
});
