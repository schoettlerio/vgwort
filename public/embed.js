(function () {
  var script = document.currentScript;
  if (!script) return;

  var siteId = script.getAttribute("data-site-id");
  if (!siteId) return;

  var scriptSrc = script.src || "";
  var origin = scriptSrc.replace(/\/embed\.js.*$/, "") || window.location.origin;
  var configUrl = origin + "/api/embed/" + siteId + "/config";

  function normalizeUrl(url) {
    try {
      var parsed = new URL(url);
      return parsed.origin + parsed.pathname.replace(/\/$/, "");
    } catch {
      return url.replace(/\/$/, "").split("#")[0].split("?")[0];
    }
  }

  function injectPixel(publicCode, domain) {
    if (!publicCode || !domain) return;
    if (document.querySelector('img[data-zaehlmarke-pixel="1"]')) return;

    var img = document.createElement("img");
    img.src = "https://" + domain + "/na/" + publicCode;
    img.width = 1;
    img.height = 1;
    img.alt = "";
    img.setAttribute("data-zaehlmarke-pixel", "1");
    img.style.border = "0";
    img.style.width = "1px";
    img.style.height = "1px";
    (document.body || document.documentElement).appendChild(img);
  }

  fetch(configUrl)
    .then(function (res) {
      return res.json();
    })
    .then(function (data) {
      var mappings = (data && data.mappings) || [];
      var current = normalizeUrl(window.location.href);

      for (var i = 0; i < mappings.length; i++) {
        var mapping = mappings[i];
        if (normalizeUrl(mapping.url) === current) {
          injectPixel(mapping.publicCode, mapping.domain);
          return;
        }
      }

      var nodes = document.querySelectorAll("[data-zaehlmarke-text-id]");
      for (var j = 0; j < nodes.length; j++) {
        var textId = nodes[j].getAttribute("data-zaehlmarke-text-id");
        if (!textId) continue;
        for (var k = 0; k < mappings.length; k++) {
          if (mappings[k].textId === textId) {
            injectPixel(mappings[k].publicCode, mappings[k].domain);
            return;
          }
        }
      }
    })
    .catch(function () {
      /* silent fail */
    });
})();
