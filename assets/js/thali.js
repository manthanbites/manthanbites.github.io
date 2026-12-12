(function(){
  var G=[
   {k:'grain',t:'अनाज / रोटी',h:'ऊर्जा देने वाला आधार',i:[['रोटी','🫓'],['चावल','🍚'],['बाजरा / ज्वार / रागी की रोटी','🌾'],['पराठा','🥞'],['पोहा / दलिया / उपमा','🥣']]},
   {k:'protein',t:'दाल / प्रोटीन',h:'पेट देर तक भरा रखने में मदद',i:[['दाल','🍲'],['राजमा / छोले','🫘'],['चना / अंकुरित मूंग','🌱'],['पनीर','🧀'],['अंडा','🥚'],['चिकन / मछली','🍗']]},
   {k:'veg',t:'सब्ज़ी',h:'रंग-बिरंगी सब्ज़ियाँ, फाइबर के लिए',i:[['हरी पत्तेदार सब्ज़ी','🥬'],['मिक्स सब्ज़ी','🥕'],['लौकी / तोरी / परवल','🥒'],['आलू की सब्ज़ी','🥔']]},
   {k:'fresh',t:'सलाद / फल',h:'कच्चा और ताज़ा कुछ',i:[['सलाद (खीरा, टमाटर, प्याज़)','🥗'],['मौसमी फल','🍎']]},
   {k:'dairy',t:'दही / छाछ / दूध',h:'पाचन और कैल्शियम के लिए',i:[['दही','🥛'],['छाछ','🍶'],['रायता','🥣'],['दूध','🥛']]},
   {k:'extra',t:'थोड़ा एक्स्ट्रा (अलग से गिना जाता है)',h:'इनसे कोई डर नहीं, बस मात्रा पर ध्यान',i:[['मेवे / मूँगफली','🥜'],['घी / तेल थोड़ा','🫒'],['मिठाई','🍬'],['तला हुआ (पकौड़ा / समोसा)','🍤'],['अचार / पापड़','🌶️']]}];
  var TIP={grain:'थाली में रोटी, चावल या कोई मोटा अनाज जोड़ें।',protein:'दाल, चना, पनीर या अंडा जैसा कुछ प्रोटीन वाला जोड़ें।',veg:'एक सब्ज़ी जोड़ें, हरी हो तो और अच्छा।',fresh:'थोड़ा सलाद या एक फल जोड़कर देखें।',dairy:'दही, छाछ या रायता जोड़ने का सोचें।'};
  var CORE=['grain','protein','veg','fresh','dairy'],sel={};
  var pick=document.getElementById('th-pick');if(!pick)return;
  G.forEach(function(g){var c=document.createElement('div');c.className='card';c.innerHTML='<h2>'+g.t+'</h2><p class="th-hint">'+g.h+'</p><div class="th-items"></div>';var box=c.querySelector('.th-items');
    g.i.forEach(function(it){var b=document.createElement('button');b.type='button';b.className='th-item';b.setAttribute('aria-pressed','false');b.innerHTML='<span>'+it[1]+'</span>'+it[0];b.dataset.g=g.k;b.dataset.n=it[0];b.dataset.e=it[1];
      b.onclick=function(){var id=g.k+'|'+it[0];if(sel[id]){delete sel[id];b.setAttribute('aria-pressed','false')}else{sel[id]=[g.k,it[0],it[1]];b.setAttribute('aria-pressed','true')}draw()};box.appendChild(b)});pick.appendChild(c)});
  var plate=document.getElementById('th-plate'),meter=document.getElementById('th-meter'),score=document.getElementById('th-score'),msg=document.getElementById('th-msg'),tips=document.getElementById('th-tips');
  for(var i=0;i<5;i++){var s=document.createElement('i');s.className='th-seg';meter.appendChild(s)}
  var last=0;
  function draw(){
    var items=Object.keys(sel).map(function(k){return sel[k]}),have={};items.forEach(function(x){have[x[0]]=1});
    plate.innerHTML=items.length?items.map(function(x){return '<b title="'+x[1]+'">'+x[2]+'</b>'}).join(''):'<em>नीचे से अपनी थाली के आइटम चुनिए</em>';
    var n=CORE.filter(function(k){return have[k]}).length;
    [].forEach.call(meter.children,function(s,i){s.classList.toggle('on',i<n)});
    score.textContent=n+'/5 खाने के समूह';
    var m=['अभी थाली खाली है। शुरुआत करें!','अच्छी शुरुआत। थाली में और कुछ जोड़कर देखें।','थाली बन रही है। कुछ और समूह जुड़ सकते हैं।','अच्छा संतुलन बन रहा है।','बहुत बढ़िया! लगभग पूरी थाली है।','शानदार! पाँचों मुख्य समूह थाली में हैं। 🎉'];
    msg.textContent=items.length?m[n]:m[0];
    var miss=CORE.filter(function(k){return !have[k]});
    var li=items.length?miss.slice(0,3).map(function(k){return '<li>💡 '+TIP[k]+'</li>'}).join(''):'';
    if(have.extra&&items.some(function(x){return x[1]==='मिठाई'||x[1].indexOf('तला')===0}))li+='<li>🙂 मिठाई या तला हुआ कभी-कभार और थोड़ी मात्रा में ठीक रहता है। आप सही सोच रहे हैं।</li>';
    tips.innerHTML=li;
    if(n===5&&last<5&&!matchMedia('(prefers-reduced-motion: reduce)').matches)confetti();last=n;
    var names=items.map(function(x){return x[1]}).join(', ');
    var t='मैंने अपनी थाली बनाई: '+(names||'—')+' ('+n+'/5 खाने के समूह)। आप भी बनाइए: https://manthanbites.github.io/thali-builder.html';
    document.getElementById('th-share').href='https://wa.me/?text='+encodeURIComponent(t);
    document.getElementById('th-share').style.display=items.length?'':'none';
  }
  document.getElementById('th-clear').onclick=function(){sel={};[].forEach.call(document.querySelectorAll('.th-item'),function(b){b.setAttribute('aria-pressed','false')});draw()};
  function confetti(){var c=['#f1d596','#d6a54d','#2e7056','#fff'];for(var i=0;i<46;i++){var p=document.createElement('i');p.style.cssText='position:fixed;top:-12px;width:10px;height:14px;z-index:10000;pointer-events:none;left:'+Math.random()*100+'%;background:'+c[i%4]+';transition:transform 2s ease-in,opacity 2s;transition-delay:'+Math.random()*.3+'s';document.body.appendChild(p);(function(p){requestAnimationFrame(function(){requestAnimationFrame(function(){p.style.transform='translate('+(-80+Math.random()*160)+'px,105vh) rotate(720deg)';p.style.opacity='.2'})});setTimeout(function(){p.remove()},2600)})(p)}}
  draw();
})();
