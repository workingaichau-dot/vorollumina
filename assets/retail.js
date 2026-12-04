(() => {
  'use strict';
  const pieces = window.retailPieces;
  const query = new URLSearchParams(location.search);
  let stored;
  try { stored = localStorage.getItem('voro-lang'); } catch {}
  const langs = {en:'EN',zh:'繁中',bi:'中英',ja:'日本語',ko:'한국어'};
  const wanted = query.get('lang') || stored;
  const lang = Object.hasOwn(langs,wanted) ? wanted : 'en';
  const productPage = document.body.classList.contains('product');
  const oldSku = location.hash.match(/^#\/lamp\/([a-z]\d)/i)?.[1];
  const sku = (query.get('sku') || oldSku || 'A1').toUpperCase();
  const chosen = pieces.find(p => p.sku === sku) || pieces[0];
  const labels = {
    shop:['Collection','系列','コレクション','컬렉션'], bag:['Bag','購物車','バッグ','장바구니'],
    marketShort:['Market','市集','市集','마켓'],
    market:['Christmas market orders','聖誕市集落單','マーケット注文','마켓 주문'],
    add:['Add to bag','加入購物車','バッグに追加','장바구니에 담기'],
    added:['Added to bag','已加入購物車','バッグに追加しました','장바구니에 담았습니다'],
    full:['Bag quantity limit reached','已達數量上限','数量上限に達しました','수량 한도에 도달했습니다'],
    learn:['View piece','查看款式','作品を見る','제품 보기'],
    turn:['Rotate in 3D','旋轉燈身','3Dで回す','3D로 회전'],
    flat:['Studio view','棚拍視角','スタジオビュー','스튜디오 보기'],
    group:['Group orders','團體訂購','団体注文','단체 주문'],
    paper:['Paper & cord','祝福卡與吊牌','カードと紐','카드와 끈'],
    paperCopy:['A blessing card and a corded hangtag. Proposed finishing touches, available to discuss for group orders.','一張祝福卡，一枚繫繩吊牌。團體訂製可查詢呢套紙品配搭。','祝福のカードと紐付きタグ。団体注文向けのご提案です。','축복 카드와 끈 달린 태그. 단체 주문 시 상담 가능한 제안입니다.'],
    campaign:['Campaign','宣傳作品','キャンペーン','캠페인'],
    fallback:['3D unavailable on this browser.','呢個瀏覽器未能顯示 3D。','このブラウザでは3Dを表示できません。','이 브라우저에서 3D를 표시할 수 없습니다.'],
    price:['Price','售價','価格','가격']
  };
  function words(key) {
    if (labels[key]) { const [en,zh,ja,ko] = labels[key]; return {en,zh,ja,ko}; }
    return Object.fromEntries(['en','zh','ja','ko'].map(l => [l,window.retailCopy[l][key]]));
  }
  function node(tag, cls) { const el=document.createElement(tag); if(cls) el.className=cls; return el; }
  function localized(el, value) {
    if(typeof value === 'string'){el.textContent=value;return el}
    if(lang !== 'bi'){el.textContent=value[lang] || value.en;return el}
    for(const [key,cls] of [['zh','bi-primary'],['en','bi-secondary']]){
      const span=node('span',cls);span.lang=key==='zh'?'zh-Hant':key;span.textContent=value[key];el.append(span);
    }
    return el;
  }
  function url(page, sku) {
    const u=new URL(page,location.href);u.searchParams.set('lang',lang);if(sku)u.searchParams.set('sku',sku);return u.href;
  }
  function link(page, copy, cls, id) {const a=node('a',cls);a.href=url(page,id);return localized(a,copy)}
  function image(path, alt='', lazy=false) { const im=node('img');im.src=path;im.alt=alt;im.draggable=false;if(lazy) im.loading='lazy';return im }
  function name(p){return lang==='bi'?p.name.zh+' · '+p.name.en:p.name[lang]}
  const main=document.querySelector('main');
  const nav=document.querySelector('.shop-head nav'),foot=document.querySelector('.shop-foot');
  document.documentElement.lang=['zh','bi'].includes(lang)?'zh-Hant-HK':lang;
  document.documentElement.dataset.lang=lang; document.documentElement.dataset.sku=chosen.sku;
  document.querySelector('.brand').href=url('index.html');
  if (!productPage && (oldSku || ['#details','#packaging','#visit'].includes(location.hash))) {
    const dest=new URL(location.hash==='#visit'?url('market.html'):url('product.html',chosen.sku));if(location.hash==='#packaging')dest.hash='packaging';location.replace(dest.href);return;
  }
  const bag = link('basket.html',words('bag')); const count=node('span','bag-count'); bag.append(count);
  function updateCount(){const n=window.VoroCart?.count?.() || 0;count.textContent=n?' ('+n+')':''}
  const select=node('select'); select.setAttribute('aria-label','語言 · Language');
  for(const [key,label] of Object.entries(langs)){const o=node('option');o.value=key;o.textContent=label;o.selected=lang===key;select.append(o)}
  select.onchange=()=>{try{localStorage.setItem('voro-lang',select.value)}catch{}const u=new URL(location.href);u.searchParams.set('lang',select.value);location.assign(u)};
  nav.append(link('index.html',words('shop')),link('market.html',words('marketShort')),bag,select);
  const group=link('order.html',words('group'));group.href+='&mode=group';
  foot.append(link('market.html',words('market')),group,link('campaign.html',words('campaign')));
  window.addEventListener('pageshow',updateCount);window.addEventListener('storage',updateCount);updateCount();
  function lineup(rail){
    const map=node('nav','collection-list');map.setAttribute('aria-label',words('shop')[lang]||'系列');
    for(const p of pieces){const a=link('product.html',p.name,'',p.sku);a.dataset.sku=p.sku;map.append(a)} if(rail)main.after(map);else main.append(map);
    if(!rail) return;
    let index=pieces.indexOf(chosen);
    function mark(i){index=i;map.querySelectorAll('a').forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));const u=new URL(location.href);u.searchParams.set('sku',pieces[i].sku);history.replaceState(null,'',u);}
    function go(i,instant=false){i=Math.max(0,Math.min(pieces.length-1,i));rail.scrollTo({left:rail.children[i].offsetLeft + rail.children[i].offsetWidth/2 - rail.clientWidth/2,behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});mark(i)}
    go(index,true);
    const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&e.intersectionRatio>=.6)mark(pieces.findIndex(p=>p.sku===e.target.dataset.sku))},{root:rail,threshold:.6});
    [...rail.children].forEach(slide=>observer.observe(slide));
    let last=0,locked=false,dx=0;
    rail.addEventListener('wheel',e=>{
      if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
      e.preventDefault();const now=performance.now();if(now-last>195){locked=false;dx=0}last=now;
      if(!locked){dx+=e.deltaX*(e.deltaMode===1?16:1);if(Math.abs(dx)>=26){locked=true;go(index+Math.sign(dx))}}
    },{passive:false});
    rail.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}});
    let width=rail.clientWidth;new ResizeObserver(()=>{if(rail.clientWidth!==width){width=rail.clientWidth;go(index,true)}}).observe(rail);
  }
  if(!productPage){
    document.title=(words('shop')[lang]||'系列')+' · Vorollumina';const rail=node('div','collection-rail');rail.tabIndex=0;main.append(rail);
    for(const p of pieces){const slide=node('article','piece-slide');slide.dataset.sku=p.sku;const art=node('a','piece-art');art.href=url('product.html',p.sku);art.append(image('assets/cutouts/'+p.sku+'.webp',name(p),p!==chosen));
      const copy=node('div','piece-caption');const price=node('span','price');price.textContent='HK$'+p.price;
      copy.append(localized(node('h1'),p.name),localized(node('p'),p.poem),price,link('product.html',words('learn'),'shop-link',p.sku));slide.append(art,copy);rail.append(slide)}
    lineup(rail);return;
  }
  document.title=name(chosen)+' · Vorollumina';
  {
    // Search and link previews: describe the chosen piece, not the generic page.
    const site='https://workingaichau-dot.github.io/vorollumina/',seo=lang==='bi'?'zh':lang;
    const explicit=query.get('lang'),pageUrl=site+'product.html?sku='+chosen.sku+(explicit&&explicit!=='en'&&Object.hasOwn(langs,explicit)?'&lang='+explicit:'');
    const pick=v=>v[seo]||v.en,fullName=pick(chosen.name)+'・'+pick(chosen.kind),about=pick(chosen.poem)+' '+pick(chosen.detail);
    const head=(sel,attr,value)=>{const el=document.head.querySelector(sel);if(el)el.setAttribute(attr,value)};
    head('meta[name="description"]','content',about);head('link[rel="canonical"]','href',pageUrl);
    head('meta[property="og:title"]','content',fullName+' · Vorollumina 流光');head('meta[property="og:description"]','content',about);head('meta[property="og:url"]','content',pageUrl);
    for(const [code,key] of [['en','en'],['zh-Hant','zh'],['ja','ja'],['ko','ko'],['x-default','en']]){const alt=document.createElement('link');alt.rel='alternate';alt.hreflang=code;alt.href=site+'product.html?sku='+chosen.sku+(key==='en'?'':'&lang='+key);document.head.append(alt)}
    const data=document.createElement('script');data.type='application/ld+json';
    data.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:fullName,sku:chosen.sku,description:about,image:site+'assets/cutouts/'+chosen.sku+'.webp',url:pageUrl,brand:{'@type':'Brand',name:'Vorollumina 流光'},offers:{'@type':'Offer',price:chosen.price,priceCurrency:'HKD',url:pageUrl}});
    document.head.append(data);
  }
  const lead=node('section','product-lead'),fig=node('figure','object-stage'),copy=node('div','product-copy');
  const still=image('assets/cutouts/'+chosen.sku+'.webp',name(chosen));fig.append(still);
  const price=node('span','price');price.textContent='HK$'+chosen.price;
  const actions=node('div','shop-actions'),add=localized(node('button','button'),words('add')),orbit=localized(node('button','shop-link rotate'),words('turn'));
  const status=node('p','status');status.setAttribute('role','status');
  add.onclick=()=>{const before=window.VoroCart.count();window.VoroCart.add(chosen.sku,1);updateCount();status.replaceChildren();localized(status,words(window.VoroCart.count()>before?'added':'full'))};
  actions.append(add,orbit);copy.append(localized(node('h1'),chosen.name),localized(node('p'),chosen.detail),price,actions,status,localized(node('p','stock-detail'),words('printedShell')),localized(node('p','stock-detail'),words('battery')));lead.append(fig,copy);main.append(lead);
  let loading=false,ready=false,viewer;
  async function show3d(){
    if(loading)return;
    if(ready){const active=fig.classList.toggle('orbit-active');viewer.hidden=!active;orbit.replaceChildren();localized(orbit,words(active?'flat':'turn'));return}
    loading=true;orbit.disabled=true;
    try{
      for(const src of ['vendor/three.r180.iife.min.js','assets/models.js','assets/atelier-materials.js','assets/atelier-orbit.js']){
        await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.head.append(script)});
      }
      viewer=node('div');viewer.id='atelier-view';viewer.dataset.isolated='';fig.append(viewer);
      const view=window.VoroAtelierOrbit.init({container:viewer,sku:chosen.sku});if(!view)throw Error();ready=true;fig.classList.add('orbit-active');orbit.replaceChildren();localized(orbit,words('flat'));
      viewer.tabIndex=0;viewer.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();view.turn(e.key==='ArrowRight'?20:-20,'keyboard')}};
    }catch{viewer?.remove();status.replaceChildren();localized(status,words('fallback'))}
    finally{loading=false;orbit.disabled=false}
  }
  orbit.onclick=show3d;
  let gesture=null, queuedDegrees=0;
  still.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,active:false};
    still.setPointerCapture(e.pointerId);
  });
  still.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    const delta=e.clientX-gesture.x;
    if(!gesture.active){
      if(Math.abs(delta)<8 || Math.abs(delta)<=Math.abs(e.clientY-gesture.y))return;
      gesture.active=true;
      show3d().then(()=>{const v=window.VoroAtelierOrbit?.instance;if(v&&queuedDegrees)v.turn(queuedDegrees,'pointer');queuedDegrees=0});
    }
    gesture.x=e.clientX;gesture.y=e.clientY;
    if(ready)window.VoroAtelierOrbit.instance.turn(delta*.45,'pointer');else queuedDegrees+=delta*.45;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])still.addEventListener(type,()=>{gesture=null});
  const parcel=node('section','parcel-story');parcel.id='packaging';const parcelFig=node('figure');parcelFig.append(image('assets/packaging/isolated-'+(chosen.sku==='C2'?'C2':'C1')+'.webp',words('foldedCarton')[lang]||'六角紙盒',true));
  const parcelCopy=node('div');parcelCopy.append(localized(node('h2'),words('foldedCarton')),localized(node('p'),words('cartonBody')));parcel.append(parcelFig,parcelCopy);main.append(parcel);
  const paper=node('section','paper-story'),paperFig=node('figure','paper-still');paperFig.setAttribute('aria-hidden','true');const card=node('div','paper-card'),tag=node('div','paper-tag');card.append(image('assets/brand/logo-h-ivory.svg'));tag.append(image('assets/brand/symbol-night.svg'));paperFig.append(card,tag);const info=node('div');info.append(localized(node('h2'),words('paper')),localized(node('p'),words('paperCopy')),group.cloneNode(true));paper.append(paperFig,info);main.append(paper);
  lineup(null);
  if(location.hash==='#packaging')requestAnimationFrame(()=>parcel.scrollIntoView());
})();
