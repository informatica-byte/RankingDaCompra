import test from 'node:test';
import assert from 'node:assert/strict';
import playback from '../videos/playback.js';

function fixture(){
  const calls=[];
  let current=null;
  const player=playback.create({start:(card,muted)=>{assert.equal(current,null,'não pode haver dois players');current=card;calls.push({card,muted});},stop:()=>{current=null;},change:()=>{}});
  return {player,calls,current:()=>current};
}
test('somente o cartão visível começa com som, e callbacks repetidos não reiniciam',()=>{
  const f=fixture();f.player.select('primeiro');f.player.select('primeiro');
  assert.deepEqual(f.calls,[{card:'primeiro',muted:false}]);
  f.player.select(null);assert.equal(f.current(),null);
  f.player.select('segundo');assert.equal(f.current(),'segundo');
  assert.deepEqual(f.calls.at(-1),{card:'segundo',muted:false});
});
test('fechar o player respeita a pausa até trocar de cartão ou tocar para assistir',()=>{
  const f=fixture();f.player.select('primeiro');f.player.pause();f.player.select('primeiro');
  f.player.setVisible(false);f.player.setVisible(true);
  assert.equal(f.current(),null);assert.equal(f.calls.length,1);
  f.player.manual('primeiro');assert.deepEqual(f.calls.at(-1),{card:'primeiro',muted:false});
  f.player.select('segundo');assert.deepEqual(f.calls.at(-1),{card:'segundo',muted:false});
});
test('desligar automático mantém play manual e não inicia os próximos',()=>{
  const f=fixture();f.player.select('primeiro');f.player.setAutomatic(false);
  f.player.select('segundo');assert.equal(f.current(),null);
  f.player.manual('segundo');assert.equal(f.current(),'segundo');
  f.player.select('terceiro');assert.equal(f.current(),null);
  f.player.setAutomatic(true);assert.equal(f.current(),'terceiro');
});
test('aba oculta interrompe e não começa novos vídeos; limpar filtro descarta seleção anterior',()=>{
  const f=fixture();f.player.select('primeiro');f.player.setVisible(false);
  f.player.select('segundo');assert.equal(f.current(),null);assert.equal(f.calls.length,1);
  f.player.setVisible(true);assert.equal(f.current(),'segundo');
  f.player.clear();assert.equal(f.current(),null);f.player.setVisible(true);assert.equal(f.current(),null);
  f.player.select('categoria');assert.deepEqual(f.calls.at(-1),{card:'categoria',muted:false});
});
