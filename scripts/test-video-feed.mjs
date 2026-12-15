import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildVideoFeed,withVideoHome,safeOffer} from './build-video-feed.mjs';

test('feed conserva os vínculos exatos de vídeo, produto e afiliado publicados', async () => {
  const items = JSON.parse(await readFile('videos/dados.json','utf8'));
  const data = JSON.parse(await readFile('informational-catalogue.json','utf8'));
  const config = JSON.parse(await readFile('site-config.json','utf8'));
  assert.ok(items.length);
  for (const item of items) {
    if(!item.productPath){
      assert.ok(item.id.startsWith('video_'));assert.ok(safeOffer(item.affiliate));
      assert.ok(config.youtubeShowcaseItems.some(v=>v.youtubeUrl.includes(item.videoId)&&[v.affiliateUrl,v.shopeeAffiliateUrl,v.mercadoLivreAffiliateUrl].includes(item.affiliate)));
      continue;
    }
    const product = data.products.find(p => p.id === item.id);
    assert.equal(new URL(product.url).pathname,item.productPath);
    assert.equal(item.title,product.title);
    assert.ok(config.youtubeShowcaseItems.some(v => v.youtubeUrl.includes(item.videoId) && new URL(v.productUrl,'https://rankingdacompra.com.br').pathname === item.productPath));
    const html = await readFile('.' + item.productPath,'utf8');
    const selected=config.youtubeShowcaseItems.find(v=>v.youtubeUrl.includes(item.videoId));
    assert.ok(selected.affiliateUrl===item.affiliate || html.includes(item.affiliate) || html.includes(item.affiliate.replaceAll('&','&amp;')));
    assert.ok(safeOffer(item.affiliate));
    await readFile('.' + item.image.split('?')[0]);
  }
});
test('regeneração mantém uma única entrada de feed e não remove o catálogo', () => {
  const html = '<html><head></head><body>Top 6 e comparativos</body></html>';
  const updated = withVideoHome(html);
  assert.equal(withVideoHome(updated),updated);
  assert.ok(updated.includes('Top 6 e comparativos'));
});
test('ofertas rejeitam esquemas executáveis, credenciais e domínios estranhos', () => {
  for (const value of ['javascript:alert(1)','https://meli.la.evil.test/a','https://me:secret@meli.la/a','http://meli.la/a']) assert.equal(safeOffer(value),false);
  assert.equal(safeOffer('https://meli.la/TokenExato'),true);
});
test('geração exclui vídeo órfão e mantém catálogo sem vídeos como estado vazio', async () => {
  const root = await mkdtemp(join(tmpdir(),'rdc-video-feed-'));
  try {
    await writeFile(join(root,'informational-catalogue.json'),JSON.stringify({products:[]}));
    await writeFile(join(root,'site-config.json'),JSON.stringify({youtubeShowcaseEnabled:true,youtubeShowcaseItems:[{youtubeUrl:'https://youtu.be/nzOv8It_lLE',productUrl:'/produto/inexistente.html'}]}));
    assert.deepEqual(await buildVideoFeed(root),{videos:0});
    assert.deepEqual(JSON.parse(await readFile(join(root,'videos/dados.json'),'utf8')),[]);
  } finally {await rm(root,{recursive:true,force:true});}
});

test('publicação conserva afiliado específico do vídeo e fallback sem modificar produto',async()=>{
  const {publicSiteConfig}=await import('./public-site-config.mjs');
  const root=await mkdtemp(join(tmpdir(),'rdc-affiliate-'));
  try{
    await mkdir(join(root,'produto'));
    const product={id:'p1',url:'https://rankingdacompra.com.br/produto/p1.html',title:'Produto',image:'/produto/imagens/p1.jpg',category:'Casa',categoryId:'casa'};
    const page='<a id="affiliate-offer" href="https://meli.la/original">Comprar</a>';
    await writeFile(join(root,'produto/p1.html'),page);
    await writeFile(join(root,'informational-catalogue.json'),JSON.stringify({products:[product]}));
    for(const affiliateUrl of ['https://s.shopee.com.br/Exato?x=1&y=2','https://meli.la/outro','']){
      const config=publicSiteConfig({}, {youtubeShowcaseEnabled:true,youtubeShowcaseItems:[{youtubeUrl:'https://youtu.be/nzOv8It_lLE',productUrl:product.url,...(affiliateUrl?{affiliateUrl}:{})}]});
      await writeFile(join(root,'site-config.json'),JSON.stringify(config));
      await buildVideoFeed(root);
      const [item]=JSON.parse(await readFile(join(root,'videos/dados.json'),'utf8'));
      assert.equal(item.affiliate,affiliateUrl||'https://meli.la/original');
      assert.equal(await readFile(join(root,'produto/p1.html'),'utf8'),page);
    }
  }finally{await rm(root,{recursive:true,force:true});}
});

test('feed gera vídeos diretos sem produtos e mantém ordem, desativação e links exatos',async()=>{
 const {publicSiteConfig}=await import('./public-site-config.mjs');
 const root=await mkdtemp(join(tmpdir(),'rdc-direct-'));
 try{
  await writeFile(join(root,'informational-catalogue.json'),JSON.stringify({products:[]}));
  const rows=[{youtubeUrl:'https://youtu.be/nzOv8It_lLE',affiliateUrl:'https://s.shopee.com.br/exato?x=1&y=2',mercadoLivreAffiliateUrl:'https://meli.la/segundo'},{youtubeUrl:'https://youtu.be/QXMnKMMT-jo',affiliateUrl:'https://meli.la/exato'}];
  const config=publicSiteConfig({}, {youtubeShowcaseEnabled:true,youtubeShowcaseItems:rows});
  await writeFile(join(root,'site-config.json'),JSON.stringify(config));
  assert.deepEqual(await buildVideoFeed(root),{videos:2});
  const data=JSON.parse(await readFile(join(root,'videos/dados.json'),'utf8'));
  assert.equal(data[0].offers.length,2);
  assert.deepEqual(data[0].offers.map(o=>o.url),['https://meli.la/segundo',rows[0].affiliateUrl]);
  assert.equal(data[1].affiliate,rows[1].affiliateUrl);
  assert.ok(data.every(v=>!v.productPath&&v.id.startsWith('video_')));
  await writeFile(join(root,'site-config.json'),JSON.stringify({...config,youtubeShowcaseEnabled:false}));
  assert.deepEqual(await buildVideoFeed(root),{videos:0});
 }finally{await rm(root,{recursive:true,force:true});}
});

test('gerador preserva mais de vinte vídeos diretos na ordem salva',async()=>{
 const root=await mkdtemp(join(tmpdir(),'rdc-many-videos-'));
 try{
  const rows=Array.from({length:35},(_,i)=>({youtubeUrl:'https://youtu.be/'+String(i).padStart(11,'a'),shopeeAffiliateUrl:'https://s.shopee.com.br/exato'+i}));
  await writeFile(join(root,'informational-catalogue.json'),JSON.stringify({products:[]}));
  await writeFile(join(root,'site-config.json'),JSON.stringify({youtubeShowcaseEnabled:true,youtubeShowcaseItems:rows}));
  assert.deepEqual(await buildVideoFeed(root),{videos:35});
  const result=JSON.parse(await readFile(join(root,'videos/dados.json'),'utf8'));
  assert.deepEqual(result.map(v=>v.affiliate),rows.map(r=>r.shopeeAffiliateUrl));
 }finally{await rm(root,{recursive:true,force:true});}
});
