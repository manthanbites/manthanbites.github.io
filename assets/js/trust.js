(function(){
  var sec=document.getElementById('mb-trust');if(!sec)return;
  var nArt=sec.querySelector('[data-n="articles"]');
  function count(el,to){if(!el)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=to;return}
    var t0=null;(function step(t){t0=t0||t;var p=Math.min(1,(t-t0)/1200);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step)})(performance.now())}
  var started=false;
  function go(){if(started)return;started=true;
    fetch('assets/data/posts.json?v='+Date.now()).then(function(r){return r.json()}).then(function(j){var a=j.posts||j||[];count(nArt,a.length)}).catch(function(){count(nArt,+nArt.getAttribute('data-fallback')||13)});
    [].forEach.call(sec.querySelectorAll('[data-to]'),function(e){count(e,+e.getAttribute('data-to'))})}
  if('IntersectionObserver' in window){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){go();o.disconnect()}},{threshold:.25}).observe(sec)}else go();
  /* asli testimonials: assets/data/testimonials.json me jodiye (khaali ho to kuch nahi dikhta) */
  fetch('assets/data/testimonials.json?v='+Date.now()).then(function(r){return r.json()}).then(function(a){
    if(!Array.isArray(a)||!a.length)return;var box=sec.querySelector('.t-quotes'),g=box.querySelector('.t-qgrid');
    a.slice(0,6).forEach(function(x){var d=document.createElement('div');d.className='t-q';var p=document.createElement('p');p.textContent=x.text||'';p.style.margin='0';var b=document.createElement('b');b.textContent=x.name||'';var s=document.createElement('small');s.textContent=x.place||'';d.appendChild(p);d.appendChild(b);d.appendChild(s);g.appendChild(d)});
    box.classList.add('has')}).catch(function(){});
  /* optional photo: assets/img/rajni-pant.jpg rakhne par apne aap dikhegi */
  var av=sec.querySelector('.t-avatar'),im=new Image();im.onload=function(){av.textContent='';av.appendChild(im)};im.alt='रजनी पंत';im.src='assets/img/rajni-pant.jpg';
})();

/* ===== HERO FOCUS: sachcha counter + video (assets/data/stats.json se) ===== */
(function(){
  var d=document;
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  fetch('assets/data/stats.json?v='+Date.now()).then(function(r){return r.json()}).then(function(j){
    var n=Math.floor(+j.challengeStarted||0),box=d.getElementById('mb-proof');
    if(box&&n>=10){box.innerHTML='✔ अब तक <b>'+n+'</b> लोगों ने 7 दिन का चैलेंज शुरू किया'+(j.asOf?' <small>(अपडेट: '+esc(j.asOf)+')</small>':'');box.hidden=false}
    var id=String(j.heroVideoId||'').trim(),btn=d.getElementById('mb-vid-btn');
    if(btn&&/^[A-Za-z0-9_-]{6,20}$/.test(id)){
      btn.hidden=false;var ov=d.createElement('div');ov.className='mb-vid-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
      ov.innerHTML='<div class="mb-vid-box"><button type="button" class="mb-vid-x" aria-label="बंद करें">✕</button></div>';d.body.appendChild(ov);
      var box2=ov.querySelector('.mb-vid-box');
      function close(){ov.classList.remove('open');var f=box2.querySelector('iframe');if(f)f.remove();d.documentElement.style.overflow=''}
      btn.onclick=function(){var f=d.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1';f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.title='ManthanBites वीडियो';box2.appendChild(f);ov.classList.add('open');d.documentElement.style.overflow='hidden';if(typeof gtag==='function')gtag('event','hero_video_play')};
      ov.querySelector('.mb-vid-x').onclick=close;ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});d.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
    }
  }).catch(function(){});
})();
