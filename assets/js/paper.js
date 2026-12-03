(function () {
  var returnLink = document.querySelector('[data-paper-return]');
  var url = new URL(window.location.href);
  if (returnLink && url.searchParams.get('from') === 'portfolio') {
    returnLink.hidden = false;
    url.searchParams.delete('from');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
})();
