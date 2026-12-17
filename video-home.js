/* Keep the published catalogue and deep links available while opening with video. */
(() => {
  'use strict';
  if (location.search || location.hash || window.top !== window.self) return;
  const start = () => {
    const host = document.createElement('div');
    host.id = 'rdc-video-home';
    host.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#0b1010;';
    document.documentElement.classList.add('rdc-video-feed-open');
    const privacyStyle=document.createElement('style');
    privacyStyle.textContent='.rdc-video-feed-open .rdc-privacy-settings{display:none!important}';
    host.append(privacyStyle);
    const frame = document.createElement('iframe');
    frame.title = 'Ranking da Compra — feed de vídeos';
    frame.src = '/videos/?v=20261217-orange';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block';
    const fallback = document.createElement('a');
    fallback.href = '/?catalogo=1';
    fallback.textContent = 'Abrir catálogo e guias';
    fallback.style.cssText = 'position:absolute;right:12px;bottom:8px;padding:12px;background:#143d2c;color:#fff;border-radius:12px;font:12px system-ui';
    host.append(frame, fallback);
    const originals = [...document.body.children];
    originals.forEach(e => { if (!['SCRIPT','STYLE','LINK'].includes(e.tagName) && !e.matches('.rdc-privacy-banner,.rdc-privacy-settings')) e.inert = true; });
    document.body.append(host);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const exit = () => {host.remove();document.documentElement.classList.remove('rdc-video-feed-open'); originals.forEach(e => {if (!['SCRIPT','STYLE','LINK'].includes(e.tagName)) e.inert = false;}); document.documentElement.style.overflow = previousOverflow;};
    window.addEventListener('hashchange', exit, {once:true});
    // The catalogue link stays available if the embedded document cannot load.
    frame.addEventListener('load', () => {try {if (frame.contentDocument?.querySelector('#feed')) fallback.remove();} catch {}}, {once:true});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
