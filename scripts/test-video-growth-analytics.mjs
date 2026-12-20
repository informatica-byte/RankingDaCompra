import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const analytics = require('../videos/analytics.js');

test('visualização e reprodução do feed exigem consentimento e não expõem afiliado', () => {
  let allowed = false;
  const events = [];
  const host = {
    location: {origin:'https://rankingdacompra.com.br'},
    document: {readyState:'complete',querySelector:()=>null,createElement:()=>({}),head:{append:()=>{}}},
    RDCPrivacy: {analyticsAllowed:()=>allowed},
    gtag: (...event)=>events.push(event)
  };
  host.parent = host;
  analytics.init(host);
  const item = {videoId:'3KUyhySJTzE',category:'Shopee',affiliate:'https://s.shopee.com.br/exemplo'};
  assert.equal(host.RDCRecordFeedView(item),false);
  assert.equal(host.RDCRecordFeedPlay(item),false);
  allowed = true;
  assert.equal(host.RDCRecordFeedView(item),true);
  assert.equal(host.RDCRecordFeedView(item),false);
  assert.equal(host.RDCRecordFeedPlay(item),true);
  assert.equal(host.RDCRecordFeedPlay(item),false);
  assert.deepEqual(events.map(event=>event[1]),['feed_video_view','feed_video_play']);
  assert.ok(!JSON.stringify(events).includes(item.affiliate));
});
