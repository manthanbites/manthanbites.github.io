/* ManthanBites WOW layer - sirf homepage ke liye */
(function(){
var d=document,q=function(s,r){return (r||d).querySelector(s)},qa=function(s,r){return [].slice.call((r||d).querySelectorAll(s))};
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
/* 1. scroll progress + back-to-top */
var bar=d.createElement('div');bar.className='wow-progress';d.body.appendChild(bar);
var top=d.createElement('button');top.className='wow-top';top.type='button';top.setAttribute('aria-label','ऊपर जाएँ');top.textContent='↑';d.body.appendChild(top);
top.onclick=function(){window.scrollTo({top:0,behavior:'smooth'})};
function onScroll(){var h=d.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?h.scrollTop/m*100:0)+'%';top.classList.toggle('show',h.scrollTop>700)}
addEventListener('scroll',onScroll,{passive:true});onScroll();
/* 2. hero: tairte patte + cursor ki roshni + chamakta heading */
var hero=q('.hero');
if(hero&&!calm){
 var o=d.createElement('div');o.className='wow-orbs';
 for(var i=0;i<14;i++){var l=d.createElement('i');l.className='wow-leaf';
  l.style.cssText='left:'+(Math.random()*100)+'%;--s:'+(10+Math.random()*20)+'px;--d:'+(11+Math.random()*10)+'s;--dl:'+(-Math.random()*14)+'s;--x:'+(-60+Math.random()*120)+'px';o.appendChild(l)}
 hero.insertBefore(o,hero.firstChild);
 if(fine)hero.addEventListener('mousemove',function(e){var r=hero.getBoundingClientRect();o.style.setProperty('--mx',(e.clientX-r.left)+'px');o.style.setProperty('--my',(e.clientY-r.top)+'px')});
}
var h1=q('.hero h1');
if(h1&&h1.lastChild&&h1.lastChild.nodeType===3){var s=d.createElement('span');s.className='wow-shine';s.textContent=h1.lastChild.textContent;h1.replaceChild(s,h1.lastChild)}
/* 3. section reveal */
var secs=qa('main > section:not(.hero)');
if('IntersectionObserver' in window&&!calm){
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('wow-in');io.unobserve(e.target)}})},{threshold:.12});
 secs.forEach(function(x){x.classList.add('wow-sec');io.observe(x)});
}
/* 4. 3D tilt (sirf mouse wale device par) */
if(fine&&!calm){
 d.addEventListener('mousemove',function(e){var c=e.target.closest&&e.target.closest('.article-card,.topic-card');
  if(!c)return;var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  c.style.transform='perspective(900px) rotateX('+(-y*7)+'deg) rotateY('+(x*7)+'deg) translateY(-6px)'});
 d.addEventListener('mouseout',function(e){var c=e.target.closest&&e.target.closest('.article-card,.topic-card');if(c&&!c.contains(e.relatedTarget))c.style.transform=''});
}
/* 5. button ripple */
d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.button');if(!b)return;
 var r=b.getBoundingClientRect(),z=Math.max(r.width,r.height),s=d.createElement('span');s.className='wow-ripple';
 s.style.cssText='width:'+z+'px;height:'+z+'px;left:'+(e.clientX-r.left-z/2)+'px;top:'+(e.clientY-r.top-z/2)+'px';b.appendChild(s);setTimeout(function(){s.remove()},650)});
/* 6. Aaj ki aadat */
var H=['पहला निवाला लेने से पहले 3 गहरी साँसें लें।','आज कम से कम एक भोजन बिना फ़ोन और TV के करें।','हर निवाले के बाद चम्मच थाली पर रखकर धीरे चबाएँ।','खाने के बाद 5 मिनट हल्की सैर करें।','आज अपनी थाली में एक रंगीन सब्ज़ी या सलाद जोड़ें।','पानी घूँट-घूँट करके पिएँ, एक साथ न गटकें।','खाने से पहले खुद से पूछें: क्या मुझे सच में भूख है?','आज रात का खाना शांति से और जल्दबाज़ी के बिना खाएँ।','आज हर निवाले को आराम से, ज़्यादा बार चबाकर खाएँ।','आज किसी एक पैकेट वाली चीज़ का लेबल ध्यान से पढ़ें।','खाना खत्म करने से पहले एक पल रुककर पेट के संकेत महसूस करें।','आज चाय के साथ कुछ हल्का और सादा चुनें, जैसे भुना चना या मखाना।'];
var t=q('#wow-habit-text'),nx=q('#wow-next'),dn=q('#wow-do'),st=q('#wow-streak');
if(t){
 var idx=Math.floor(Date.now()/864e5)%H.length;
 var get=function(k){try{return localStorage.getItem(k)}catch(e){return null}},put=function(k,v){try{localStorage.setItem(k,v)}catch(e){}};
 var show=function(){t.classList.add('wow-swap');setTimeout(function(){t.textContent=H[idx];t.classList.remove('wow-swap')},250)};
 var paint=function(){var n=+get('wow_count')||0;st.textContent=n?('आप अब तक '+n+' दिन यह आदत पूरी कर चुके हैं। शाबाश!'):'आज की पहली छोटी जीत आपका इंतज़ार कर रही है।'};
 t.textContent=H[idx];paint();
 nx.onclick=function(){idx=(idx+1)%H.length;show()};
 dn.onclick=function(){var today=new Date().toDateString();
  if(get('wow_day')!==today){put('wow_day',today);put('wow_count',(+get('wow_count')||0)+1)}paint();
  if(!calm){var c=['#f1d596','#d6a54d','#2e7056','#fff'];for(var i=0;i<46;i++){var p=d.createElement('i');p.className='wow-confetti';
   p.style.cssText='left:'+(Math.random()*100)+'%;background:'+c[i%4]+';--cx:'+(-80+Math.random()*160)+'px;animation-delay:'+(Math.random()*.4)+'s';d.body.appendChild(p);(function(p){setTimeout(function(){p.remove()},2500)})(p)}}
  dn.textContent='✓ बहुत बढ़िया!'};
}
})();
