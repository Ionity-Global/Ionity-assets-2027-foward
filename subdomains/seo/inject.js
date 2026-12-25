/*! SEOPilot Live <head> Meta & Schema Injector v4.0 — https://seo.ionity.co.za */
(function(){
  try {
    var s = document.currentScript;
    var dom = (s && s.getAttribute("data-domain")) || location.origin;
    var p = location.pathname || "/";
    fetch("https://seo.ionity.co.za/api/injector/payload?domain=" + encodeURIComponent(dom) + "&path=" + encodeURIComponent(p))
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if (!d || !d.active) return;
        if (d.title) document.title = d.title;
        function upsertMeta(attr, key, val) {
          if (!val) return;
          var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
          if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
          el.setAttribute("content", val);
        }
        upsertMeta("name", "description", d.description);
        upsertMeta("name", "keywords", d.keywords);
        upsertMeta("property", "og:title", d.ogTitle || d.title);
        upsertMeta("property", "og:description", d.ogDescription || d.description);
        upsertMeta("name", "twitter:title", d.ogTitle || d.title);
        upsertMeta("name", "twitter:description", d.ogDescription || d.description);
        if (d.jsonld) {
          var ld = document.getElementById("seopilot-live-jsonld");
          if (!ld) { ld = document.createElement("script"); ld.id = "seopilot-live-jsonld"; ld.type = "application/ld+json"; document.head.appendChild(ld); }
          ld.textContent = JSON.stringify(d.jsonld);
        }
      }).catch(function(){});
  } catch(e){}
})();