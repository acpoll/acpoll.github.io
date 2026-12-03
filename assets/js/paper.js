(function () {
  var returnLink = document.querySelector('[data-paper-return]');
  var url = new URL(window.location.href);
  if (returnLink && url.searchParams.get('from') === 'portfolio') {
    returnLink.hidden = false;
    url.searchParams.delete('from');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  var viewer = document.querySelector('[data-image-viewer]');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  var enlargedImage = viewer.querySelector('img');
  var closeButton = viewer.querySelector('button');
  var opener;

  document.querySelectorAll('.paper-content a[href]').forEach(function (link) {
    var thumbnail = link.querySelector('img');
    var target = new URL(link.href);
    if (!thumbnail || (!/\.(png|jpe?g|webp|svg|gif|avif)$/i.test(target.pathname) && !target.href.startsWith('data:image/'))) return;

    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      enlargedImage.src = link.href;
      enlargedImage.alt = thumbnail.alt;
      viewer.showModal();
      document.documentElement.classList.add('image-viewer-open');
    });
  });

  closeButton.addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('click', function (event) {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', function () {
    document.documentElement.classList.remove('image-viewer-open');
    enlargedImage.removeAttribute('src');
    if (opener) opener.focus({ preventScroll: true });
  });
})();
