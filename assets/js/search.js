/* ManthanBites site search - lekh + free tools, Hindi aur Roman dono */
(function(){
  var d=document,posts=null,sel=-1,shown=[];
  var TOOLS=[
   {url:'thali-builder.html',title:'अपनी थाली बनाइए',description:'आज की थाली के आइटम चुनें और देखें कि कौन से खाने के समूह शामिल हैं।',category:'फ्री टूल',icon:'🍽️',tags:'thali plate balance diet khana roti dal sabzi'},
   {url:'bmi-calculator.html',title:'BMI कैलकुलेटर',description:'ऊँचाई और वज़न से भारतीय मानकों के हिसाब से BMI देखें।',category:'फ्री टूल',icon:'⚖️',tags:'bmi weight vajan wazan motapa calculator'},
   {url:'habit-tracker.html',title:'Habit Tracker (आदत ट्रैकर)',description:'रोज़ की सेहतमंद आदतों पर टिक करें और प्रगति देखें।',category:'फ्री टूल',icon:'✅',tags:'habit tracker aadat'},
   {url:'mindful-eating-quiz.html',title:'Mindful Eating Quiz',description:'अपनी खाने की आदतें जानने के लिए छोटा क्विज़।',category:'फ्री टूल',icon:'🧘',tags:'quiz mindful eating'},
   {url:'7-day-healthy-habits-challenge.html',title:'7 दिन का सेहतमंद आदतें चैलेंज',description:'हर दिन एक छोटी आदत। बैज, रिमाइंडर और प्रमाणपत्र के साथ।',category:'फ्री चैलेंज',icon:'🏆',tags:'challenge 7 din program free'},
   {url:'dashboard.html',title:'मेरा Wellness Dashboard',description:'अपनी आदतों और चैलेंज की प्रगति एक जगह देखें।',category:'फ्री टूल',icon:'📊',tags:'dashboard progress'},
   {url:'saved-articles.html',title:'सेव किए हुए लेख',description:'जो लेख आपने बाद के लिए सेव किए हैं।',category:'आपके लिए',icon:'🔖',tags:'saved bookmark'}];
  var ALIAS={neend:'नींद sleep',nind:'नींद sleep',sleep:'नींद',paani:'पानी water',pani:'पानी water',water:'पानी',vajan:'वज़न weight',wazan:'वज़न weight',weight:'वज़न',motapa:'वज़न weight',chai:'चाय tea',tea:'चाय',mithai:'मीठे sweet',meetha:'मीठे sweet',sweet:'मीठे',craving:'craving मीठे',protein:'protein प्रोटीन',phal:'फल fruit',fal:'फल fruit',fruit:'फल',raat:'रात dinner',dinner:'रात',tiffin:'tiffin टिफ़िन',stress:'stress तनाव',tanav:'तनाव stress',pet:'पेट bloating gut',bloating:'bloating पेट',gas:'bloating गैस',sair:'सैर walk',walk:'सैर',mobile:'मोबाइल फ़ोन',phone:'फ़ोन मोबाइल',label:'label लेबल',khana:'खाना खाने',chabana:'चबाकर',slow:'धीरे'};
  var CHIPS=['नींद','पानी','वज़न','चाय','प्रोटीन','पेट की गैस','मीठे की craving','सैर'];
  function norm(s){return(s||'').toString().toLowerCase().normalize('NFC').replace(/[़]/g,'').replace(/[।,.?!:;()"'’“”-]/g,' ')}
  function esc(s){return(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var fab=d.createElement('button');fab.type='button';fab.className='mb-search-fab';fab.setAttribute('aria-label','खोजें');fab.innerHTML='<span>🔍</span><em style="font-style:normal">खोजें</em>';d.body.appendChild(fab);
  var ov=d.createElement('div');ov.className='mb-s-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','साइट में खोजें');
  ov.innerHTML='<div class="mb-s-box"><div class="mb-s-top"><span>🔍</span><input type="search" id="mb-s-in" placeholder="लेख या टूल खोजें… (जैसे: नींद, पानी, neend)" autocomplete="off"><button type="button" id="mb-s-x">Esc</button></div><div class="mb-s-chips" id="mb-s-chips"></div><ul class="mb-s-list" id="mb-s-list"></ul><div class="mb-s-foot"><span>↑ ↓ चुनें · Enter खोलें</span><span>ManthanBites</span></div></div>';
  d.body.appendChild(ov);
  var inp=ov.querySelector('#mb-s-in'),list=ov.querySelector('#mb-s-list'),chips=ov.querySelector('#mb-s-chips');
  chips.innerHTML=CHIPS.map(function(c){return '<button type="button">'+c+'</button>'}).join('');
  chips.onclick=function(e){if(e.target.tagName==='BUTTON'){inp.value=e.target.textContent;run();inp.focus()}};
  function load(cb){if(posts)return cb();fetch('assets/data/posts.json?v='+Date.now()).then(function(r){return r.json()}).then(function(j){posts=(j.posts||j||[]).map(function(p){return{url:p.url,title:p.title,description:p.description,category:p.category,image:p.image,minutes:p.minutes,date:p.date,kind:'लेख'}});cb()}).catch(function(){posts=[];cb()})}
  function all(){return posts.concat(TOOLS)}
  function score(it,toks){
    var t=norm(it.title),h=t+' '+norm(it.description)+' '+norm(it.category)+' '+norm(it.tags),s=0;
    for(var i=0;i<toks.length;i++){var alts=[toks[i]];if(ALIAS[toks[i]])alts=alts.concat(norm(ALIAS[toks[i]]).split(/\s+/).filter(Boolean));
      var best=0;alts.forEach(function(a){if(t.indexOf(a)>-1)best=Math.max(best,10);else if(h.indexOf(a)>-1)best=Math.max(best,4)});
      if(!best)return 0;s+=best}
    return s}
  function hi(text,toks){var out=esc(text);toks.forEach(function(k){if(k.length<2)return;try{out=out.replace(new RegExp('('+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>')}catch(e){}});return out}
  function row(it,toks){
    var thumb=it.image?'<img loading="lazy" src="'+esc(it.image)+'" alt="">':'<div class="mb-s-ico">'+(it.icon||'📄')+'</div>';
    var meta=[it.category,it.minutes?it.minutes+' मिनट':''].filter(Boolean).join(' · ');
    return '<li class="mb-s-item"><a href="'+esc(it.url)+'">'+thumb+'<div><b>'+hi(it.title,toks)+'</b><small>'+esc(meta)+'</small></div></a></li>'}
  function run(){
    var q=norm(inp.value).trim(),toks=q.split(/\s+/).filter(Boolean);sel=-1;
    load(function(){
      if(!toks.length){var latest=posts.slice(0,5).concat(TOOLS.slice(0,3));shown=latest;list.innerHTML='<li class="mb-s-h">ताज़ा लेख और टूल</li>'+latest.map(function(x){return row(x,[])}).join('');return}
      shown=all().map(function(it){return{it:it,s:score(it,toks)}}).filter(function(x){return x.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,12).map(function(x){return x.it});
      list.innerHTML=shown.length?'<li class="mb-s-h">'+shown.length+' नतीजे</li>'+shown.map(function(x){return row(x,toks)}).join(''):'<li class="mb-s-empty">"'+esc(inp.value)+'" के लिए कुछ नहीं मिला।<br>दूसरा शब्द आज़माइए, जैसे: <b>नींद</b>, <b>पानी</b>, <b>वज़न</b>।</li>'})}
  function mark(){var its=list.querySelectorAll('.mb-s-item');[].forEach.call(its,function(x,i){x.classList.toggle('sel',i===sel)});if(its[sel])its[sel].scrollIntoView({block:'nearest'})}
  function open(){ov.classList.add('open');d.documentElement.style.overflow='hidden';run();setTimeout(function(){inp.focus()},30);if(typeof gtag==='function')gtag('event','search_open')}
  function close(){ov.classList.remove('open');d.documentElement.style.overflow=''}
  fab.onclick=open;ov.querySelector('#mb-s-x').onclick=close;ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});
  inp.addEventListener('input',run);
  d.addEventListener('keydown',function(e){
    var typing=/INPUT|TEXTAREA|SELECT/.test((d.activeElement||{}).tagName||'');
    if(!ov.classList.contains('open')){if((e.key==='/'&&!typing)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();open()}return}
    if(e.key==='Escape'){close()}
    else if(e.key==='ArrowDown'){e.preventDefault();var n=list.querySelectorAll('.mb-s-item').length;sel=Math.min(n-1,sel+1);mark()}
    else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);mark()}
    else if(e.key==='Enter'){var its=list.querySelectorAll('.mb-s-item a');var a=its[sel>-1?sel:0];if(a){if(typeof gtag==='function')gtag('event','search',{search_term:inp.value});location.href=a.getAttribute('href')}}
  });
})();
