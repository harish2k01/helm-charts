// Umami setup: ignore known crawlers and count clicks on links to other sites.
// The crawlers look like normal Chrome but always report these screen sizes.
window.umamiBeforeSend = function (type, payload) {
  var crawlers = ["800x600", "1280x1200", "1366x1366", "1600x1600"];
  return crawlers.includes(payload.screen) ? false : payload;
};
addEventListener(
  "click",
  function (event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link || !/^https?:$/.test(link.protocol)) return;
    if (link.host === location.host || !window.umami) return;
    window.umami.track("outbound-link", { url: link.href });
  },
  true,
);
