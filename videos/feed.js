'use strict';
const feed = document.querySelector('#feed');
const counter = document.querySelector('#counter');
let all = [], shown = [], observer;
let visibleCards = new Map();
let youtubeApi;
const players = new Map();
let userMuted = false;
let actualMuted = false;
let activeController = null;
let activeCard = null;
function updateSoundButton(card = activeCard) {
  const button = card?.querySelector('.sound');
  if (!button) return;
  button.textContent = actualMuted ? '🔇 Ativar som' : '🔊 Silenciar';
  button.setAttribute('aria-label', actualMuted ? 'Ativar som do vídeo' : 'Silenciar vídeo');
  button.setAttribute('aria-pressed', String(actualMuted));
}
function loadYoutubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!youtubeApi) youtubeApi = new Promise((resolve,reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => reject(new Error('Player indisponível'));
    document.head.append(script);
  });
  return youtubeApi;
}
const playback = window.RDCVideoPlayback.create({
  start: card => play(card, shown[Number(card.dataset.index)], userMuted),
  stop: () => stopPlayers(),
  change: card => {
    const index = Number(card.dataset.index);
    counter.textContent = `${index + 1} / ${shown.length}`;
    updateNavigation(index);
    window.RDCRecordFeedView?.(shown[index]);
  }
});
playback.setVisible(!document.hidden);
const element = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function stopPlayers() {
  for (const player of players.values()) { try {player.destroy();} catch {} }
  players.clear();
  if (activeCard) { const button = activeCard.querySelector('.sound'); if (button) button.hidden = true; }
  activeCard = null;activeController = null;
  document.querySelectorAll('.player,.close').forEach(e => e.remove());
}
function play(card, item, muted = false) {
  stopPlayers();
  activeCard = card;actualMuted = muted;updateSoundButton();
  const soundButton = card.querySelector('.sound');soundButton.hidden = false;soundButton.disabled = true;
  const player = element('div', 'player');
  const iframe = element('iframe');
  iframe.title = `Vídeo de ${item.title}`;
  iframe.src = `https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  player.append(iframe);
  const close = element('button', 'close', '✕ Fechar vídeo');
  close.onclick = () => { playback.pause(); card.querySelector('.start').focus(); };
  card.append(player, close);
  loadYoutubeApi().then(YT => {
    if (!iframe.isConnected || document.hidden) return;
    let fallbackTried = false;
    const controller = new YT.Player(iframe, {events:{onReady:event => {
      if (!iframe.isConnected || document.hidden) return;
      activeController = event.target;soundButton.disabled = false;
      if (actualMuted) event.target.mute(); else event.target.unMute();
      event.target.playVideo();
    },onStateChange:event => {
      if(event.data===YT.PlayerState.PLAYING)window.RDCRecordFeedPlay?.(item);
    },onAutoplayBlocked:event => {
      if (fallbackTried || !iframe.isConnected || document.hidden) return;
      fallbackTried = true;actualMuted = true;updateSoundButton(card);
      try { event.target.mute();event.target.playVideo(); } catch {}
    }}});
    players.set(iframe,controller);
  }).catch(() => { /* The embedded player's native play button remains available. */ });
}
function render(category = '') {
  observer?.disconnect(); playback.clear(); visibleCards.clear();
  shown = all.filter(p => !category || p.categoryId === category);
  feed.replaceChildren();
  for (const [index, item] of shown.entries()) {
    const card = element('article', 'card'); card.dataset.index = index;
    card.setAttribute('aria-label', `${index + 1} de ${shown.length}: ${item.title}`);
    const image = element('img', 'poster'); image.src = item.image; image.alt = item.title; image.loading = index ? 'lazy' : 'eager';
    const start = element('button', 'start', '▶'); start.setAttribute('aria-label', `Assistir: ${item.title}`);
    start.append(element('span', '', 'Toque se não iniciar')); start.onclick = () => playback.manual(card);
    const sound = element('button', 'sound', '🔊 Silenciar');sound.type = 'button';sound.hidden = true;
    sound.onclick = () => {
      if (!activeController || activeCard !== card) return;
      userMuted = !actualMuted;actualMuted = userMuted;updateSoundButton(card);
      try { if (userMuted) activeController.mute();else {activeController.unMute();activeController.playVideo();} } catch {}
    };
    const details = element('div', 'details');
    const offer=element('div','offers');
    for(const link of (item.offers?.length?item.offers:[{url:item.affiliate}])){
      const label=/(^|\.)(shopee\.com\.br|shope\.ee)$/.test(new URL(link.url).hostname)?'Comprar na Shopee':'Comprar no Mercado Livre';
      const button=element('a','offer'),cart=element('span','offer-cart'),arrow=element('span','offer-arrow','↗');
      cart.setAttribute('aria-hidden','true');cart.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h3l3 16h16l3-11H7"/><circle cx="12" cy="26" r="1.5"/><circle cx="24" cy="26" r="1.5"/></svg>';
      arrow.setAttribute('aria-hidden','true');button.href=link.url;button.target='_blank';button.rel='sponsored noopener noreferrer';button.append(cart,element('span','offer-label',label),arrow);
      button.addEventListener('click',()=>window.RDCRecordFeedOffer?.({...item,affiliate:link.url}));offer.append(button);
    }
    const secondary = element('div', 'secondary');
    const product = element('a', '', 'Detalhes do produto'); product.href = item.productPath; product.target = '_blank'; product.rel = 'noopener noreferrer';
    const youtube = element('a', '', 'Abrir no YouTube ↗'); youtube.href = `https://www.youtube.com/watch?v=${item.videoId}`; youtube.target = '_blank'; youtube.rel = 'noopener noreferrer';
    if(item.productPath)secondary.append(product);
    const watch=element('a','','Página deste vídeo');watch.href='/videos/assistir/'+item.videoId+'.html';watch.target='_top';secondary.append(watch,youtube);
    details.append(element('span', 'kicker', 'RANKING EM VÍDEO'), element('h2', '', item.title), offer, secondary, element('p', 'disclosure', 'Link de afiliado: podemos receber comissão. Vídeo da época da gravação; confira variante, preço e condições na loja.'));
    card.append(image, element('div', 'shade'), element('span', 'tag', item.category), start, sound, details); feed.append(card);
  }
  feed.scrollTo({top:0, behavior:'instant'}); counter.textContent = `1 / ${shown.length}`;
  updateNavigation(0);
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .65) visibleCards.set(entry.target,entry.intersectionRatio);
      else visibleCards.delete(entry.target);
    }
    const current = [...visibleCards].sort((a,b) => b[1]-a[1])[0]?.[0] || null;
    playback.select(current);
  }, {root:feed, threshold:[0,.65]});
  feed.querySelectorAll('.card').forEach(card => observer.observe(card));
}
document.addEventListener('visibilitychange', () => playback.setVisible(!document.hidden));
window.addEventListener('pagehide', () => playback.setVisible(false));
function updateNavigation(index) {
  document.querySelector('#previous-video').disabled = index <= 0;
  document.querySelector('#next-video').disabled = index >= shown.length - 1;
}
function moveVideo(direction) {
  const index = Math.max(0, Math.min(shown.length - 1, Math.round(feed.scrollTop / feed.clientHeight) + direction));
  feed.scrollTo({top: index * feed.clientHeight, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}
document.querySelector('#previous-video').addEventListener('click', () => moveVideo(-1));
document.querySelector('#next-video').addEventListener('click', () => moveVideo(1));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') playback.pause();
  if (event.target.closest('button,a,input,select,textarea,[contenteditable]')) return;
  if (['ArrowDown','ArrowUp','PageDown','PageUp'].includes(event.key)) {
    event.preventDefault(); moveVideo(['ArrowDown','PageDown'].includes(event.key) ? 1 : -1);
  }
});
const autoButton = document.querySelector('#autoplay');
autoButton.addEventListener('click', () => {
  const enabled = autoButton.getAttribute('aria-pressed') !== 'true';
  autoButton.setAttribute('aria-pressed',String(enabled));
  autoButton.textContent = enabled ? 'Automático: ligado' : 'Automático: desligado';
  playback.setAutomatic(enabled);
});
fetch('./dados.json',{cache:'no-store'}).then(r => {if (!r.ok) throw Error();return r.json();}).then(data => {
  all = data;
  if (!Array.isArray(data) || !data.length) throw new Error('Sem vídeos disponíveis');
  const categories = new Map([['', 'Para você'], ...all.map(p => [p.categoryId, p.category])]);
  const nav = document.querySelector('#categories');
  for (const [id, label] of categories) {
    const button = element('button', '', label); button.setAttribute('aria-pressed', String(!id));
    button.onclick = () => { nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button))); render(id); };
    nav.append(button);
  }
  render();
  fetch('/site-config.json').then(r => r.ok ? r.json() : null).then(config => {
    const title=typeof config?.youtubeShowcaseTitle==='string' ? config.youtubeShowcaseTitle.trim().slice(0,80) : '';
    if(title)document.querySelector('h1').textContent=title;
  }).catch(()=>{});
}).catch(() => {
  const message = element('div', 'loading');
  message.append(element('p', '', 'Os vídeos estão indisponíveis neste momento. Você pode continuar pelo catálogo.'));
  const link = element('a', '', 'Explorar catálogo e guias →'); link.href = '/?catalogo=1'; link.target = '_top'; message.append(link);
  feed.replaceChildren(message); counter.textContent = '';
});
