(() => {
  const canvas = document.getElementById('storeCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const TILE = 40, COLS = 12, ROWS = 14;
  const products = [
    {name:'Garden produce', emoji:'🥕', color:'#77a85d', price:3, sale:8},
    {name:'Fresh bread', emoji:'🥖', color:'#d69a52', price:4, sale:10},
    {name:'Dairy & eggs', emoji:'🥛', color:'#e9d88a', price:5, sale:12},
    {name:'Sweet treats', emoji:'🍯', color:'#d78368', price:6, sale:15},
    {name:'Pantry staples', emoji:'🥫', color:'#7394a0', price:5, sale:13}
  ];
  const shelves = [
    {x:3,y:3,type:0},{x:6,y:3,type:1},{x:9,y:3,type:2},
    {x:3,y:6,type:3},{x:6,y:6,type:4},{x:9,y:6,type:0},
    {x:3,y:8,type:1},{x:6,y:8,type:2}
  ].map((s,i)=>({...s,stock:[5,6,4,5,4,5,4,5][i],capacity:10}));
  const game = {
    cash:120, day:1, minutes:480, served:0, inventory:[8,8,8,8,8], level:{space:0,sign:0,baskets:0},
    player:{x:6.15,y:10.65,face:'up',walk:0}, shoppers:[], keys:{}, held:{}, particles:[], elapsed:0, spawn:5, modal:'', toastTimer:0, selected:null, lastPay:0, audio:false
  };
  const upgrades = [
    {id:'space',name:'Room to restock',desc:'Add 4 spots to every shelf. More goods, more happy shoppers.',icon:'▥',base:110,apply(){shelves.forEach(s=>s.capacity+=4)}} ,
    {id:'sign',name:'A brighter sign',desc:'Bring more neighbors through the door a little faster.',icon:'✦',base:145,apply(){game.spawn=Math.max(4,game.spawn-.8)}},
    {id:'baskets',name:'Baskets for everyone',desc:'A little extra in every shopper’s basket (+20% sales).',icon:'🧺',base:190,apply(){}}
  ];
  const tileAt = (x,y) => ({x:Math.floor(x),y:Math.floor(y)});
  function solid(x,y){
    if(x<1||x>10||y<1||y>12)return true;
    return shelves.some(s=>s.x===x&&s.y===y) || (x===9&&y===10) || (x===2&&y===10);
  }
  function resize(){
    const box=document.getElementById('canvasWrap').getBoundingClientRect();
    if(!box.width||!box.height)return;
    const scale=Math.min(box.width/(COLS*TILE),box.height/(ROWS*TILE));
    const w=Math.floor(COLS*TILE*scale),h=Math.floor(ROWS*TILE*scale),dpr=Math.min(devicePixelRatio||1,2);
    canvas.style.width=w+'px';canvas.style.height=h+'px';canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/(COLS*TILE),0,0,canvas.height/(ROWS*TILE),0,0);
  }
  new ResizeObserver(resize).observe(document.getElementById('canvasWrap')); window.addEventListener('resize',resize);
  const roundRect=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
  function drawFloor(){
    ctx.fillStyle='#f1e9d7';ctx.fillRect(0,0,480,560);
    for(let y=0;y<14;y++)for(let x=0;x<12;x++){
      const inStore=x>=1&&x<=10&&y>=1&&y<=12;
      ctx.fillStyle=inStore?((x+y)%2?'#f6efdE':'#f2ead9'):'#dfe6d7';ctx.fillRect(x*40,y*40,40,40);
      if(inStore){ctx.strokeStyle='#eadfca';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x*40,y*40+39.5);ctx.lineTo(x*40+40,y*40+39.5);ctx.stroke()}
    }
    // Soft perimeter and cheerful entry mat
    ctx.fillStyle='#719078';ctx.fillRect(40,40,400,8);ctx.fillRect(40,40,8,480);ctx.fillRect(432,40,8,480);ctx.fillRect(40,512,180,8);ctx.fillRect(260,512,180,8);
    ctx.fillStyle='#d9cba9';roundRect(ctx,220,500,40,29,5);ctx.fill();ctx.fillStyle='#a89976';ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.fillText('WELCOME',240,516);
    ctx.fillStyle='#446c50';ctx.font='bold 7px sans-serif';ctx.fillText('LITTLE MARKET',240,33);
    ctx.fillStyle='#b9c6ae';ctx.beginPath();ctx.arc(53,55,4,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(427,55,4,0,Math.PI*2);ctx.fill();
    // leafy wall decorations
    for(const [x,y] of [[2,1],[9,1],[1,11],[10,11]]){ctx.fillStyle='#8fab7c';ctx.beginPath();ctx.arc(x*40+20,y*40+18,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#dae4d1';ctx.beginPath();ctx.arc(x*40+18,y*40+16,2,0,Math.PI*2);ctx.fill()}
  }
  function drawShelf(s,i){
    const x=s.x*40,y=s.y*40,p=products[s.type];
    ctx.fillStyle='#00000018';roundRect(ctx,x+2,y+4,36,37,5);ctx.fill();
    ctx.fillStyle='#b18555';roundRect(ctx,x+1,y+1,38,36,5);ctx.fill();
    ctx.fillStyle='#e6c78d';roundRect(ctx,x+4,y+3,32,28,3);ctx.fill();
    ctx.fillStyle='#8a6544';ctx.fillRect(x+4,y+31,32,4);
    // tidy product groupings on shelf
    const count=Math.max(0,Math.ceil(s.stock/2));
    for(let n=0;n<Math.min(count,5);n++){
      const px=x+7+(n%3)*9,py=y+7+Math.floor(n/3)*11;
      ctx.fillStyle=p.color;roundRect(ctx,px,py,7,9,2);ctx.fill();
      ctx.fillStyle='#ffffff74';ctx.fillRect(px+1,py+2,2,3);
      if(s.type===0){ctx.fillStyle='#527b43';ctx.beginPath();ctx.arc(px+3.5,py-1,2,0,Math.PI*2);ctx.fill()}
    }
    // stock meter
    ctx.fillStyle='#493d2d28';roundRect(ctx,x+6,y+38,28,3,2);ctx.fill();
    ctx.fillStyle=s.stock<=2?'#df826a':s.stock<=4?'#e4b65d':'#78a878';roundRect(ctx,x+6,y+38,28*(s.stock/s.capacity),3,2);ctx.fill();
    ctx.fillStyle='#6f604e';ctx.font='bold 6px sans-serif';ctx.textAlign='center';ctx.fillText(p.name.toUpperCase(),x+20,y-3);
  }
  function drawFixtures(){
    // backroom delivery crate
    ctx.fillStyle='#00000018';roundRect(ctx,82,404,39,36,5);ctx.fill();ctx.fillStyle='#bd8856';roundRect(ctx,81,400,38,34,5);ctx.fill();ctx.strokeStyle='#e0b27b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(85,408);ctx.lineTo(115,426);ctx.moveTo(115,408);ctx.lineTo(85,426);ctx.stroke();ctx.fillStyle='#fff7df';roundRect(ctx,86,402,28,10,3);ctx.fill();ctx.fillStyle='#806647';ctx.font='bold 6px sans-serif';ctx.textAlign='center';ctx.fillText('DELIVERY',100,409);
    // Checkout counter and screen
    ctx.fillStyle='#00000018';roundRect(ctx,362,404,39,39,6);ctx.fill();ctx.fillStyle='#8e7155';roundRect(ctx,361,399,39,38,6);ctx.fillStyle='#c29c71';roundRect(ctx,364,402,33,29,4);ctx.fillStyle='#e6eee0';roundRect(ctx,369,406,14,10,2);ctx.fill();ctx.fillStyle='#517857';ctx.fillRect(371,408,9,2);ctx.fillStyle='#5c4736';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('CHECKOUT',380,448);
    // produce basket stand
    ctx.fillStyle='#d6e0cc';roundRect(ctx,66,460,58,26,6);ctx.fill();ctx.fillStyle='#729763';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(75+i*10,471+(i%2)*4,5,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#fff';ctx.font='bold 6px sans-serif';ctx.textAlign='center';ctx.fillText('FRESH PICKS',95,493);
    // door panes
    ctx.fillStyle='#d5e3d8';ctx.fillRect(222,521,36,6);ctx.fillStyle='#f5d885';ctx.fillRect(238,522,3,4);
    // welcome easel
    ctx.fillStyle='#c08c59';roundRect(ctx,331,460,46,34,4);ctx.fill();ctx.fillStyle='#fff7e8';roundRect(ctx,334,463,40,27,3);ctx.fill();ctx.fillStyle='#67906b';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('FRESH',354,473);ctx.fillText('TODAY!',354,482);ctx.strokeStyle='#906641';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(338,494);ctx.lineTo(334,506);ctx.moveTo(371,494);ctx.lineTo(375,506);ctx.stroke();
  }
  function drawShopper(s){
    const x=s.x*TILE,y=s.y*TILE,bob=Math.sin(game.elapsed*8+s.phase)*1.3;
    ctx.fillStyle='#0000001d';ctx.beginPath();ctx.ellipse(x,y+7,8,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=s.color;roundRect(ctx,x-6,y-5+bob,12,13,4);ctx.fill();
    ctx.fillStyle=s.skin;ctx.beginPath();ctx.arc(x,y-8+bob,5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=s.hair;ctx.beginPath();ctx.arc(x,y-10+bob,5,Math.PI,Math.PI*2);ctx.fill();
    ctx.fillStyle='#34453b';ctx.fillRect(x-2,y-8+bob,1,1);ctx.fillRect(x+2,y-8+bob,1,1);
    if(s.state==='browse'){
      ctx.fillStyle='#fff7e7';roundRect(ctx,x+6,y-5+bob,8,10,3);ctx.fill();ctx.fillStyle='#dca354';ctx.fillRect(x+8,y-3+bob,4,2);
    }
    if(s.state==='queue'){
      ctx.fillStyle='#fffdf6';ctx.beginPath();ctx.arc(x+10,y-14+bob,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#58936a';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText('…',x+10,y-11+bob);
    }
  }
  function drawPlayer(){
    const p=game.player,x=p.x*TILE,y=p.y*TILE,bob=Math.sin(p.walk)*1.3;
    ctx.fillStyle='#00000025';ctx.beginPath();ctx.ellipse(x,y+8,9,4,0,0,Math.PI*2);ctx.fill();
    // legs
    ctx.fillStyle='#465b7c';roundRect(ctx,x-5,y+1+bob,4,8,2);ctx.fill();roundRect(ctx,x+1,y+1-bob,4,8,2);ctx.fill();
    ctx.fillStyle='#df886c';roundRect(ctx,x-7,y-7+bob,14,12,5);ctx.fill();
    ctx.fillStyle='#f4c9a2';ctx.beginPath();ctx.arc(x,y-10+bob,6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#513d37';ctx.beginPath();ctx.arc(x,y-12+bob,6,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(x-6,y-12+bob,3,5);
    ctx.fillStyle='#3f493e';ctx.fillRect(x-2,y-10+bob,1.4,1.4);ctx.fillRect(x+2,y-10+bob,1.4,1.4);
    ctx.fillStyle='#fff4db';ctx.beginPath();ctx.arc(x+8,y-4+bob,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d5ab54';ctx.beginPath();ctx.arc(x+8,y-4+bob,1.5,0,Math.PI*2);ctx.fill();
  }
  function draw(){
    ctx.clearRect(0,0,480,560);drawFloor();
    shelves.forEach(drawShelf);drawFixtures();
    // register shopper and shopper queue stand markers
    game.shoppers.forEach(drawShopper);drawPlayer();
    // help ring around nearby interactable
    const target=nearTarget();
    if(target){const x=target.x*TILE+20,y=target.y*TILE+20;ctx.strokeStyle='#fff6cc';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
    // animated sale sparkle
    game.particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(p.text,p.x*TILE,p.y*TILE-p.life*20);ctx.globalAlpha=1});
  }
  function nearTarget(){
    let best=null,dist=99;
    shelves.forEach(s=>{const d=Math.hypot(game.player.x-(s.x+.5),game.player.y-(s.y+.5));if(d<1.22&&d<dist){best={kind:'shelf',x:s.x,y:s.y,shelf:s};dist=d}});
    for(const t of [{kind:'stock',x:2,y:10},{kind:'register',x:9,y:10}]){const d=Math.hypot(game.player.x-(t.x+.5),game.player.y-(t.y+.5));if(d<1.35&&d<dist){best=t;dist=d}}
    return best;
  }
  function updateAction(){
    const t=nearTarget(), btn=$('interactText'),eyebrow=$('contextEyebrow'),copy=$('contextText');
    if(!t){btn.textContent='LOOK AROUND';eyebrow.textContent='STOREKEEPER TIP';copy.textContent=game.shoppers.some(s=>s.state==='queue')?'A shopper is ready at checkout — head to the counter!':'Keep your shelves full to welcome more shoppers.';return}
    if(t.kind==='shelf'){const s=t.shelf,p=products[s.type];btn.textContent=s.stock<Math.min(4,s.capacity)?'RESTOCK SHELF':'CHECK SHELF';eyebrow.textContent=p.emoji+' '+p.name.toUpperCase();copy.textContent=`${s.stock}/${s.capacity} on display · ${game.inventory[s.type]} in back stock`;}
    if(t.kind==='stock'){btn.textContent='SORT DELIVERY';eyebrow.textContent='BACKROOM DELIVERY';copy.textContent='New supplies arrive here. Buy stock from the Supplies tab.'}
    if(t.kind==='register'){const waiting=game.shoppers.filter(s=>s.state==='queue').length;btn.textContent=waiting?'CHECK OUT SHOPPER':'MIND THE TILL';eyebrow.textContent='FRONT CHECKOUT';copy.textContent=waiting?`${waiting} shopper${waiting===1?'':'s'} waiting with a basket full of goodies.`:'Your register is ready for the next happy shopper.'}
  }
  function toast(text){const el=$('toast');el.textContent=text;el.classList.add('show');game.toastTimer=2.1}
  function notice(text){const el=$('notice');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1800)}
  function updateHud(){
    $('cash').textContent='$'+Math.floor(game.cash).toLocaleString();$('served').textContent=game.served;
    const hh=Math.floor(game.minutes/60),mm=Math.floor(game.minutes%60);$('day').innerHTML=String(game.day).padStart(2,'0')+' <i>·</i> '+(hh>12?hh-12:hh)+':'+String(mm).padStart(2,'0')+' '+(hh>=12?'PM':'AM');
    $('supplyBadge').style.display=game.inventory.some((n)=>n<4)?'grid':'none';
  }
  function buyStock(type){const amount=8,cost=products[type].price*amount;if(game.cash<cost){notice('Not quite enough coins for that delivery.');return}game.cash-=cost;game.inventory[type]+=amount;updateHud();renderPanel('supplies');notice(`${products[type].emoji} ${amount} ${products[type].name.toLowerCase()} added to your back stock!`)}
  function doInteract(){
    const t=nearTarget();if(!t){toast('Walk up to a shelf or the checkout to interact.');return}
    if(t.kind==='shelf'){
      const s=t.shelf,p=products[s.type],n=Math.min(s.capacity-s.stock,game.inventory[s.type]);
      if(n<=0){toast(game.inventory[s.type]===0?'Out of stock! Order supplies from the Supplies tab.':'This shelf is already full.');return}
      s.stock+=n;game.inventory[s.type]-=n;toast(`${p.emoji} Shelf restocked with ${n} ${p.name.toLowerCase()}!`);updateAction();return;
    }
    if(t.kind==='stock'){toast('Open Supplies to order a fresh delivery.');return}
    if(t.kind==='register'){
      const shopper=game.shoppers.find(s=>s.state==='queue');if(!shopper){toast('No one in line just yet.');return}
      const shelf=shelves[shopper.shelf];const item=products[shelf.type];
      const sale=Math.round(item.sale*(1+game.level.baskets*.2));shelf.stock=Math.max(0,shelf.stock-1);game.cash+=sale;game.served++;shopper.state='leaving';shopper.target={x:6,y:12};shopper.path=pathTo(shopper.x,shopper.y,6,12);shopper.pathIndex=0;
      game.particles.push({x:8.8,y:9,life:1,text:`+$${sale}`,color:'#4f9b63'});toast(`Lovely! Sale completed · +$${sale}`);updateHud();checkGoals();updateAction();return;
    }
  }
  function pathTo(sx,sy,tx,ty){
    const start=tileAt(sx,sy),target={x:tx,y:ty},key=(p)=>p.x+','+p.y,q=[start],prev=new Map([[key(start),null]]);
    for(let i=0;i<q.length;i++){
      const a=q[i];if(a.x===tx&&a.y===ty)break;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:a.x+dx,y:a.y+dy},k=key(n);if(prev.has(k)||solid(n.x,n.y))continue;prev.set(k,key(a));q.push(n)}
    }
    let k=key(target);if(!prev.has(k))return[];const out=[];while(k!==key(start)){const [x,y]=k.split(',').map(Number);out.unshift({x:x+.5,y:y+.5});k=prev.get(k)}return out;
  }
  const palette=[['#799d79','#e9c19d','#6a5545'],['#6c91a5','#d9a486','#463b37'],['#c88772','#f0caa8','#865f43'],['#9c86a3','#d7a982','#514138'],['#d1a04e','#e9bd97','#4b3b31']];
  function spawnShopper(){
    if(game.shoppers.filter(s=>s.state!=='leaving').length>=4)return;
    const available=shelves.map((s,i)=>({s,i})).filter(({s})=>s.stock>0);
    if(!available.length){toast('Shoppers are waiting for full shelves!');return}
    const {s,i}=available[Math.floor(Math.random()*available.length)],colors=palette[Math.floor(Math.random()*palette.length)];
    const target={x:s.x,y:s.y+1};
    const customer={x:6.5,y:12.45,state:'walking',shelf:i,target,path:pathTo(6,12,target.x,target.y),pathIndex:0,wait:0,phase:Math.random()*8,color:colors[0],skin:colors[1],hair:colors[2]};
    game.shoppers.push(customer);
  }
  function moveAlong(entity,dt,speed){
    if(!entity.path||entity.pathIndex>=entity.path.length)return true;
    const t=entity.path[entity.pathIndex],dx=t.x-entity.x,dy=t.y-entity.y,d=Math.hypot(dx,dy),step=speed*dt;
    if(d<step+.02){entity.x=t.x;entity.y=t.y;entity.pathIndex++}else{entity.x+=dx/d*step;entity.y+=dy/d*step}
    return entity.pathIndex>=entity.path.length;
  }
  function updateShoppers(dt){
    game.shoppers.forEach(s=>{
      if(s.state==='walking'&&moveAlong(s,dt,1.45)){s.state='browse';s.wait=2.6+Math.random()*2}
      else if(s.state==='browse'){s.wait-=dt;if(s.wait<=0){const queue=game.shoppers.filter(c=>c.state==='queue'||c.state==='toqueue').length;const slot=Math.min(queue,2);const t=[{x:8,y:9},{x:7,y:9},{x:6,y:9}][slot];s.target=t;s.path=pathTo(s.x,s.y,t.x,t.y);s.pathIndex=0;s.state='toqueue'}}
      else if(s.state==='toqueue'&&moveAlong(s,dt,1.5)){s.state='queue';s.wait=0}
      else if(s.state==='leaving'&&moveAlong(s,dt,1.8)){s.remove=true}
    });
    game.shoppers=game.shoppers.filter(s=>!s.remove);
  }
  function movePlayer(dt){
    let dx=0,dy=0;const k=game.keys;
    if(k.ArrowLeft||k.a||game.held.left)dx--;if(k.ArrowRight||k.d||game.held.right)dx++;
    if(k.ArrowUp||k.w||game.held.up)dy--;if(k.ArrowDown||k.s||game.held.down)dy++;
    if(!dx&&!dy)return;const len=Math.hypot(dx,dy);dx/=len;dy/=len;const p=game.player,speed=3.05;
    p.face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');p.walk+=dt*12;
    const nx=p.x+dx*speed*dt,ny=p.y+dy*speed*dt;
    if(!solid(Math.floor(nx+.22),Math.floor(p.y+.22))&&!solid(Math.floor(nx-.22),Math.floor(p.y+.22))&&!solid(Math.floor(nx+.22),Math.floor(p.y-.22))&&!solid(Math.floor(nx-.22),Math.floor(p.y-.22)))p.x=nx;
    if(!solid(Math.floor(p.x+.22),Math.floor(ny+.22))&&!solid(Math.floor(p.x-.22),Math.floor(ny+.22))&&!solid(Math.floor(p.x+.22),Math.floor(ny-.22))&&!solid(Math.floor(p.x-.22),Math.floor(ny-.22)))p.y=ny;
  }
  function update(dt){
    game.elapsed+=dt;game.minutes+=dt*1.7;
    if(game.minutes>=1080){game.minutes=480;game.day++;notice(`Day ${game.day}! The little market is open again.`)}
    game.spawn-=dt;if(game.spawn<=0){spawnShopper();game.spawn=6+Math.random()*4-game.level.sign*.8}
    movePlayer(dt);updateShoppers(dt);game.particles.forEach(p=>p.life-=dt);game.particles=game.particles.filter(p=>p.life>0);
    if(game.toastTimer>0&&(game.toastTimer-=dt)<=0)$('toast').classList.remove('show');
    updateAction();updateHud();
  }
  function loop(now){const dt=Math.min((now-(loop.last||now))/1000,.05);loop.last=now;update(dt);draw();requestAnimationFrame(loop)}
  function renderPanel(panel){
    game.modal=panel;const title=$('modalTitle'),kicker=$('modalKicker'),content=$('modalContent');content.innerHTML='';
    if(panel==='supplies'){
      kicker.textContent='FRESH STOCK, HAPPY SHOPPERS';title.textContent='Order supplies';
      content.innerHTML='<p class="modal-intro">A delivery of 8 units goes straight to your back stock. Restock shelves in person to keep the aisles looking lovely.</p><div class="product-list">'+products.map((p,i)=>`<div class="product-row"><div class="product-emoji">${p.emoji}</div><div class="product-info"><strong>${p.name}</strong><small>Back stock: ${game.inventory[i]} · ${p.sale}¢ sale value</small></div><button class="buy-btn" data-buy="${i}" ${game.cash<p.price*8?'disabled':''}>＋ 8 &nbsp; $${p.price*8}</button></div>`).join('')+'</div>';
      content.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buyStock(+b.dataset.buy));
    }else if(panel==='upgrades'){
      kicker.textContent='GROW YOUR LITTLE MARKET';title.textContent='Store upgrades';
      content.innerHTML='<p class="modal-intro">Put your hard-earned coins back into the shop. A few thoughtful upgrades go a long way.</p><div class="upgrade-list">'+upgrades.map(u=>{const lv=game.level[u.id],cost=u.base*(lv+1);return `<div class="upgrade-row"><div class="upgrade-icon">${u.icon}</div><div class="upgrade-info"><strong>${u.name} ${lv?`<span style="color:#8da17f">· LV ${lv}</span>`:''}</strong><small>${u.desc}</small></div><button class="buy-btn" data-upgrade="${u.id}" ${game.cash<cost?'disabled':''}>$${cost}</button></div>`}).join('')+'</div>';
      content.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>buyUpgrade(b.dataset.upgrade));
    }else if(panel==='goals'){
      kicker.textContent='YOUR FIRST STORE DAY';title.textContent='Today’s little goals';
      const goals=[{icon:'▥',name:'Keep the shelves full',desc:`Restock 3 shelves · ${Math.min(game.served,3)}/3`,done:shelves.filter(s=>s.stock>=5).length>=3},{icon:'♡',name:'Make someone’s day',desc:`Serve 3 happy shoppers · ${Math.min(game.served,3)}/3`,done:game.served>=3},{icon:'✦',name:'Grow your market',desc:'Buy your first store upgrade',done:Object.values(game.level).some(x=>x>0)}];
      content.innerHTML='<p class="modal-intro">A few small steps to turn this corner shop into the neighborhood favorite.</p><div class="goal-list">'+goals.map(g=>`<div class="goal-row"><div class="goal-mark">${g.done?'✓':g.icon}</div><div><strong>${g.name}</strong><small>${g.desc}${g.done?' · Lovely work!':''}</small></div></div>`).join('')+'</div><div class="modal-intro" style="margin:14px 2px 0">Daily sales: <b>$${game.served===0?0:game.served*10}+</b> &nbsp; · &nbsp; Store day ${game.day}</div>';
    }
    $('modalBackdrop').hidden=false;
  }
  function buyUpgrade(id){const u=upgrades.find(v=>v.id===id),cost=u.base*(game.level[id]+1);if(game.cash<cost){notice('Save a few more coins for that upgrade!');return}game.cash-=cost;game.level[id]++;u.apply();updateHud();renderPanel('upgrades');notice(`${u.name} upgraded! Your store is growing.`)}
  function checkGoals(){if(game.served===3)notice('Goal complete: 3 happy shoppers! Keep it up!')}
  document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();game.keys[e.key]=true;if(e.key==='e'||e.key==='E'||e.key===' '){if(!game.modal)doInteract()}if(e.key==='Escape')$('modalBackdrop').hidden=true});
  document.addEventListener('keyup',e=>game.keys[e.key]=false);
  document.querySelectorAll('.pad').forEach(b=>{const d=b.dataset.dir;const on=e=>{e.preventDefault();game.held[d]=true};const off=e=>{e.preventDefault();game.held[d]=false};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off))});
  $('interactBtn').onclick=doInteract;
  document.querySelectorAll('.nav-button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-button').forEach(n=>n.classList.toggle('active',n===b));if(b.dataset.panel==='store')$('modalBackdrop').hidden=true;else renderPanel(b.dataset.panel)});
  $('modalClose').onclick=()=>{$('modalBackdrop').hidden=true;document.querySelectorAll('.nav-button').forEach(n=>n.classList.toggle('active',n.dataset.panel==='store'))};
  $('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))$('modalClose').click()});
  $('soundBtn').onclick=()=>{game.audio=!game.audio;$('soundBtn').textContent=game.audio?'♫':'♪';toast(game.audio?'Chirpy shop sounds on!':'Shop sounds off')};
  updateHud();resize();requestAnimationFrame(loop);
})();
