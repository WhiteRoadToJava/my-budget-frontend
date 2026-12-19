// "Download the app" on the landing pages (/, /en/, /sv/): the section #install shows one of
// its [data-state] blocks for this device. MyBudget is a web app: Android and desktop Chrome/Edge
// can install it with one button; iPhone Safari only from Share > Add to Home Screen;
// Facebook's and Instagram's own browsers cannot install it at all.
(function () {
  var box = document.getElementById("install");
  if (!box) return;
  var ua = navigator.userAgent || "";
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\//i.test(ua);
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var installed = false;
  var deferred = null;

  function state() {
    if (standalone || installed) return "installed";
    if (inApp) return "inapp";
    if (deferred) return "prompt";
    if (ios) return "ios";
    return "manual";
  }
  function show() {
    var current = state();
    var blocks = box.querySelectorAll("[data-state]");
    for (var i = 0; i < blocks.length; i++) blocks[i].hidden = blocks[i].getAttribute("data-state") !== current;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    show();
  });
  window.addEventListener("appinstalled", function () {
    installed = true;
    deferred = null;
    show();
  });

  var button = box.querySelector("[data-install]");
  if (button) {
    button.addEventListener("click", function () {
      if (!deferred) return show();
      var event = deferred;
      deferred = null;
      event.prompt();
      event.userChoice.then(function (choice) {
        if (choice && choice.outcome === "accepted") installed = true;
        show();
      }, show);
    });
  }

  var copy = box.querySelector("[data-copy]");
  if (copy) {
    copy.addEventListener("click", function () {
      var link = location.origin + location.pathname + "#install";
      var done = function () { copy.textContent = copy.getAttribute("data-copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done, function () { window.prompt("", link); });
      } else {
        window.prompt("", link);
      }
    });
  }

  show();
})();
