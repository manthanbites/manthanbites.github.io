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
