/* ManthanBites: 7-din challenge - ring, badges, confetti, calendar reminder */
(function(){
  var d=document,days=d.getElementById('days');if(!days)return;
  var KEY='mb_challenge',N=7,R=52,C=2*Math.PI*R;
  var A=[['धीरे चबाकर खाना','आज एक वक़्त का खाना आराम से खाएँ और खाने के स्वाद पर ध्यान दें।'],['पानी की आदत','अपने शरीर की ज़रूरत और प्यास के हिसाब से पानी पिएँ।'],['बिना फ़ोन का खाना','आज एक वक़्त का खाना बिना फ़ोन और TV के आराम से खाएँ।'],['संतुलित थाली','अपनी थाली में सब्ज़ियाँ, अनाज और प्रोटीन के स्रोत शामिल करें।'],['10 मिनट की सैर','अगर आरामदायक लगे तो 10 मिनट हल्की सैर करें।'],['भूख और पेट भरने के संकेत','खाने से पहले और बाद में भूख और पेट भरने के संकेतों पर ध्यान दें।'],['नींद और समीक्षा','अपनी नींद की दिनचर्या पर ध्यान दें और पिछले 6 दिन की प्रगति की समीक्षा करें।']];
  var BAD=[[1,'🌱','शुरुआत'],[3,'🔥','लय'],[5,'⚡','रफ़्तार'],[7,'🏆','चैंपियन']];
  var MSG=['पहला कदम सबसे अहम है। आज की एक छोटी आदत से शुरू कीजिए।','बहुत बढ़िया! पहला दिन पूरा हुआ, अब लय बनने लगी है।','दो दिन पूरे! छोटी-छोटी जीतें ही आदत बनती हैं।','तीन दिन हो गए। आप सही रास्ते पर हैं!','चार दिन पूरे, आधे से ज़्यादा सफ़र तय है।','पाँच दिन! बस दो कदम और बाकी हैं।','छह दिन पूरे, आख़िरी दिन की तैयारी कीजिए।','शानदार! आपने पूरा 7 दिन का चैलेंज पूरा कर लिया। 🎉'];
  function count(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.slice(0,N).filter(function(x){return x===true}).length:0}catch(e){return 0}}
  var wrap=d.createElement('div');wrap.className='cp-wrap';
  wrap.innerHTML='<div class="cp-top"><div class="cp-ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="'+R+'"/><circle class="fg" cx="60" cy="60" r="'+R+'" stroke-dasharray="'+C+'" stroke-dashoffset="'+C+'"/></svg><b><span id="cp-n">0/7</span></b></div><div class="cp-msg"><h2>आपकी यात्रा</h2><p id="cp-m"></p></div></div>'
   +'<div class="cp-badges">'+BAD.map(function(b){return '<div class="cp-badge" data-at="'+b[0]+'"><span>'+b[1]+'</span><small>'+b[2]+'</small></div>'}).join('')+'</div>'
   +'<div class="cp-card"><h3>📅 रोज़ का रिमाइंडर</h3><p>समय चुनिए। 7 दिन की रोज़ की आदत आपके फ़ोन के कैलेंडर में रिमाइंडर बनकर जुड़ जाएगी।</p><div class="cp-row"><input type="time" id="cp-t" value="08:00" aria-label="रिमाइंडर का समय"><button type="button" class="cp-btn" id="cp-ics">कैलेंडर में जोड़ें</button><a class="cp-btn alt" id="cp-wa" target="_blank" rel="noopener">WhatsApp पर अपनी प्रगति भेजें</a></div></div>';
  var anchor=days;anchor.parentNode.insertBefore(wrap,anchor);
  var fg=wrap.querySelector('.fg'),prev=count(),first=true;
  function paint(announce){
    var n=count();
    fg.style.strokeDashoffset=C*(1-n/N);
    wrap.querySelector('#cp-n').textContent=n+'/'+N;
    wrap.querySelector('#cp-m').textContent=MSG[n];
    [].forEach.call(wrap.querySelectorAll('.cp-badge'),function(b){b.classList.toggle('on',n>=+b.dataset.at)});
    var t='मैंने ManthanBites का 7 दिन का सेहतमंद आदतें चैलेंज '+n+'/7 दिन पूरा कर लिया है! आप भी आज़माइए: https://manthanbites.github.io/7-day-healthy-habits-challenge.html';
    wrap.querySelector('#cp-wa').href='https://wa.me/?text='+encodeURIComponent(t);
    if(announce&&n>prev){confetti();var hit=BAD.filter(function(b){return b[0]===n})[0];toast(hit?hit[1]+' नया बैज: '+hit[2]+'!':'✓ दिन '+n+' पूरा! शाबाश!')}
    prev=n;
  }
  function toast(m){var t=d.createElement('div');t.className='cp-toast';t.textContent=m;d.body.appendChild(t);setTimeout(function(){t.classList.add('show')},30);setTimeout(function(){t.classList.remove('show');setTimeout(function(){t.remove()},600)},2600)}
  function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var c=['#f1d596','#d6a54d','#2e7056','#ffffff','#1b8a54'];for(var i=0;i<54;i++){var p=d.createElement('i');p.className='cp-conf';p.style.cssText='left:'+Math.random()*100+'%;background:'+c[i%5]+';--cx:'+(-90+Math.random()*180)+'px;animation-delay:'+Math.random()*.4+'s';d.body.appendChild(p);(function(p){setTimeout(function(){p.remove()},2600)})(p)}}
  new MutationObserver(function(){paint(true)}).observe(days,{childList:true,subtree:true,attributes:true});
  d.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#rs'))setTimeout(function(){prev=0;paint(false)},80)});
  /* calendar reminder (.ics) */
  function pad(x){return(x<10?'0':'')+x}
  function stamp(dt,h,m){return dt.getFullYear()+pad(dt.getMonth()+1)+pad(dt.getDate())+'T'+pad(h)+pad(m)+'00'}
  function esc(s){return s.replace(/\\/g,'\\\\').replace(/,/g,'\\,').replace(/;/g,'\\;').replace(/\n/g,'\\n')}
  wrap.querySelector('#cp-ics').onclick=function(){
    var v=(wrap.querySelector('#cp-t').value||'08:00').split(':'),h=+v[0],m=+v[1],now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    if(now.getHours()*60+now.getMinutes()>=h*60+m)start.setDate(start.getDate()+1);
    var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ManthanBites//Challenge//HI','CALSCALE:GREGORIAN'];
    A.forEach(function(a,i){var dt=new Date(start);dt.setDate(start.getDate()+i);var e=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),h,m+15);
      L.push('BEGIN:VEVENT','UID:mb-challenge-'+i+'-'+Date.now()+'@manthanbites.github.io','DTSTAMP:'+stamp(now,now.getHours(),now.getMinutes()),'DTSTART:'+stamp(dt,h,m),'DTEND:'+stamp(e,e.getHours(),e.getMinutes()),
      'SUMMARY:'+esc('ManthanBites दिन '+(i+1)+': '+a[0]),'DESCRIPTION:'+esc(a[1]+' चैलेंज पेज: https://manthanbites.github.io/7-day-healthy-habits-challenge.html'),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:ManthanBites','TRIGGER:PT0M','END:VALARM','END:VEVENT')});
    L.push('END:VCALENDAR');
    var b=new Blob([L.join('\r\n')],{type:'text/calendar;charset=utf-8'}),u=URL.createObjectURL(b),a=d.createElement('a');a.href=u;a.download='manthanbites-7-din-challenge.ics';d.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},500);
    toast('📅 रिमाइंडर फ़ाइल तैयार है। इसे खोलकर कैलेंडर में जोड़ें।');
  };
  paint(false);
})();
