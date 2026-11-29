/* Vorollumina 流光 · collection and product pages.
   The page is a room. Five lamps stand on one floor; you walk along them,
   each one lights as you stop in front of it, and one dial takes the room
   from day to night. On a product page the lamp can be dragged round as a
   live 3D model that reads the same light. */
(() => {
  'use strict';
  const pieces = window.retailPieces;
  const query = new URLSearchParams(location.search);
  const root = document.documentElement;
  let stored;
  try { stored = localStorage.getItem('voro-lang'); } catch {}
  const langs = {en:'EN',zh:'繁中',bi:'中英',ja:'日本語',ko:'한국어'};
  const wanted = query.get('lang') || stored;
  const lang = Object.hasOwn(langs,wanted) ? wanted : 'en';
  const productPage = document.body.classList.contains('product');
  const oldSku = location.hash.match(/^#\/lamp\/([a-z]\d)/i)?.[1];
  const sku = (query.get('sku') || oldSku || 'A1').toUpperCase();
  const chosen = pieces.find(p => p.sku === sku) || pieces[0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const REST = 94;                                  // where the room settles: night, not black

  /* how each cut-out sits in its file: visual height, scale to its visible box, and the nudge that puts its base on the floor */
  const shape = {
    A1:{h:1,   z:1.016,dx:'-0.1%',dy:'0.62%'},
    A2:{h:.8,  z:1.060,dx:'0.1%', dy:'2.25%'},
    C1:{h:.94, z:1.051,dx:'0%',   dy:'2.07%'},
    C2:{h:.86, z:1.093,dx:'0.5%', dy:'3.33%'},
    S1:{h:1,   z:1.015,dx:'0%',   dy:'0.69%'}
  };
  const labels = {
    shop:['Collection','系列','コレクション','컬렉션'], bag:['Bag','購物車','バッグ','장바구니'],
    marketShort:['Market','市集','マーケット','마켓'],
    market:['Christmas market orders','聖誕市集落單','マーケット注文','마켓 주문'],
    add:['Add to bag','加入購物車','バッグに追加','장바구니에 담기'],
    added:['Added to bag.','已加入購物車。','バッグに追加しました。','장바구니에 담았습니다.'],
    viewBag:['View bag','查看購物車','バッグを見る','장바구니 보기'],
    full:['Bag quantity limit reached.','已達數量上限。','数量上限に達しました。','수량 한도에 도달했습니다.'],
    learn:['View piece','查看款式','作品を見る','제품 보기'],
    turn:['Turn in 3D','立體旋轉','3Dで回す','3D로 회전'],
    flat:['Back to photo','返回相片','写真に戻る','사진으로 돌아가기'],
    recon:['3D model rebuilt from product photographs. Drag to turn.','立體模型按產品相片重建，拖動可旋轉。','製品写真から再構成した3Dモデル。ドラッグで回転。','제품 사진을 바탕으로 재구성한 3D 모델. 드래그하여 회전.'],
    stage:['Product view. Drag sideways, or use the arrow keys, to turn the lamp in 3D.','產品視圖。左右拖動或用方向鍵，可以立體旋轉燈身。','製品ビュー。左右にドラッグ、または矢印キーで3D回転。','제품 보기. 좌우로 드래그하거나 화살표 키로 3D 회전.'],
    group:['Group orders','團體訂購','団体注文','단체 주문'],
    campaign:['Campaign','宣傳作品','キャンペーン','캠페인'],
    fallback:['3D is not available in this browser.','呢個瀏覽器未能顯示立體模型。','このブラウザでは3Dを表示できません。','이 브라우저에서 3D를 표시할 수 없습니다.'],
    light:['Room light, from day to night','房間光線，由日頭到夜晚','部屋の明るさ、昼から夜へ','방의 밝기, 낮에서 밤으로'],
    others:['The other four','其餘四款','ほかの四つ','다른 네 가지'],
    cartons:['The cats’ cartons','貓燈的六角紙盒','猫のカートン','고양이 카톤'],
    satTime:['12:00 – 20:00','12:00 – 20:00','12:00 – 20:00','12:00 – 20:00'],
    sunTime:['13:00 – 20:00','13:00 – 20:00','13:00 – 20:00','13:00 – 20:00']
  };
  function words(key) {
    if (labels[key]) { const [en,zh,ja,ko] = labels[key]; return {en,zh,ja,ko}; }
    return Object.fromEntries(['en','zh','ja','ko'].map(l => [l,window.retailCopy[l][key]]));
  }
  function plain(value) { return typeof value === 'string' ? value : lang === 'bi' ? value.zh + ' · ' + value.en : (value[lang] || value.en); }
  function node(tag, cls) { const el=document.createElement(tag); if(cls) el.className=cls; return el; }
  function localized(el, value) {
    if(typeof value === 'string'){el.textContent=value;return el}
    if(lang !== 'bi'){el.textContent=value[lang] || value.en;return el}
    if(value.zh === value.en){el.textContent=value.zh;return el}
    for(const [key,cls] of [['zh','bi-primary'],['en','bi-secondary']]){
      const span=node('span',cls);span.lang=key==='zh'?'zh-Hant':key;span.textContent=value[key];el.append(span);
    }
    return el;
  }
  function url(page, id) {
    const u=new URL(page,location.href);u.search='';u.hash='';u.searchParams.set('lang',lang);if(id)u.searchParams.set('sku',id);return u.href;
  }
  function link(page, copy, cls, id) {const a=node('a',cls);a.href=url(page,id);return localized(a,copy)}
  function image(path, alt='', lazy=false) { const im=node('img');im.src=path;im.alt=alt;im.draggable=false;im.decoding='async';if(lazy) im.loading='lazy';return im }
  function name(p){return lang==='bi'?p.name.zh+' · '+p.name.en:p.name[lang]}
  function fit(el, p){const s=shape[p.sku];el.style.setProperty('--h',s.h);el.style.setProperty('--z',s.z);el.style.setProperty('--dx',s.dx);el.style.setProperty('--dy',s.dy);if(p.sku==='C1')el.style.setProperty('--glow','#9db4ff');return el}
  function pair(p, alt, lazy){                        // the same photograph twice: unlit underneath, lit on top
    const off=image('assets/cutouts/'+p.sku+'.webp',alt,lazy),on=image('assets/cutouts/'+p.sku+'.webp','',lazy);off.className='off';on.className='on';return [off,on];
  }

  const main=document.querySelector('main');
  const nav=document.querySelector('.top .menu'),foot=document.querySelector('.foot');
  root.lang=['zh','bi'].includes(lang)?'zh-Hant-HK':lang;
  root.dataset.lang=lang; root.dataset.sku=chosen.sku;
  document.querySelector('.mark').href=url('index.html');

  if (!productPage && (oldSku || ['#details','#packaging'].includes(location.hash))) {
    const dest=new URL(url('product.html',chosen.sku));if(location.hash==='#packaging')dest.hash='packaging';location.replace(dest.href);return;
  }

  /* header and footer */
  const home=link('index.html',words('shop'),'home-link');if(!productPage)home.setAttribute('aria-current','page');
  const bag=link('basket.html',words('bag')); const count=node('span','bag-count'); bag.append(count);
  function updateCount(){const n=window.VoroCart?.count?.() || 0;count.textContent=n?String(n):''}
  const pick=node('span','lang'),select=node('select'); select.setAttribute('aria-label','語言 · Language');
  for(const [key,label] of Object.entries(langs)){const o=node('option');o.value=key;o.textContent=label;o.selected=lang===key;select.append(o)}
  select.onchange=()=>{try{if(['zh','en'].includes(select.value))localStorage.setItem('voro-lang',select.value)}catch{}const u=new URL(location.href);u.searchParams.set('lang',select.value);location.assign(u)};
  pick.append(select);
  nav.append(home,link('market.html',words('marketShort')),bag,pick);
  const group=link('order.html',words('group'));group.href+='&mode=group';
  foot.append(link('market.html',words('market')),group,link('campaign.html',words('campaign')));
  window.addEventListener('pageshow',updateCount);window.addEventListener('storage',updateCount);updateCount();

  /* the one number: 0 is daylight, 1 is night */
  const lightListeners=[];
  function setLight(v){root.style.setProperty('--t',(v/100).toFixed(3));for(const fn of lightListeners)fn(v/100)}
  function dial(){
    const label=node('label','dial');
    label.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg><input type="range" min="0" max="100" step="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/></svg>';
    const input=label.querySelector('input');input.setAttribute('aria-label',plain(words('light')));
    let saved=null,touched=false;
    try{saved=sessionStorage.getItem('voro-dusk')}catch{}
    const keep=v=>{try{sessionStorage.setItem('voro-dusk',String(Math.round(v)))}catch{}};
    const put=v=>{input.value=v;setLight(v)};
    input.addEventListener('input',()=>{touched=true;setLight(+input.value);keep(+input.value)});
    if(saved!==null&&Number.isFinite(+saved)){put(Math.max(0,Math.min(100,+saved)));return label}
    if(productPage||reduced||document.hidden){put(REST);keep(REST);return label}
    /* the one authored moment: on the first visit the room falls to dusk once, then the dial is yours */
    put(0);
    let t0=null,done=false;
    const finish=()=>{if(done||touched)return;done=true;put(REST);keep(REST)};
    function step(now){
      if(touched||done)return;
      if(t0===null)t0=now+500;
      let k=Math.min(1,Math.max(0,(now-t0)/2600));k=1-Math.pow(1-k,3);
      put(Math.round(REST*k*10)/10);
      if(k<1)requestAnimationFrame(step);else finish();
    }
    requestAnimationFrame(step);
    setTimeout(finish,4200);                         // a throttled tab still ends at night
    return label;
  }

  /* ---------- collection: walk the row ---------- */
  if(!productPage){
    document.title=plain(words('shop'))+' · Vorollumina 流光';
    const room=node('section','room');room.setAttribute('aria-roledescription','carousel');room.setAttribute('aria-label',plain(words('fiveDesigns')));
    const title=node('h1','sr-only');title.textContent=plain(words('fiveDesigns'));
    const rail=node('div','rail');rail.tabIndex=0;rail.setAttribute('aria-label',plain(words('hint')).split(' · ')[0]);
    const stands=pieces.map((p,i)=>{
      const stand=fit(node('article','stand'),p);stand.dataset.sku=p.sku;stand.setAttribute('aria-label',(i+1)+' / '+pieces.length+' · '+name(p));
      const lamp=node('a','lamp');lamp.href=url('product.html',p.sku);lamp.tabIndex=-1;lamp.setAttribute('aria-hidden','true');lamp.append(...pair(p,'',Math.abs(i-pieces.indexOf(chosen))>1));
      const cap=node('div','cap');
      const h=localized(node('h2','piece-name'),p.name);
      const deal=node('div','deal'),price=node('span','price');price.textContent='HK$'+p.price;
      const go=link('product.html',words('learn'),'btn gold',p.sku);go.setAttribute('aria-label',plain(words('learn'))+' · '+name(p));
      deal.append(price,go);
      cap.append(h,localized(node('p','poem'),p.poem),deal);
      stand.append(node('div','spill'),lamp,cap);rail.append(stand);return stand;
    });
    const walk=node('div','walk'),prev=node('button','prev'),next=node('button','next'),where=node('output');
    prev.type=next.type='button';prev.setAttribute('aria-label',plain(words('previous')));next.setAttribute('aria-label',plain(words('next')));
    walk.append(prev,where,next);
    room.append(title,rail,walk,dial());main.append(room);

    let index=-1,settle=0;
    function mark(i){
      if(i===index)return;index=i;
      stands.forEach((s,j)=>{const on=i===j;s.classList.toggle('is-current',on);s.querySelector('.cap').inert=!on});
      where.textContent=(i+1)+' / '+pieces.length;prev.disabled=i===0;next.disabled=i===pieces.length-1;
      root.dataset.sku=pieces[i].sku;
      const u=new URL(location.href);u.searchParams.set('sku',pieces[i].sku);history.replaceState(null,'',u);
    }
    function centre(i){const s=stands[i];return s.offsetLeft+s.offsetWidth/2-rail.clientWidth/2}
    function nearest(){let best=0,gap=Infinity;stands.forEach((s,i)=>{const d=Math.abs(centre(i)-rail.scrollLeft);if(d<gap){gap=d;best=i}});return best}
    function go(i,instant=false){
      i=Math.max(0,Math.min(pieces.length-1,i));
      rail.scrollTo({left:centre(i),behavior:instant||reduced?'instant':'smooth'});mark(i);
    }
    go(pieces.indexOf(chosen),true);
    rail.addEventListener('scroll',()=>{cancelAnimationFrame(settle);settle=requestAnimationFrame(()=>{if(!dragging)mark(nearest())})},{passive:true});
    prev.onclick=()=>go(index-1);next.onclick=()=>go(index+1);
    rail.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}});
    /* a sideways trackpad flick moves exactly one lamp */
    let last=0,locked=false,dx=0;
    rail.addEventListener('wheel',e=>{
      if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
      e.preventDefault();const now=performance.now();if(now-last>195){locked=false;dx=0}last=now;
      if(!locked){dx+=e.deltaX*(e.deltaMode===1?16:1);if(Math.abs(dx)>=26){locked=true;go(index+Math.sign(dx))}}
    },{passive:false});
    /* with a mouse the row can be grabbed and pulled */
    let dragging=false,grab=null,moved=false;
    rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('.cap'))return;grab={id:e.pointerId,x:e.clientX,left:rail.scrollLeft,from:index};moved=false});
    window.addEventListener('pointermove',e=>{
      if(!grab||e.pointerId!==grab.id)return;const d=e.clientX-grab.x;
      if(!dragging&&Math.abs(d)<6)return;
      dragging=true;moved=true;rail.classList.add('is-dragging');rail.scrollLeft=grab.left-d;
    });
    window.addEventListener('pointerup',e=>{
      if(!grab||e.pointerId!==grab.id)return;const d=e.clientX-grab.x,from=grab.from;grab=null;
      if(!dragging)return;dragging=false;
      let target=nearest();if(target===from&&Math.abs(d)>60)target=from-Math.sign(d);
      rail.classList.remove('is-dragging');go(target);
    });
    /* a lamp at the edge of the room: a tap walks to it. The lamp in front of you opens its page. */
    rail.addEventListener('click',e=>{
      if(moved){moved=false;e.preventDefault();return}
      const stand=e.target.closest('.stand');if(!stand||e.target.closest('.cap'))return;
      const i=stands.indexOf(stand);if(i!==index){e.preventDefault();go(i)}
    });
    let width=rail.clientWidth;new ResizeObserver(()=>{if(rail.clientWidth!==width){width=rail.clientWidth;go(Math.max(index,0),true)}}).observe(rail);

    /* where to find the stall */
    const visit=node('section','visit');visit.id='visit';
    const rows=node('dl','rows');
    function row(a,b,c,big){const r=node('div'),dt=localized(node('dt'),a),d1=localized(node('dd',big?'big':''),b),d2=localized(node('dd',big?'big':'quiet'),c);r.append(dt,d1,d2);rows.append(r)}
    row(words('saturday'),words('dateSaturday'),words('satTime'),true);
    row(words('sunday'),words('dateSunday'),words('sunTime'),true);
    const place=node('div');const pdt=localized(node('dt'),words('place'));
    const addr=node('dd'),way=node('dd','quiet');
    addr.textContent=lang==='bi'?window.retailCopy.zh.address+'\n'+window.retailCopy.en.address.split('\n')[1]:plain(words('address'));
    localized(way,words('directions'));
    place.append(pdt,addr,way);rows.append(place);
    const mt=words('marketTitle');visit.append(localized(node('h2'),lang==='bi'?{zh:mt.zh,en:'Christmas Market'}:mt),rows,link('market.html',words('market'),'btn line'));
    main.append(visit);
    if(location.hash==='#visit')requestAnimationFrame(()=>visit.scrollIntoView());
    return;
  }

  /* ---------- product: one lamp, and the decision ---------- */
  document.title=name(chosen)+' · Vorollumina 流光';
  const room=node('section','room pdp');
  const stage=fit(node('div','stage'),chosen);stage.tabIndex=0;stage.setAttribute('role','group');stage.setAttribute('aria-label',plain(words('stage')));
  const lamp=node('div','lamp');lamp.append(...pair(chosen,name(chosen)));
  const canvas=node('canvas');canvas.setAttribute('aria-hidden','true');
  stage.append(node('div','spill'),lamp,canvas);
  const recon=localized(node('p','recon'),words('recon'));
  const tools=node('div','tools'),turn=node('button','turn');turn.type='button';turn.setAttribute('aria-pressed','false');
  const turnIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="3.6"/><path d="M12 3c2.2 2.4 3.3 5.4 3.3 9s-1.1 6.6-3.3 9c-2.2-2.4-3.3-5.4-3.3-9S9.8 5.4 12 3z"/></svg>';
  const turnText=node('span');
  function turnLabel(active){turnText.replaceChildren();localized(turnText,words(active?'flat':'turn'));turn.setAttribute('aria-pressed',String(active))}
  turn.innerHTML=turnIcon;turn.append(turnText);turnLabel(false);
  tools.append(turn,dial());
  const buy=node('div','buy'),price=node('span','price');price.textContent='HK$'+chosen.price;
  const cta=node('div','cta'),add=localized(node('button','btn gold'),words('add'));add.type='button';
  const status=node('p','status');status.setAttribute('role','status');
  cta.append(price,add);
  buy.append(localized(node('h1'),chosen.name),localized(node('p','kind'),chosen.kind),localized(node('p','poem'),chosen.poem),cta);
  room.append(stage,recon,tools,buy,status);main.append(room);
  add.onclick=()=>{
    const before=window.VoroCart.count();window.VoroCart.add(chosen.sku,1);updateCount();
    const ok=window.VoroCart.count()>before;status.replaceChildren();
    const say=node('span');localized(say,words(ok?'added':'full'));status.append(say,' ',link('basket.html',words('viewBag'),'text-link'));
  };

  /* live 3D, loaded the first time it is wanted */
  let loading=null,view=null,active=false;
  function load3d(){
    if(loading)return loading;
    turn.disabled=true;
    loading=(async()=>{
      for(const src of ['vendor/three.r180.iife.min.js','assets/models.js','assets/atelier-materials.js']){
        await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.append(s)});
      }
      view=build3d();
    })().catch(()=>{view=null;status.replaceChildren();localized(status,words('fallback'))}).finally(()=>{turn.disabled=false});
    return loading;
  }
  function build3d(){
    const T=window.THREE;
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(17,1,.1,200),pivot=new T.Group();
    const model=window.VoroModels.make(T,chosen.sku),mats=model.userData.materials||{};
    if(mats.wing?.color)mats.wing.color.set(0xf7f2e8);
    if(mats.halo){mats.halo.color.set(0xb98a4a);mats.halo.metalness=.44;mats.halo.roughness=.24;mats.halo.clearcoat=.42}
    if(mats.gold){mats.gold.color.set(0x8e6337);mats.gold.metalness=.72;mats.gold.roughness=.32;mats.gold.clearcoat=.3}
    model.traverse(n=>{if(n.isMesh&&/^Accent_Wing_[LR]$/.test(n.name||'')){n.scale.x*=.82;n.scale.y*=.82;n.scale.z*=.94}});
    window.VoroAtelierSurface?.(T,model,chosen.sku);
    const glows=[];model.traverse(n=>{if(n.name==='Emitter_Glow')glows.push(n)});
    pivot.add(model);scene.add(pivot);
    const front=chosen.sku==='S1'?Math.PI:0;
    const sky=new T.HemisphereLight(0xffffff,0x8d97ab,1),key=new T.DirectionalLight(0xffffff,1),rim=new T.DirectionalLight(0x9db8ff,.5);
    key.position.set(-3,5,4.5);rim.position.set(3.2,2.6,-4);scene.add(sky,key,rim);
    const dayKey=new T.Color(0xfff6e6),nightKey=new T.Color(0xa9bdf0);
    const cool=chosen.sku==='C1';
    let yaw=.0,goal=.0,pitch=.1,raf=0,spin=null,t=parseFloat(getComputedStyle(root).getPropertyValue('--t'))||0;
    function light(v){
      t=v;const lit=Math.min(1,t*1.4);
      sky.intensity=2.1-1.5*t;key.intensity=2.3-1.2*t;key.color.copy(dayKey).lerp(nightKey,t*.55);rim.intensity=.25+1.1*t;
      model.setIllumination({intensity:.62*lit,warm:cool?.2:.5,lightIntensity:cool?1.1:1.5});
      for(const g of glows)g.visible=lit>.06;
      renderer.toneMappingExposure=1+.12*t;draw();
    }
    function layout(){
      const box=stage.getBoundingClientRect(),w=Math.max(1,Math.round(box.width)),h=Math.max(1,Math.round(box.height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(w,h,false);camera.aspect=w/h;
      /* stand the model exactly where the photograph stands: same height, same floor, same centre */
      const s=shape[chosen.sku],photo=lamp.getBoundingClientRect(),tall=photo.height/s.z,scale=tall/2.6;
      const base=photo.bottom-box.top-photo.height*parseFloat(s.dy)/100;                 // where the cut-out's foot meets the floor
      const cx=photo.left+photo.width/2-box.left-photo.width*parseFloat(s.dx)/100;
      const d=h/(2*Math.tan(camera.fov*Math.PI/360)*scale),cy=(h/2-base)/scale+2.6*0,ox=-(cx-w/2)/scale;
      camera.position.set(ox,-cy+Math.sin(pitch)*d,Math.cos(pitch)*d);camera.lookAt(ox,-cy,0);camera.updateProjectionMatrix();
      draw();
    }
    function draw(){if(raf)return;raf=requestAnimationFrame(frame)}
    function frame(now){
      raf=0;
      if(spin){const k=Math.min(1,(now-spin.t0)/spin.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;goal=spin.from+spin.by*e;yaw=goal;if(k>=1)spin=null}
      else yaw+=(goal-yaw)*.18;
      pivot.rotation.y=front+yaw;renderer.render(scene,camera);
      if(spin||Math.abs(goal-yaw)>.0008)draw();
    }
    new ResizeObserver(layout).observe(stage);
    lightListeners.push(light);light(t);layout();
    return {
      turn(deg){spin=null;goal+=deg*Math.PI/180;draw()},
      once(){if(reduced){goal+=Math.PI/5;draw();return}spin={t0:performance.now(),from:goal,by:Math.PI*2,ms:2600};draw()},
      rest(){spin=null;goal=Math.round(goal/(Math.PI*2))*Math.PI*2;draw()},
      layout
    };
  }
  async function show3d(on,flourish){
    if(on){await load3d();if(!view)return false;view.layout()}
    active=on&&!!view;stage.classList.toggle('is-3d',active);turnLabel(active);
    if(active&&flourish)view.once();
    if(!active&&view)view.rest();
    return active;
  }
  turn.onclick=()=>show3d(!active,true);
  let gesture=null,queued=0;
  stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,live:false}});
  stage.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    const d=e.clientX-gesture.x;
    if(!gesture.live){
      if(Math.abs(d)<8||Math.abs(d)<=Math.abs(e.clientY-gesture.y))return;
      gesture.live=true;try{stage.setPointerCapture(e.pointerId)}catch{}
      if(!active)show3d(true,false).then(ok=>{if(ok&&queued)view.turn(queued);queued=0});
    }
    gesture.x=e.clientX;gesture.y=e.clientY;
    if(active&&view)view.turn(d*.5);else queued+=d*.5;
  });
  for(const type of ['pointerup','pointercancel'])stage.addEventListener(type,()=>{gesture=null});
  stage.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const by=e.key==='ArrowRight'?20:-20;
    if(active&&view)view.turn(by);else show3d(true,false).then(ok=>{if(ok)view.turn(by)});
  });
  if(!reduced&&'requestIdleCallback' in window)window.addEventListener('load',()=>requestIdleCallback(()=>load3d(),{timeout:4000}),{once:true});

  /* a sentence about the piece, and the plain facts */
  const statement=node('section','statement');statement.id='details';
  const facts=node('dl','facts');
  for(const [k,v] of [['construction','printedShell'],['power','battery']]){const r=node('div');r.append(localized(node('dt'),words(k)),localized(node('dd'),words(v)));facts.append(r)}
  const pr=node('div'),pv=node('dd');pv.textContent='HK$'+chosen.price;pr.append(localized(node('dt'),words('priceLabel')),pv);facts.append(pr);
  statement.append(localized(node('p','say'),chosen.detail),facts);main.append(statement);

  /* the original six-sided carton, standing in the same room */
  const carton=node('section','carton');carton.id='packaging';
  const fig=node('figure');
  const cats=chosen.sku==='C1'||chosen.sku==='C2'?[chosen.sku]:['C1','C2'];
  for(const c of cats)fig.append(image('assets/packaging/isolated-'+c+'.webp',plain(words('foldedCarton')),true));
  const wordsBox=node('div','words');
  wordsBox.append(localized(node('h2'),cats.length>1?words('cartons'):words('foldedCarton')),localized(node('p'),words('cartonBody')),localized(node('p','note'),words('cartonCaption')));
  carton.append(fig,wordsBox);main.append(carton);

  /* the other four, still standing on the floor */
  const others=node('nav','others');others.setAttribute('aria-label',plain(words('others')));
  const list=node('ul');
  for(const p of pieces){
    if(p===chosen)continue;
    const li=node('li'),a=node('a');a.href=url('product.html',p.sku);
    const mini=node('span','mini'),hold=fit(node('span'),p);hold.append(...pair(p,'',true));mini.append(hold);
    const b=localized(node('b'),p.name),i=node('i');i.textContent='HK$'+p.price;
    a.append(mini,b,i);li.append(a);list.append(li);
  }
  others.append(localized(node('h2'),words('others')),list);main.append(others);
  if(location.hash==='#packaging')requestAnimationFrame(()=>carton.scrollIntoView());
})();
