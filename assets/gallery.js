(() => {
  'use strict';
  const pieces = [
    {sku:'A1',name:{en:'Herald',zh:'報喜',ja:'知らせ',ko:'기쁜 소식'},kind:{en:'Single angel',zh:'單天使',ja:'ひとつの天使',ko:'싱글 엔젤'},price:168,poem:{en:'An amber halo above a pair of ivory wings.',zh:'一圈琥珀色光環，懸在象牙白雙翼之上。',ja:'象牙色の翼の上に、琥珀の光輪。',ko:'상아빛 날개 위에 호박빛 후광이 놓입니다.'},detail:{en:'Two wings frame the open diamond shell. Warm light rises from the gold-coloured foot and picks out the edges of the lattice.',zh:'雙翼輕輕展開。暖光從底環向上透出，沿着菱格的細邊勾出燈身。',ja:'二枚の翼が菱格子の殻を包みます。金色の足元から暖かな光が立ち上がり、細い格子の輪郭を照らします。',ko:'두 날개가 열린 다이아몬드 셸을 감쌉니다. 금빛 받침의 따뜻한 빛이 격자의 가장자리를 따라 올라옵니다。'}},
    {sku:'A2',name:{en:'Companions',zh:'同行',ja:'ふたり',ko:'동행자들'},kind:{en:'Angel pair',zh:'雙天使',ja:'ふたりの天使',ko:'두 천사'},price:268,poem:{en:'Two halos, one quiet place to stand.',zh:'一高一矮，兩圈光環，並肩而立。',ja:'ふたつの光輪、ひとつの静かな場所。',ko:'두 개의 후광이 하나의 고요한 자리에 섭니다.'},detail:{en:'Two openwork angels share one dark oval base. Turn the pair to see the space between the wings and the difference in their silhouettes.',zh:'一高一矮的天使站在同一個深色橢圓底座上。轉到側面，兩雙翼之間留有空隙。',ja:'大小の異なる二体の天使が、ひとつの濃色オーバル台座に立ちます。翼の間に生まれる余白と、輪郭の違いを回してご覧ください。',ko:'크고 작은 두 천사가 하나의 어두운 타원형 받침을 나눠 씁니다. 날개 사이의 여백과 서로 다른 실루엣을 돌려 살펴보세요.'}},
    {sku:'C1',name:{en:'Stillness',zh:'靜坐',ja:'静けさ',ko:'고요'},kind:{en:'Lattice cat',zh:'菱格貓',ja:'菱格子の猫',ko:'격자 고양이'},price:148,poem:{en:'A pointed ear, a curled tail, a little pool of light.',zh:'尖耳、圓爪，尾巴沿着背脊彎起。',ja:'尖った耳、巻いた尾、ひとしずくの光。',ko:'뾰족한 귀, 말린 꼬리, 작은 빛의 웅덩이.'},detail:{en:'A diamond lattice follows the seated cat from its rounded paws to its pointed ears. From behind, a solid curved tail interrupts the pattern.',zh:'菱格沿着坐貓的身形收窄，延伸至尖耳下方。轉到背面，一條彎尾沿背脊向上，和鏤空的身軀形成對比。',ja:'丸い足先から尖った耳まで、菱格子が座る猫の輪郭をなぞります。背面では、しっかりした曲線の尾が格子にアクセントを添えます。',ko:'둥근 발부터 뾰족한 귀까지 다이아몬드 격자가 앉은 고양이의 윤곽을 따릅니다. 뒤에서는 단단한 곡선 꼬리가 패턴을 가릅니다.'}},
    {sku:'C2',name:{en:'Glance',zh:'回眸',ja:'振り返り',ko:'눈길'},kind:{en:'Turning cat',zh:'側身貓',ja:'振り返る猫',ko:'돌아보는 고양이'},price:158,poem:{en:'A glance over one shoulder.',zh:'坐下，回頭望一眼。',ja:'肩越しに、ふと振り返る。',ko:'어깨 너머로 살짝 돌아보는 시선.'},detail:{en:'The head turns back over one shoulder. Light slips through irregular openings and across the curved back above a round dark base.',zh:'貓兒側身回望，大小不一的鏤孔沿着背部的弧線排列。燈光穿過孔隙，落在深色圓底座上。',ja:'頭を肩越しに振り返る姿。大小の異なる孔を光が抜け、濃色の丸い台座の上で曲線の背をなぞります。',ko:'고양이는 한쪽 어깨 너머로 고개를 돌립니다. 불규칙한 구멍 사이로 빛이 새어 나와 둥근 어두운 받침 위 곡선을 스칩니다.'}},
    {sku:'S1',name:{en:'First Snow',zh:'初雪',ja:'初雪',ko:'첫눈'},kind:{en:'Snowman',zh:'雪人',ja:'雪だるま',ko:'눈사람'},price:138,poem:{en:'A red top hat above three softly lit forms.',zh:'一頂紅禮帽，三節暖光。',ja:'三つの灯りを、赤いシルクハットが見守る。',ko:'세 겹의 은은한 빛 위에 빨간 모자가 놓입니다.'},detail:{en:'Curved vertical ribs form three snowballs. A green scarf sits between the head and body, with the red hat catching the light above.',zh:'三節圓身由一道道直紋組成，暖光從紋間透出。一條綠圍巾繞過頸項，上方是一頂紅色禮帽。',ja:'縦の曲線リブが三つの雪玉を形づくります。頭と胴の間には緑のマフラー、上には光を受ける赤い帽子。',ko:'휘어진 세로 리브가 세 개의 눈덩이를 이룹니다. 머리와 몸 사이에는 초록 목도리, 위에는 빛을 받는 빨간 모자가 있습니다.'}}
  ];
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, hero = $('#top'), viewer = $('#atelier-view');
  const LOCALES = ['en','zh','ja','ko','bi'];
  const LOCALE_META = {en:{label:'EN',html:'en'},zh:{label:'繁中',html:'zh-Hant-HK'},ja:{label:'日本語',html:'ja'},ko:{label:'한국어',html:'ko'},bi:{label:'中英',html:'zh-Hant-HK'}};
  const COPY = {
    en:{skip:'Skip to product details',navDetails:'Details',navPackaging:'Packaging',navVisit:'Visit',sections:'Sections',atelier:'Vorollumina Atelier',explore:'Explore this piece ↓',fallback:'Studio rendering',hint:'Swipe beside the piece to browse · Drag the piece to turn',studioVisual:'Studio visual',construction:'Construction',printedShell:'3D-printed shell',power:'Power',battery:'Built-in lithium battery',priceLabel:'Price',reserve:'Reserve this piece',openStudio:'Open 3D studio ↗',presentation:'Presentation',foldedCarton:'The folded carton',cartonBody:'The cats sit inside a blush-pink, six-sided paperboard carton. Its handle folds up from the top, and a long clear window shows the lamp inside.',cartonCaption:'Cat carton · rendering based on the original packaging',groupEnquiry:'Enquire about group orders →',accessoriesEyebrow:'Styling proposal',accessoriesTitle:'A small paper suite',accessoriesBody:'A separate navy hangtag on cord and a paper blessing card complete the presentation. They are styling proposals, not included product packaging.',accessoriesNote:'Accessory styling proposal · final materials and sizes to be confirmed',accessoriesAlt:'A navy corded hangtag beside a paper blessing card, styling proposal',campaignLink:'Open the campaign media →',filmLink:'Watch the short film →',market:'Market',marketTitle:'「尋香・拾味」 Christmas Market',saturday:'Saturday',dateSaturday:'5 December 2026',sunday:'Sunday',dateSunday:'6 December 2026',place:'Place',address:'康山浸信會\n1/F, Gain Yu Building, 104 Wharf Road, North Point, Hong Kong',gettingThere:'Getting there',directions:'MTR North Point Station, Exit A1. Walk along Java Road and Tong Shui Road to Wharf Road.',groupEnquiryShort:'Group enquiries',previous:'Previous piece',next:'Next piece',turnLeft:'Turn left',turnRight:'Turn right',fiveDesigns:'Five lamp designs',pause:'Pause',play:'Play'},
    zh:{skip:'跳至產品細節',navDetails:'細節',navPackaging:'包裝',navVisit:'市集',sections:'頁面章節',atelier:'流光工房',explore:'款式細節 ↓',fallback:'造型渲染圖',hint:'掃空位換款 · 拖住燈身旋轉',studioVisual:'造型棚拍示意',construction:'製作',printedShell:'3D 打印燈身',power:'供電',battery:'內置鋰電池',priceLabel:'售價',reserve:'預留這款',openStudio:'進入立體工坊 ↗',presentation:'禮盒',foldedCarton:'六角紙盒',cartonBody:'貓燈的淡粉紅六角紙盒，頂部摺出紙提手。正面的長透明窗一直延伸到兩邊斜面，可以望見燈身和底座。',cartonCaption:'貓燈原裝紙盒・按實物重建',groupEnquiry:'查詢團體訂購 →',accessoriesEyebrow:'造型提案',accessoriesTitle:'一套紙品配搭',accessoriesBody:'獨立的深藍吊牌以繩子繫上，再配一張紙製祝福卡，完成整體呈現。兩者只屬造型提案，不代表隨燈附送的包裝。',accessoriesNote:'配件造型提案・物料及尺寸有待確認',accessoriesAlt:'深藍繩吊牌與紙製祝福卡的配搭提案',campaignLink:'查看 campaign 媒體 →',filmLink:'觀看短片 →',market:'市集',marketTitle:'「尋香・拾味」聖誕市集',saturday:'星期六',dateSaturday:'2026 年 12 月 5 日',sunday:'星期日',dateSunday:'2026 年 12 月 6 日',place:'地點',address:'康山浸信會\n北角和富道 104 號僑裕大廈 1 樓全層',gettingThere:'前往',directions:'港鐵北角站 A1 出口，經渣華道、糖水道轉入和富道。',groupEnquiryShort:'團體查詢',previous:'上一款',next:'下一款',turnLeft:'向左轉',turnRight:'向右轉',fiveDesigns:'五款燈雕',pause:'暫停',play:'輪播'},
    ja:{skip:'製品詳細へ',navDetails:'詳細',navPackaging:'パッケージ',navVisit:'会場',sections:'ページの章',atelier:'Vorollumina アトリエ',explore:'この作品を見る ↓',fallback:'スタジオレンダリング',hint:'空白をスワイプして作品を選択 · 本体をドラッグして回転',studioVisual:'スタジオビジュアル',construction:'構造',printedShell:'3Dプリントのシェル',power:'電源',battery:'内蔵リチウム電池',priceLabel:'価格',reserve:'注文デスクへ進む',openStudio:'3Dスタジオを開く ↗',presentation:'プレゼンテーション',foldedCarton:'折りたたみカートン',cartonBody:'猫のランプは、淡いピンクの六角形ペーパーボード箱に収まります。上部の持ち手を立て、長い透明窓からランプを眺められます。',cartonCaption:'猫のカートン・実物パッケージをもとにしたレンダリング',groupEnquiry:'グループ注文を問い合わせる →',accessoriesEyebrow:'スタイリング提案',accessoriesTitle:'小さな紙のしつらえ',accessoriesBody:'コードで結んだ独立したネイビーのハングタグと、紙の祝福カードで展示を仕上げます。商品パッケージへの同梱を示すものではないスタイリング提案です。',accessoriesNote:'アクセサリーのスタイリング提案・素材とサイズは要確認',accessoriesAlt:'ネイビーのコード付きハングタグと紙の祝福カードのスタイリング提案',campaignLink:'キャンペーンメディアを見る →',filmLink:'ショートフィルムを見る →',market:'マーケット',marketTitle:'「尋香・拾味」クリスマスマーケット',saturday:'土曜日',dateSaturday:'2026年12月5日',sunday:'日曜日',dateSunday:'2026年12月6日',place:'会場',address:'康山浸信會\n香港 北角 Wharf Road 104号 Gain Yu Building 1階',gettingThere:'アクセス',directions:'MTR北角駅A1出口から、Java RoadとTong Shui Roadを通ってWharf Roadへ。',groupEnquiryShort:'グループ相談',previous:'前の作品',next:'次の作品',turnLeft:'左に回す',turnRight:'右に回す',fiveDesigns:'5つの光の彫刻',pause:'一時停止',play:'再生'},
    ko:{skip:'제품 상세로 이동',navDetails:'상세',navPackaging:'패키징',navVisit:'마켓',sections:'페이지 섹션',atelier:'Vorollumina 아틀리에',explore:'이 작품 자세히 보기 ↓',fallback:'스튜디오 렌더링',hint:'빈 공간을 밀어 작품을 바꾸고 · 램프를 드래그해 회전하세요',studioVisual:'스튜디오 비주얼',construction:'제작',printedShell:'3D 프린트 셸',power:'전원',battery:'내장 리튬 배터리',priceLabel:'가격',reserve:'주문 데스크로 이동',openStudio:'3D 스튜디오 열기 ↗',presentation:'프레젠테이션',foldedCarton:'접이식 카톤',cartonBody:'고양이 램프는 연한 핑크색 육각 종이 상자에 담깁니다. 상단 손잡이를 세우고 긴 투명 창으로 램프를 볼 수 있습니다.',cartonCaption:'고양이 카톤 · 실제 패키지를 바탕으로 한 렌더링',groupEnquiry:'단체 주문 문의 →',accessoriesEyebrow:'스타일링 제안',accessoriesTitle:'작은 종이 세트',accessoriesBody:'끈으로 연결한 별도의 네이비 행택과 종이 축복 카드를 더해 프레젠테이션을 완성합니다. 제품 패키지에 포함된다는 뜻이 아닌 스타일링 제안입니다.',accessoriesNote:'액세서리 스타일링 제안 · 소재와 크기는 확인 예정',accessoriesAlt:'네이비 행택과 종이 축복 카드의 스타일링 제안',campaignLink:'캠페인 미디어 보기 →',filmLink:'짧은 영상 보기 →',market:'마켓',marketTitle:'「尋香・拾味」 크리스마스 마켓',saturday:'토요일',dateSaturday:'2026년 12월 5일',sunday:'일요일',dateSunday:'2026년 12월 6일',place:'장소',address:'康山浸信會\n홍콩 노스포인트 Wharf Road 104 Gain Yu Building 1층',gettingThere:'찾아오는 길',directions:'MTR 노스포인트역 A1 출구에서 Java Road와 Tong Shui Road를 지나 Wharf Road로 오세요.',groupEnquiryShort:'단체 문의',previous:'이전 작품',next:'다음 작품',turnLeft:'왼쪽 회전',turnRight:'오른쪽 회전',fiveDesigns:'다섯 가지 조명 조각',pause:'일시정지',play:'재생'}
  };
  COPY.bi=Object.keys(COPY.en).reduce((out,key)=>{const zh=COPY.zh[key]||COPY.en[key],en=COPY.en[key]||'';out[key]=zh===en?zh:zh+' · '+en;return out},{});
  const params = new URLSearchParams(location.search);
  const legacy = location.hash.match(/^#\/lamp\/([a-z]\d)/i);
  const firstSku = (params.get('sku') || legacy?.[1] || 'A1').toUpperCase();
  let idx = Math.max(0,pieces.findIndex(p=>p.sku===firstSku));
  let lang=LOCALES.includes(root.dataset.lang)?root.dataset.lang:'en';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!reduced.matches && !params.has('sku') && !legacy, timer, inView=true;
  let orbitDrag=false, touchStart=null, wheelDelta=0, wheelTime=0, lastWheelSwitch=0;
  const emit=(name,detail)=>window.dispatchEvent(new CustomEvent('atelier:'+name,{detail}));
  const getPiece=()=>pieces[idx];
  const L=(en,zh)=>lang==='en'?en:zh;
  const textFor=(value)=>{
    if(typeof value==='string')return value;
    if(lang==='bi'){const zh=value?.zh||value?.en||'',en=value?.en||'';return zh===en?zh:zh+' · '+en}
    return value?.[lang]||value?.en||'';
  };
  const langLabel=()=>LOCALE_META[lang].label;
  function applyCopy(){
    const copy=COPY[lang];
    for(const el of $$('[data-i18n]')){const key=el.dataset.i18n;if(copy[key]!=null)el.textContent=copy[key].replace(/\\n/g,'\n')}
    const current=$('[data-current-lang]');if(current)current.textContent=langLabel();
    const campaignImage=$('[data-campaign-image]');if(campaignImage)campaignImage.alt=copy.accessoriesAlt;
    for(const a of $$('[data-set-lang]')){a.setAttribute('aria-current',String(a.dataset.setLang===lang));a.setAttribute('aria-label',LOCALE_META[a.dataset.setLang].label)}
  }
  function field(key,value){for (const el of $$('[data-field="'+key+'"]')) el.textContent=value}
  function label(selector,en,zh){$(selector).setAttribute('aria-label',L(en,zh))}
  function updatePlayback(){
    const button=$('#playback');
    const copy=COPY[lang];button.textContent=playing?copy.pause:copy.play;
    button.setAttribute('aria-pressed',String(playing));
    button.setAttribute('aria-label',playing?copy.pause:copy.play);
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
      dest.searchParams.set('lang',lang==='bi'?'zh':lang);a.href=dest.href;
    }
    for(const a of $$('[data-campaign-link]')){const u=new URL('campaign.html',location.href);u.searchParams.set('lang',lang);a.href=u.href}
    for(const a of $$('[data-campaign-film-link]')){const u=new URL('campaign.html',location.href);u.searchParams.set('lang',lang);u.hash='film';a.href=u.href}
    for(const a of $$('[data-set-lang]')){
      const url=new URL(location.href);url.searchParams.set('sku',sku);url.searchParams.set('lang',a.dataset.setLang);
      a.href=url.href;a.setAttribute('aria-current',String(a.dataset.setLang===lang));
    }
  }
  function refresh(media,direction=0){
    const p=getPiece();
    root.dataset.sku=p.sku;root.dataset.lang=lang;root.lang=LOCALE_META[lang].html;
    for(const k of ['name','kind','poem','detail'])field(k,textFor(p[k]));
    for(const b of $$('[data-product-name]')){const piece=pieces.find(x=>x.sku===b.dataset.productName);if(piece)b.textContent=textFor(piece.name)}
    field('price','HK$'+p.price);field('sku',p.sku);
    $('#number').textContent=String(idx+1).padStart(2,'0');
    for(const b of $$('.names button')){
      const selected=b.dataset.sku===p.sku;b.setAttribute('aria-checked',String(selected));b.tabIndex=selected?0:-1;
    }
    if(media){
      const studio='assets/editorial/'+p.sku+'.webp';
      $('#editorial').src=studio;$('#parcel-image').src=p.sku==='C2'?'assets/packaging/hex-C2.webp?v=a9f202d28d':'assets/packaging/hex-C1.webp?v=63bdf06d68';
      $('#poster source').srcset=p.sku==='A1'?'assets/renders/hero-mobile.webp?v=4ba888319d':studio;
      $('#poster img').src=p.sku==='A1'?'assets/renders/hero-atelier.webp?v=4a54fe2934':studio;
      emit('sku',{sku:p.sku,direction});
    }
    $('#editorial').alt=textFor(p.name)+' · '+COPY[lang].studioVisual;
    $('#parcel-image').alt=textFor(p.name)+' · '+COPY[lang].cartonCaption;
    viewer.querySelector('canvas')?.setAttribute('aria-label',COPY[lang].hint);
    viewer.setAttribute('aria-label',COPY[lang].hint);
    label('#back',COPY[lang].previous,COPY[lang].previous);label('#forward',COPY[lang].next,COPY[lang].next);
    label('[data-turn="-30"]',COPY[lang].turnLeft,COPY[lang].turnLeft);label('[data-turn="30"]',COPY[lang].turnRight,COPY[lang].turnRight);
    label('.names',COPY[lang].fiveDesigns,COPY[lang].fiveDesigns);$('.mast nav').setAttribute('aria-label',COPY[lang].sections);
    document.title=textFor(p.name)+' · Vorollumina';
    applyCopy();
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
    a.closest('details')?.removeAttribute('open');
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
