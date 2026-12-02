/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Statik örnek sayfalarının (/ornek/*) etkileşim betiği. CSP gereği satır içi değil,
 * ayrı dosya olarak yüklenir; örnek kimliği <script data-preset-id> niteliğinden okunur.
 */
(function(){
  var self=document.currentScript;
  var presetId=(self&&self.getAttribute('data-preset-id'))||'';
  var presetCat=(self&&self.getAttribute('data-preset-category'))||'';
  function sendGa(ev,extra){
    try{
      if(typeof window.gtag==='function'){
        window.gtag('event',ev,Object.assign({preset_id:presetId,category:presetCat},extra||{}));
      }
    }catch(e){}
  }
  document.querySelectorAll('[data-track-cta]').forEach(function(el){
    el.addEventListener('click',function(){
      var ev=el.getAttribute('data-track-cta');
      if(ev)sendGa(ev);
    });
  });
  document.querySelectorAll('[data-track-share]').forEach(function(el){
    el.addEventListener('click',function(){
      var m=el.getAttribute('data-track-share');
      if(m)sendGa('share_preset_page',{method:m});
    });
  });
  var btn=document.querySelector('[data-copy-url]');
  if(btn){
    btn.addEventListener('click',function(){
      var url=btn.getAttribute('data-copy-url');
      if(!url||!navigator.clipboard||!navigator.clipboard.writeText)return;
      var orig=btn.textContent;
      navigator.clipboard.writeText(url).then(function(){
        btn.textContent='Kopyalandı ✓';
        setTimeout(function(){btn.textContent=orig;},1800);
      });
    });
  }
  var pinBtn=document.querySelector('[data-pin-copy]');
  var pinHint=document.getElementById('pin-copy-hint');
  if(pinBtn){
    pinBtn.addEventListener('click',function(){
      var desc=pinBtn.getAttribute('data-pin-copy');
      if(!desc||!navigator.clipboard||!navigator.clipboard.writeText)return;
      navigator.clipboard.writeText(desc).then(function(){
        if(!pinHint)return;
        pinHint.style.display='block';
        setTimeout(function(){pinHint.style.display='none';},4500);
      }).catch(function(){});
    });
  }
})();
