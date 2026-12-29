export function createFlight({ctx, effect, updateHud, finish, thrust, t}) {
  const space = document.createElement('canvas');
  space.width = 800;
  space.height = 480;
  const bg = space.getContext('2d');
  const sky = bg.createRadialGradient(540,270,20,480,310,500);
  sky.addColorStop(0,'#523078');
  sky.addColorStop(.45,'#231c59');
  sky.addColorStop(1,'#070b22');
  bg.fillStyle = sky;
  bg.fillRect(0,0,800,480);
  const planet = bg.createLinearGradient(380,70,500,300);
  planet.addColorStop(0,'#f5affe');
  planet.addColorStop(.22,'#9054cd');
  planet.addColorStop(.7,'#382467');
  planet.addColorStop(1,'#2d2455');
  bg.fillStyle=planet;
  bg.beginPath();
  bg.arc(458,188,113,0,Math.PI*2);
  bg.fill();
  for(const r of [148,153,158,169,176]) {
    bg.strokeStyle='#b393ed8a';
    bg.lineWidth=4;
    bg.beginPath();
    bg.ellipse(458,188,r,39,-.33,-.88,4.02);
    bg.stroke();
  }
  const stars=Array.from({length:160},()=>({x:Math.random()*800,y:Math.random()*480,size:Math.random()*2+.7}));
  let y, vy, score, gates, rows, started, time;
  const playerX=150;
  function reset() {
    y=240;
    vy=gates=score=time=0;
    rows=[];
    started=false;
    updateHud(0,0);
  }
  function update(dt) {
    time+=dt;
    if (!started) return;
    vy+=(thrust()?-880:765)*dt;
    vy=Math.max(-294,Math.min(294,vy));
    y+=vy*dt;
    const last=rows.at(-1);
    if(!last || last.x<532) {
      const center = (last?.center ?? 240) + (Math.random()-.5)*210;
      rows.push({x:852, center:Math.max(130,Math.min(350,center)), half:Math.max(76,112-gates*1.4)});
    }
    const speed=Math.min(302,167+gates*4);
    let hit=y<13 || y>467;
    for(const row of rows) {
      row.x-=dt*speed;
      const dx=Math.abs(playerX-row.x);
      const dy=Math.abs(y-row.center);
      if(dx<46 && dy>row.half-10) hit=true;
      if(!row.taken && dx<31 && dy<32) {
        score+=100;
        row.taken=true;
        effect('collect');
      }
      if(!row.passed && row.x<playerX-46 && !hit) {
        row.passed=true;
        gates++;
        score+=50;
      }
    }
    rows=rows.filter(r=>r.x>-50);
    updateHud(score,gates);
    if(hit) {
      effect('crash');
      finish();
    }
  }
  function poly(color,points) {
    ctx.fillStyle=color;
    ctx.beginPath();
    for(const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fill();
  }
  function asteroid(x,y,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    poly('#100e29',[[-36,-15],[-12,-36],[16,-33],[36,-9],[31,18],[11,36],[-15,34],[-36,11]]);
    poly('#655681',[[-32,-15],[-11,-32],[14,-29],[28,-10],[7,10],[-13,20],[-32,8]]);
    poly('#a290c3',[[-32,-15],[-11,-32],[14,-29],[25,-15],[2,-21],[-17,-14],[-31,4]]);
    poly('#382f59',[[-17,-5],[-5,-13],[6,-4],[-4,9],[-16,5]]);
    poly('#50416c',[[10,8],[25,-8],[30,16],[10,30],[-11,29]]);
    ctx.restore();
  }
  function draw() {
    ctx.drawImage(space,0,0);
    for(const star of stars) {
      ctx.fillStyle=star.size>2?'#aaf5ff':'#cab0fa';
      ctx.fillRect((star.x+800-time*star.size*18%800)%800,star.y,star.size,star.size);
    }
    for(const row of rows) {
      for(const dir of [-1,1]) {
        for(let offset=row.half+33;offset<520;offset+=56) {
          asteroid(row.x,row.center+dir*offset,1);
        }
      }
      if(!row.taken) {
        ctx.save();
        ctx.translate(row.x,row.center);
        ctx.shadowColor='#ffce29';
        ctx.shadowBlur=20;
        poly('#ffdc52',[[0,-21],[7,-6],[19,0],[7,6],[0,21],[-7,6],[-19,0],[-7,-6]]);
        poly('white',[[0,-11],[5,0],[0,11],[-5,0]]);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(playerX,y);
    ctx.rotate(vy/760);
    const plume=thrust()?62:35;
    poly('#18b6ff',[[-17,-7],[-plume-Math.sin(time*62)*6,0],[-17,7]]);
    poly('#dbffff',[[-17,-4],[-plume*.8,0],[-17,4]]);
    poly('#b8b8ff',[[-19,-4],[-28,-24],[-13,-21],[16,-4],[16,5],[-13,21],[-28,24],[-19,4]]);
    poly('#3194e6',[[-23,-18],[-11,-15],[2,-6],[-16,-6]]);
    poly('#4c6cd9',[[-23,18],[-11,15],[2,6],[-16,6]]);
    poly('#fff',[[-22,-8],[8,-10],[32,0],[8,10],[-22,8]]);
    poly('#03bcf2',[[-4,-6],[9,-6],[18,0],[9,6],[-4,6],[-10,0]]);
    poly('#162356',[[-2,-3],[8,-4],[15,0],[2,1]]);
    ctx.restore();
    if(!started) {
      ctx.fillStyle='#080b24d9';
      ctx.fillRect(0,330,800,62);
      ctx.fillStyle='#fff';
      ctx.font='bold 25px Inter, sans-serif';
      ctx.textAlign='center';
      ctx.fillText(t('Hold Space or touch to launch','Başlamak için boşluğu veya ekranı basılı tut'),400,370);
    }
  }
  function launch() { started=true; }
  function key(code) { if(code==='Space' || code==='ArrowUp') launch(); }
  return {reset,update,draw,key,tap:launch};
}
