// Navbar burger from the Nerfies template. Its carousel and interpolation
// demos are not used on this page.
document.querySelectorAll('.navbar-burger').forEach(function (burger) {
  burger.addEventListener('click', function () {
    var open = burger.classList.toggle('is-active');
    document.querySelector('.navbar-menu').classList.toggle('is-active', open);
    burger.setAttribute('aria-expanded', String(open));
  });
});

// Open figures in a pop-up viewer; without JavaScript the links open the image.
(function () {
  var viewer = document.querySelector('[data-image-viewer]');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  var enlargedImage = viewer.querySelector('img');
  var closeButton = viewer.querySelector('button');
  var opener;

  document.querySelectorAll('a[href]').forEach(function (link) {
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
