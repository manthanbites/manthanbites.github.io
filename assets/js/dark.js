/* ManthanBites Dark Mode toggle */
(function(){
  var KEY='mb_theme',d=document,root=d.documentElement;
  function saved(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function pref(){var s=saved();if(s)return s;return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
  function apply(t){root.setAttribute('data-theme',t);var m=d.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'#0b1411':'#0d3027');if(btn){btn.textContent=t==='dark'?'☀️':'🌙';btn.setAttribute('aria-label',t==='dark'?'लाइट मोड चालू करें':'डार्क मोड चालू करें');btn.title=btn.getAttribute('aria-label')}}
  var btn=d.createElement('button');btn.type='button';btn.className='mb-theme-toggle';
  btn.onclick=function(){var n=root.getAttribute('data-theme')==='dark'?'light':'dark';try{localStorage.setItem(KEY,n)}catch(e){}apply(n);if(typeof gtag==='function')gtag('event','theme_toggle',{theme:n})};
  d.body.appendChild(btn);apply(pref());
})();
