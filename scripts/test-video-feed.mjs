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
    const product = data.products.find(p => p.id === item.id);
    assert.equal(new URL(product.url).pathname,item.productPath);
    assert.equal(item.title,product.title);
    assert.ok(config.youtubeShowcaseItems.some(v => v.youtubeUrl.includes(item.videoId) && new URL(v.productUrl,'https://rankingdacompra.com.br').pathname === item.productPath));
    const html = await readFile('.' + item.productPath,'utf8');
    assert.ok(html.includes(item.affiliate) || html.includes(item.affiliate.replaceAll('&','&amp;')));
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
