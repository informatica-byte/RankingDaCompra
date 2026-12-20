document.querySelector('[data-share-video]')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  const data = { title: document.title, url: location.href };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
    await navigator.clipboard.writeText(data.url);
    button.textContent = 'Link copiado';
  } catch (error) {
    if (error.name !== 'AbortError') button.textContent = 'Copie o endereço desta página';
  }
});
