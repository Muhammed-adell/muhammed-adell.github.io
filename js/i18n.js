/* Language switch: English (default) / Arabic. Elements with data-i18n="key" take their Arabic text from window.I18N_AR.
   Pages that render content in JS listen for the "langchange" event and use L(en, ar) / TT(tool, field). */
(function(){
  var KEY = 'lang';
  function initial(){
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q) return q === 'ar' ? 'ar' : 'en';
      return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en';
    } catch (e) { return 'en'; }
  }
  var lang = initial();
  window.LANG = lang;
  window.L = function(en, ar){ return (window.LANG === 'ar' && ar != null) ? ar : en; };
  window.TT = function(t, field){
    var ar = window.TOOLS_AR && window.TOOLS_AR[t.slug];
    return (window.LANG === 'ar' && ar && ar[field] != null) ? ar[field] : t[field];
  };
  function apply(){
    var d = document.documentElement;
    d.lang = window.LANG; d.dir = window.LANG === 'ar' ? 'rtl' : 'ltr';
    var dict = window.I18N_AR || {};
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], k = el.getAttribute('data-i18n');
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML);
      el.innerHTML = (window.LANG === 'ar' && dict[k] != null) ? dict[k] : el.getAttribute('data-en');
    }
    var b = document.getElementById('lang-toggle');
    if (b) { b.textContent = window.LANG === 'ar' ? 'EN' : 'عربي'; b.setAttribute('aria-label', window.LANG === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'); }
  }
  window.setLang = function(l){
    window.LANG = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem(KEY, window.LANG); } catch (e) {}
    apply();
    document.dispatchEvent(new Event('langchange'));
  };
  window.applyLang = apply;
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('#lang-toggle') : null;
    if (t) { e.preventDefault(); window.setLang(window.LANG === 'ar' ? 'en' : 'ar'); }
  });
  apply();
})();
