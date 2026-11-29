(() => {
  'use strict';
  const pieces = [
    {sku:'A1',name:['Herald','報喜'],kind:['Single angel','單天使'],price:168,poem:['An amber halo above a pair of ivory wings.','一圈琥珀色光環，懸在象牙白雙翼之上。'],detail:['Two wings frame the open diamond shell. Warm light rises from the gold-coloured foot and picks out the edges of the lattice.','雙翼輕輕展開。暖光從底環向上透出，沿着菱格的細邊勾出燈身。']},
    {sku:'A2',name:['Companions','同行'],kind:['Angel pair','雙天使'],price:268,poem:['Two halos, one quiet place to stand.','一高一矮，兩圈光環，並肩而立。'],detail:['Two openwork angels share one dark oval base. Turn the pair to see the space between the wings and the difference in their silhouettes.','一高一矮的天使站在同一個深色橢圓底座上。轉到側面，兩雙翼之間留有空隙。']},
    {sku:'C1',name:['Stillness','靜坐'],kind:['Lattice cat','菱格貓'],price:148,poem:['A pointed ear, a curled tail, a little pool of light.','尖耳、圓爪，尾巴沿着背脊彎起。'],detail:['A diamond lattice follows the seated cat from its rounded paws to its pointed ears. From behind, a solid curved tail interrupts the pattern.','菱格沿着坐貓的身形收窄，延伸至尖耳下方。轉到背面，一條彎尾沿背脊向上，和鏤空的身軀形成對比。']},
    {sku:'C2',name:['Glance','回眸'],kind:['Turning cat','側身貓'],price:158,poem:['A glance over one shoulder.','坐下，回頭望一眼。'],detail:['The head turns back over one shoulder. Light slips through irregular openings and across the curved back above a round dark base.','貓兒側身回望，大小不一的鏤孔沿着背部的弧線排列。燈光穿過孔隙，落在深色圓底座上。']},
    {sku:'S1',name:['First Snow','初雪'],kind:['Snowman','雪人'],price:138,poem:['A red top hat above three softly lit forms.','一頂紅禮帽，三節暖光。'],detail:['Curved vertical ribs form three snowballs. A green scarf sits between the head and body, with the red hat catching the light above.','三節圓身由一道道直紋組成，暖光從紋間透出。一條綠圍巾繞過頸項，上方是一頂紅色禮帽。']}
  ];
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, hero = $('#top'), viewer = $('#atelier-view');
  const params = new URLSearchParams(location.search);
  const legacy = location.hash.match(/^#\/lamp\/([a-z]\d)/i);
  const firstSku = (params.get('sku') || legacy?.[1] || 'A1').toUpperCase();
  let idx = Math.max(0,pieces.findIndex(p=>p.sku===firstSku));
  let lang=root.dataset.lang==='zh'?'zh':'en';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!reduced.matches && !params.has('sku') && !legacy, timer, inView=true;
  let orbitDrag=false, touchStart=null, wheelDelta=0, wheelTime=0, lastWheelSwitch=0;
  const emit=(name,detail)=>window.dispatchEvent(new CustomEvent('atelier:'+name,{detail}));
  const getPiece=()=>pieces[idx];
  const L=(en,zh)=>lang==='en'?en:zh;
  function field(key,value){for (const el of $$('[data-field="'+key+'"]')) el.textContent=value}
  function label(selector,en,zh){$(selector).setAttribute('aria-label',L(en,zh))}
  function updatePlayback(){
    const button=$('#playback');
    button.textContent=playing?L('Pause','暫停'):L('Play','輪播');
    button.setAttribute('aria-pressed',String(playing));
    label('#playback',playing?'Pause automatic product changes':'Play product carousel',playing?'暫停自動換款':'開始自動輪播');
    clearTimeout(timer);
    if(playing&&inView&&!document.hidden) timer=setTimeout(()=>select(idx+1,false),15000);
  }
  function pause(){playing=false;updatePlayback()}
  function updateLinks(){
    const sku=getPiece().sku;
    for (const a of $$('[data-go]')){
      const kind=a.dataset.go;
      const dest=new URL(kind==='studio'?'studio.html':'order.html',location.href);
      if(kind==='group')dest.searchParams.set('mode','group');
      else dest.searchParams.set('sku',sku);
      dest.searchParams.set('lang',lang);a.href=dest.href;
    }
    for(const a of $$('[data-set-lang]')){
      const url=new URL(location.href);url.searchParams.set('sku',sku);url.searchParams.set('lang',a.dataset.setLang);
      a.href=url.href;a.setAttribute('aria-current',String(a.dataset.setLang===lang));
    }
  }
  function refresh(media,direction=0){
    const p=getPiece(),i=lang==='en'?0:1;
    root.dataset.sku=p.sku;root.dataset.lang=lang;root.lang=lang==='en'?'en':'zh-Hant-HK';
    for(const k of ['name','kind','poem','detail'])field(k,p[k][i]);
    field('price','HK$'+p.price);field('sku',p.sku);
    $('#number').textContent=String(idx+1).padStart(2,'0');
    for(const b of $$('.names button')){
      const selected=b.dataset.sku===p.sku;b.setAttribute('aria-checked',String(selected));b.tabIndex=selected?0:-1;
    }
    if(media){
      const studio='assets/editorial/'+p.sku+'.webp';
      $('#editorial').src=studio;$('#parcel-image').src=p.sku==='C2'?'assets/packaging/hex-C2.webp?v=821046d8ad':'assets/packaging/hex-C1.webp?v=876f36aeb4';
      $('#poster source').srcset=p.sku==='A1'?'assets/renders/hero-mobile.webp?v=4ba888319d':studio;
      $('#poster img').src=p.sku==='A1'?'assets/renders/hero-atelier.webp?v=4a54fe2934':studio;
      emit('sku',{sku:p.sku,direction});
    }
    $('#editorial').alt=L(p.name[0]+' · studio visual',p.name[1]+'・造型棚拍示意');
    $('#parcel-image').alt=L((p.sku==='C2'?'Glance':'Stillness')+' cat in its original six-sided window carton with a folded paper handle',(p.sku==='C2'?'回眸':'靜坐')+'貓燈放在原裝淡粉紅六角開窗紙盒內，盒頂為摺紙提手');
    viewer.querySelector('canvas')?.setAttribute('aria-label',L('Drag '+p.name[0]+' to rotate','拖動「'+p.name[1]+'」旋轉'));
    viewer.setAttribute('aria-label',L('Rotate '+p.name[0]+' in 3D. Drag the object or use arrow keys.','轉動「'+p.name[1]+'」立體模型。拖住模型或使用方向鍵。'));
    label('#back','Previous piece','上一款');label('#forward','Next piece','下一款');
    label('[data-turn="-30"]','Turn left','向左轉');label('[data-turn="30"]','Turn right','向右轉');
    label('.names','Five lamp designs','五款燈雕');label('.mast nav','Sections','頁面導覽');
    updateLinks();updatePlayback();
  }
  function record(){
    const u=new URL(location.href);u.searchParams.set('sku',getPiece().sku);u.searchParams.set('lang',lang);history.replaceState(null,'',u);
  }
  function select(n,manual=true){
    if(manual)pause();
    const direction=Math.sign(n-idx);
    idx=(n+pieces.length)%pieces.length;refresh(true,direction);if(manual)record();
    if(!reduced.matches) $('.hero-letter').animate([{opacity:.2},{opacity:1}],{duration:460,easing:'ease-out'});
  }
  for(const a of $$('[data-set-lang]')) a.onclick=e=>{
    if(e.ctrlKey||e.metaKey)return;e.preventDefault();lang=a.dataset.setLang;
    try{localStorage.setItem('voro-lang',lang)}catch{}
    refresh(false);record();
  };
  $('.names').addEventListener('click',e=>{const b=e.target.closest('[data-sku]');if(b)select(pieces.findIndex(p=>p.sku===b.dataset.sku))});
  $('.names').addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();select(e.key==='Home'?0:e.key==='End'?4:idx+(e.key==='ArrowRight'?1:-1));
    $('.names [aria-checked=true]').focus({preventScroll:true});
  });
  $('#forward').onclick=()=>select(idx+1);$('#back').onclick=()=>select(idx-1);
  $('#playback').onclick=()=>{playing=!playing;updatePlayback()};
  for(const b of $$('[data-turn]')) b.onclick=()=>{pause();emit('turn',{degrees:Number(b.dataset.turn)})};
  viewer.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();pause();e.key==='Home'?emit('reset',{}):emit('turn',{degrees:e.key==='ArrowLeft'?-20:20})}
  });
  for(const a of hero.querySelectorAll('a:not([data-set-lang])')) a.addEventListener('click',pause);
  hero.addEventListener('focusin',e=>{if(e.target.id!=='playback')pause()});
  window.addEventListener('atelier:ready',e=>{if(!e.detail?.sku||e.detail.sku===getPiece().sku){hero.classList.add('live');viewer.querySelector('canvas')?.setAttribute('aria-label',viewer.getAttribute('aria-label'))}});
  window.addEventListener('atelier:failed',()=>{hero.classList.remove('live');hero.classList.add('poster-mode')});
  viewer.addEventListener('webglcontextlost',()=>{hero.classList.remove('live');hero.classList.add('poster-mode')},true);
  window.addEventListener('atelier:drag',e=>{orbitDrag=!!e.detail?.active;if(orbitDrag){touchStart=null;pause()}});
  hero.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('button,a,.shelf')||e.__atelierProduct||orbitDrag)return;
    touchStart={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  const release=e=>{
    if(!touchStart||touchStart.id!==e.pointerId)return;
    const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;
    if(!orbitDrag&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.45)select(idx+(dx<0?1:-1));
  };
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',()=>touchStart=null);
  hero.addEventListener('wheel',e=>{
    const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
    if(!dx||(!e.shiftKey&&Math.abs(dx)<1.5*Math.abs(e.deltaY))||e.ctrlKey)return;
    e.preventDefault();const now=performance.now();
    if(now-lastWheelSwitch<540){wheelTime=now;return}
    if(now-wheelTime>160||Math.sign(dx)!==Math.sign(wheelDelta))wheelDelta=0;
    wheelTime=now;wheelDelta+=dx*(e.deltaMode===1?16:1);
    if(Math.abs(wheelDelta)>50){select(idx+Math.sign(wheelDelta));wheelDelta=0;lastWheelSwitch=now}
  },{passive:false});
  const observer=new IntersectionObserver(([e])=>{inView=e.intersectionRatio>.7;updatePlayback()},{threshold:[0,.7,1]});
  observer.observe(hero);document.addEventListener('visibilitychange',updatePlayback);
  reduced.addEventListener('change',e=>{if(e.matches)pause()});
  refresh(true);
  const old={'#order':'details','#group':'packaging','#proof':'packaging','#layers':'details','#系列':'five','#訂購':'details','#品牌':'top','#到場':'visit','#/visit':'visit','#/order':'details'};
  if(legacy||old[location.hash]) requestAnimationFrame(()=>document.getElementById(legacy?'details':old[location.hash])?.scrollIntoView({behavior:'instant'}));
})();
