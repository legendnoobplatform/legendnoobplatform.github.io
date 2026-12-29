export function createRace({ctx, effect, updateHud, finish}) {
  const horizon = 146;
  const sky = document.createElement('canvas');
  sky.width = 800;
  sky.height = 480;
  const bg = sky.getContext('2d');
  function paintSky() {
    const color = bg.createLinearGradient(0,0,0,480);
    for (const [y, shade] of [[0,'#401872'],[.14,'#d13c91'],[.27,'#ff8952'],[.32,'#ffa476'],[.42,'#7b3a98'],[1,'#191738']]) color.addColorStop(y,shade);
    bg.fillStyle = color;
    bg.fillRect(0,0,800,480);
    bg.fillStyle = '#fff093';
    for (let y = -65; y < 60; y+=3) {
      const width = Math.round(Math.sqrt(65**2 - y*y));
      if (y < 0 || y % 12 !== 7) bg.fillRect(445-width,101+y,width*2,3);
    }
    for(let i=0;i<50;i++) {
      bg.fillStyle = '#ffad8b52';
      bg.fillRect(Math.random()*800,Math.random()*110,10+Math.random()*85,2);
    }
    for(const [base, shade] of [[115,'#853478'],[130,'#4f296a'],[143,'#292052']]) {
      bg.fillStyle = shade;
      bg.beginPath();
      bg.moveTo(0,horizon);
      for(let x=0;x<=800;x+=8) bg.lineTo(x,Math.min(horizon,base+Math.sin(x*.018)*12+Math.sin(x*.051)*4+Math.random()*5));
      bg.lineTo(800,horizon);
      bg.fill();
    }
    for(let i=0;i<48;i++) {
      const x = i*17;
      if (x>300 && x<554) continue;
      const h = 14 + Math.floor(Math.random() * 76);
      bg.fillStyle = '#26194d';
      bg.fillRect(x, horizon-h, 18, h);
      bg.fillRect(x+6, horizon-h-9, 4,10);
      for(let y=h-6;y>2;y-=7) {
        bg.fillStyle = y%3 ? '#f3916a' : '#c074ed';
        bg.fillRect(x+3+Math.floor(Math.random()*3)*4,horizon-y,3,3);
      }
    }
    for(let i=0;i<480;i++) {
      bg.fillStyle = i%3 === 0 ? '#97d9fa66' : '#ff9ab854';
      bg.fillRect(Math.random()*800,horizon+Math.random()*332,Math.random()*58,2);
    }
  }
  paintSky();
  function polygon(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for(let i=0; i<points.length; i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    ctx.fill();
  }
  function box(color,x,y,w,h) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function car(x,y,size,body,highlight,tilt=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    ctx.rotate(tilt);
    box('#110e28aa',-64,-14,128,16);
    for (const sx of [-51,33]) box('#100e1e',sx,-29,18,26);
    polygon(body,-55,-14,-57,-44,-46,-48,-32,-69,32,-69,46,-48,57,-44,55,-14);
    polygon('#1b1939',-39,-48,-29,-65,29,-65,39,-48);
    polygon('#9c548e',-34,-52,-27,-63,27,-63,30,-60,4,-60,-14,-52);
    box(highlight,-30,-70,60,3);
    box(highlight,-53,-46,106,4);
    box('#151125',-52,-40,104,16);
    box('#570e2d',-56,-22,112,6);
    box('#130e25',-51,-16,102,5);
    box('#f7dfa9',-11,-29,22,9);
    box('#231935',-8,-26,16,3);
    for(const sx of [-49,19]) {
      box('#ff2855',sx,-38,30,11);
      box('#fff0b0',sx,-36,28,3);
      box('#ffb67a',sx,-30,28,2);
      box('#97baff',sx+6,-14,12,4);
    }
    if (size===1.13) {
      box('#35152b',-41,-54,5,9);
      box('#35152b',36,-54,5,9);
      box('#f84d39',-53,-57,106,5);
      box('#ffae74',-53,-58,106,2);
    }
    ctx.restore();
  }
  function palm(x,y,size) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    polygon('#19142d',-6,0,-3,-128,5,-135,8,0);
    for(const angle of [-1.8,-1.25,-.73,-.18,.47,.94,1.6,2]) {
      ctx.save();
      ctx.translate(0,-126);
      ctx.rotate(angle);
      polygon('#161332',0,1,-13,-29,-9,-25,-10,-41,-6,-37,3,-59,24,-72,13,-57,8,-32,6,-35,7,-19,4,-22);
      ctx.restore();
    }
    ctx.restore();
  }
  let lane, player, travel, time, lives, invulnerable, nextRow, objects, bonus;
  const road = p => 400 + Math.sin(travel*.86)*88*(1-p);
  const laneX = (n,p) => road(p)+n*(18+200*p);
  const roadY = p => horizon + 336*p;
  const colors = [['#2589e0','#95f5ff'],['#8d5ed8','#e1b3ff'],['#efaa21','#ffffbb']];
  function reset() {
    player=lane=travel=time=bonus=invulnerable=0;
    lives=3;
    nextRow=.12;
    objects=[];
    updateHud(0,lives);
  }
  function spawn() {
    const obstacle = Math.floor(Math.random()*3)-1;
    const path = obstacle===0 ? (Math.random()<.5?-1:1) : 0;
    for(const n of [-1,0,1]) {
      if (n===obstacle || (n!==path && time>13 && Math.random()<.44)) {
        objects.push({n, p:0, color:colors[Math.floor(Math.random()*3)]});
      } else if (n===path || Math.random()<.25) objects.push({n,p:0,coin:true});
    }
  }
  function update(dt) {
    time+=dt;
    const speed = .38+Math.min(time/180,.38);
    travel+=speed*dt;
    player+=(lane-player)*(1-Math.exp(-19*dt));
    invulnerable=Math.max(0,invulnerable-dt);
    nextRow-=speed*dt;
    if(nextRow<=0) {
      spawn();
      nextRow=.48;
    }
    for (const obj of objects) {
      obj.p+=dt*speed;
      const pos=obj.p**2;
      if (obj.used || pos<.694 || pos>.875 || Math.abs(obj.n-player)>.52) continue;
      obj.used=true;
      if (obj.coin) {
        bonus+=100;
        effect('collect');
      } else if (!invulnerable) {
        lives--;
        invulnerable=1.05;
        effect('crash');
      }
    }
    objects=objects.filter(obj => obj.p<1.16 && !obj.used);
    updateHud(travel*140+bonus,lives);
    if(lives<=0) finish();
  }
  function draw() {
    ctx.drawImage(sky,0,0);
    for(let y=0;y<=336;y+=2) {
      const p = y/336;
      const w=30+311*p;
      const x=road(p);
      const stripe=Math.floor((Math.sqrt(p)-travel)*15);
      box(stripe%2?'#ff326c':'#ffdfad',x-w-3-13*p,horizon+y,2*w+6+26*p,2);
      box(stripe%2?'#322744':'#372b4e',x-w,horizon+y,2*w,2);
      for (const side of [-1,1]) {
        box('#ffafab',x+side*w*.97,horizon+y,1+5*p,2);
        if (stripe%2) box('#e0dbfa',x+side*w/3,horizon+y,2+7*p,2);
      }
    }
    for (let i=0;i<7;i++) {
      const p=((travel%.2)+i*.2)**2;
      for (const side of [-1,1]) {
        palm(road(p)+side*(49+412*p),roadY(p),.11+1.15*p);
      }
    }
    for(const obj of objects.slice().reverse()) {
      const p=obj.p**2;
      const x=laneX(obj.n,p);
      const y=roadY(p);
      const size=.14+1.12*p;
      if (obj.coin) {
        ctx.save();
        ctx.translate(x,y-25*size);
        ctx.scale(size*(.45+.55*Math.abs(Math.cos(time*5))),size);
        for(const [r,c] of [[20,'#a54b15'],[17,'#fff599'],[13,'#ffb020']]) {
          ctx.fillStyle=c;
          ctx.beginPath();
          ctx.arc(0,0,r,0,Math.PI*2);
          ctx.fill();
        }
        box('#fff0a4',-3,-9,6,18);
        ctx.restore();
      } else car(x,y,size,...obj.color);
    }
    if(invulnerable && Math.floor(time*14)%2) ctx.globalAlpha=.53;
    car(laneX(player,.81),435,1.13,'#f02439','#ff9569',(lane-player)*.1);
    ctx.globalAlpha=1;
    if(invulnerable>.9) box('#ff243a58',0,0,800,480);
  }
  function steer(dir) { lane=Math.max(-1,Math.min(1,lane+dir)); }
  function key(code) {
    if(['ArrowLeft','KeyA'].includes(code)) steer(-1);
    if(['ArrowRight','KeyD'].includes(code)) steer(1);
  }
  return {reset,update,draw,key,tap:x=>steer(x<400?-1:1)};
}
