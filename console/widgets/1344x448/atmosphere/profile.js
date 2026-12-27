/* Profile-only brand selection; the shared player keeps its standard lifecycle. */
(function () {
  "use strict";
  if (/[?&]logoTone=light(?:&|$)/.test(window.location.search)) {
    document.getElementById("brand").className = "light";
    document.getElementById("logo-source").srcset = "logo-dark.svg";
  }
})();
