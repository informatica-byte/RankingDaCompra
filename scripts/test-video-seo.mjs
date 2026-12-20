import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildVideoPages} from './build-video-pages.mjs';
test('página de vídeo tem schema factual, sitemap idempotente e dois afiliados exatos',async()=>{
 const root=await mkdtemp(join(tmpdir(),'rdc-video-seo-'));
 try{
  await mkdir(join(root,'videos'));
  const item={videoId:'nzOv8It_lLE',title:'Vídeo <exemplo>',affiliate:'https://meli.la/exato?a=1&b=2',offers:[{url:'https://meli.la/exato?a=1&b=2'},{url:'https://s.shopee.com.br/exato'}]};
  await writeFile(join(root,'videos/dados.json'),JSON.stringify([item]));
  await writeFile(join(root,'videos/metadata.json'),JSON.stringify({[item.videoId]:{uploadDate:'2026-09-19T07:02:39-07:00'}}));
  await writeFile(join(root,'sitemap.xml'),'<urlset><url><loc>https://rankingdacompra.com.br/</loc></url></urlset>');
  assert.deepEqual(await buildVideoPages(root),{pages:1,dated:1});
  const html=await readFile(join(root,'videos/assistir/'+item.videoId+'.html'),'utf8');
  assert.match(html,/<h1>Vídeo &lt;exemplo&gt; — vídeo<\/h1>/);assert.match(html,/index,follow/);assert.match(html,/rel="canonical"/);
  const schema=JSON.parse(html.match(/application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(schema['@graph'][1].uploadDate,'2026-09-19T07:02:39-07:00');
  assert.match(html,/https:\/\/meli.la\/exato\?a=1&amp;b=2/);assert.ok(html.includes(item.offers[1].url));assert.doesNotMatch(html,/Consultar informações do produto/);
  assert.match(html,/data-share-video/);
  const first=await readFile(join(root,'sitemap.xml'),'utf8');await buildVideoPages(root);assert.equal(await readFile(join(root,'sitemap.xml'),'utf8'),first);
  assert.match(first,/xmlns:video="http:\/\/www.google.com\/schemas\/sitemap-video\/1.1"/);
  assert.match(first,/<video:title>Vídeo &lt;exemplo&gt; — vídeo<\/video:title>/);
  assert.match(first,/<video:player_loc>https:\/\/www.youtube-nocookie.com\/embed\/nzOv8It_lLE<\/video:player_loc>/);
  assert.match(first,/<video:publication_date>2026-09-19T07:02:39-07:00<\/video:publication_date>/);
  await writeFile(join(root,'videos/metadata.json'),'{}');await buildVideoPages(root);const noDate=await readFile(join(root,'videos/assistir/'+item.videoId+'.html'),'utf8');assert.doesNotMatch(noDate,/uploadDate/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('todos os vídeos publicados têm página indexável e campos essenciais do VideoObject',async()=>{
 const items=JSON.parse(await readFile('videos/dados.json','utf8'));
 const sitemap=await readFile('sitemap.xml','utf8');
 const metadata=JSON.parse(await readFile('videos/metadata.json','utf8'));
 for(const item of items){
  const path='/videos/assistir/'+item.videoId+'.html',html=await readFile('.'+path,'utf8');
  const graph=JSON.parse(html.match(/application\/ld\+json">([^]*?)<\/script>/)[1]);
  const video=graph['@graph'].find(node=>node['@type']==='VideoObject');
  for(const field of ['name','description','thumbnailUrl','embedUrl'])assert.ok(video[field],item.videoId+': '+field);
  if(metadata[item.videoId]?.uploadDate){
  assert.ok(Number.isFinite(Date.parse(video.uploadDate)));
  assert.equal(video.uploadDate,metadata[item.videoId].uploadDate);
  assert.equal(metadata[item.videoId].source,'https://www.youtube.com/watch?v='+item.videoId);
  }else assert.equal(video.uploadDate,undefined);
  assert.ok(sitemap.includes('https://rankingdacompra.com.br'+path));
  assert.ok(sitemap.includes('<video:player_loc>https://www.youtube-nocookie.com/embed/'+item.videoId+'</video:player_loc>'));
  assert.match(html,/name="robots" content="index,follow/);
  for(const offer of item.offers?.length?item.offers:[{url:item.affiliate}])assert.ok(html.includes(offer.url.replaceAll('&','&amp;')));
 }
});
