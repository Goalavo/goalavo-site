(function () {
  var key = "goalavo-consent";
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  function stored() {
    try { return localStorage.getItem(key) || ""; } catch (error) { return ""; }
  }
  function apply(choice) {
    var granted = choice === "all" ? "granted" : "denied";
    window.gtag("consent", "default", {
      ad_storage: granted,
      ad_user_data: granted,
      ad_personalization: granted,
      analytics_storage: "denied"
    });
  }
  apply(stored());
  function save(choice) {
    try { localStorage.setItem(key, choice); } catch (error) {}
    window.gtag("consent", "update", {
      ad_storage: choice === "all" ? "granted" : "denied",
      ad_user_data: choice === "all" ? "granted" : "denied",
      ad_personalization: choice === "all" ? "granted" : "denied",
      analytics_storage: "denied"
    });
  }
  function show() {
    if (document.getElementById("cookie-consent")) return;
    var box = document.createElement("div");
    box.id = "cookie-consent";
    box.className = "cookie-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "cookie-consent-title");
    box.innerHTML = '<div class="cookie-consent-card">' +
      '<h2 id="cookie-consent-title">Cookies</h2>' +
      '<p>Die Anmeldung bleibt auf diesem Gerät gespeichert. Werbung von Google setzt Cookies nur, wenn du zustimmst. Ohne Zustimmung bleibt die Seite nutzbar.</p>' +
      '<p><a href="/datenschutz/">Datenschutz</a></p>' +
      '<div class="cookie-consent-actions">' +
      '<button type="button" data-choice="necessary">Ablehnen</button>' +
      '<button type="button" data-choice="all">Zustimmen</button>' +
      '</div></div>';
    box.addEventListener("click", function (event) {
      var choice = event.target && event.target.getAttribute("data-choice");
      if (choice !== "all" && choice !== "necessary") return;
      save(choice);
      document.documentElement.classList.remove("cookie-lock");
      box.remove();
    });
    document.documentElement.classList.add("cookie-lock");
    document.body.appendChild(box);
  }
  function ready() {
    if (!stored()) show();
    var footer = document.querySelector("footer p");
    if (footer && !footer.querySelector("[data-cookie-settings]")) {
      footer.insertAdjacentHTML("beforeend", ' · <button type="button" data-cookie-settings>Cookies</button>');
      footer.querySelector("[data-cookie-settings]").addEventListener("click", show);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
