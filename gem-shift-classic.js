export function createPuzzle({ctx, effect, updateHud, finish, t}) {
  const columns=9, rows=6, size=74, left=67, top=18;
  const colors=[
    ['#75ffe4','#00cd8d','#008978'],
    ['#fff09a','#ffa32d','#be5d21'],
    ['#ffacd9','#ff478d','#ae286d'],
    ['#8fedff','#469cff','#4048bd'],
    ['#efc1ff','#a468ff','#6630bc']
  ];
  const shade=ctx.createLinearGradient(0,0,800,480);
  shade.addColorStop(0,'#143b39');
  shade.addColorStop(.5,'#091923');
  shade.addColorStop(1,'#26132c');
  let board, moves, score, seed, cursor, invalid, particles, busy, notice, lastGain;
  function nextGem() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * colors.length);
  }
  function reset() {
    seed=Math.floor(Date.now()/86400000);
    board=Array.from({length:columns},()=>Array.from({length:rows},nextGem));
    moves=20;
    score=busy=notice=invalid=lastGain=0;
    particles=[];
    cursor=null;
    ensureMove();
    updateHud(score,moves);
  }
  function cluster(x,y) {
    const color=board[x][y];
    const found=new Set([x*rows+y]);
    for(const index of found) {
      const cx=Math.floor(index/rows), cy=index%rows;
      for(const [a,b] of [[cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]]) {
        if(board[a]?.[b]===color) found.add(a*rows+b);
      }
    }
    return found;
  }
  function ensureMove() {
    if(!board.some((col,x)=>col.some((value,y)=>value===col[y+1] || value===board[x+1]?.[y]))) {
      board[1][0]=board[0][0];
    }
  }
  function choose(x,y) {
    if(busy || !moves || board[x]?.[y] === undefined) return;
    const found=cluster(x,y);
    if(found.size<2) {
      invalid=.72;
      effect('button');
      return;
    }
    invalid=0;
    for(const index of found) {
      const cx=Math.floor(index/rows), cy=index%rows;
      particles.push({x:left+(cx+.5)*size,y:top+(cy+.5)*size,gem:board[cx][cy]});
    }
    board=board.map((col,cx)=>{
      const kept=col.filter((_,cy)=>!found.has(cx*rows+cy));
      while(kept.length<rows) kept.unshift(nextGem());
      return kept;
    });
    ensureMove();
    busy=.2;
    notice=.6;
    lastGain=10*found.size**2;
    score+=lastGain;
    moves--;
    updateHud(score,moves);
    effect('collect');
  }
  function update(dt) {
    busy=Math.max(0,busy-dt);
    notice=Math.max(0,notice-dt);
    invalid=Math.max(0,invalid-dt);
    if(!busy) particles=[];
    if(!moves && !notice) finish();
  }
  function gem(x,y,index) {
    const [shine,base,dark]=colors[index];
    const sides=[6,4,8,5,3][index];
    const shape=[];
    for(let i=0;i<sides;i++) {
      const angle=i*2*Math.PI/sides-Math.PI/2;
      shape.push([Math.cos(angle)*29,Math.sin(angle)*29]);
    }
    function fill(color,points) {
      ctx.fillStyle=color;
      ctx.beginPath();
      for(const [a,b] of points) ctx.lineTo(x+a,y+b);
      ctx.closePath();
      ctx.fill();
    }
    fill(dark,shape.map(([a,b])=>[a,b+4]));
    for(let i=0;i<sides;i++) {
      const part=shape[i];
      fill(part[1]>5?dark:part[0]<-8?shine:base,[part,shape[(i+1)%sides],[0,0]]);
    }
    fill(base,shape.map(([a,b])=>[a*.63,b*.63]));
    fill(shine,shape.map(([a,b])=>[a*.44-2,b*.42-3]));
    fill('#ffffffdc',[[-10,-12],[-5,-16],[0,-12],[-6,-7]]);
  }
  function draw() {
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,800,480);
    board.forEach((col,x)=>col.forEach((value,y)=>{
      const dx=left+x*size, dy=top+y*size;
      const selected=cursor?.x===x && cursor?.y===y;
      ctx.fillStyle=selected?'#f9dc67':(x+y)%2?'#243443':'#192737';
      ctx.beginPath();
      ctx.roundRect(dx+2,dy+2,size-4,size-4,9);
      ctx.fill();
      gem(dx+size/2,dy+size/2,value);
    }));
    for(const {x,y,gem} of particles) {
      ctx.fillStyle=colors[gem][0];
      for(let i=0;i<7;i++) {
        const r=(.2-busy)*186;
        ctx.fillRect(x+Math.cos(i)*r,y+Math.sin(i)*r,6,6);
      }
    }
    if(invalid || notice) {
      ctx.fillStyle='#081221ee';
      ctx.fillRect(215,205,370,64);
      ctx.fillStyle='#fff';
      ctx.font='bold 28px Inter, sans-serif';
      ctx.textAlign='center';
      ctx.fillText(invalid?t('Match 2 or more','En az 2 eşleştir'):'+'+lastGain,400,248);
    }
  }
  function tap(x,y) {
    cursor=null;
    choose(Math.floor((x-left)/size),Math.floor((y-top)/size));
  }
  function key(code) {
    cursor ??= {x:4,y:2};
    if(code==='ArrowRight') cursor.x=Math.min(columns-1,cursor.x+1);
    if(code==='ArrowLeft') cursor.x=Math.max(0,cursor.x-1);
    if(code==='ArrowDown') cursor.y=Math.min(rows-1,cursor.y+1);
    if(code==='ArrowUp') cursor.y=Math.max(0,cursor.y-1);
    if(['Space','Enter'].includes(code)) choose(cursor.x,cursor.y);
  }
  return {reset,update,draw,key,tap};
}
