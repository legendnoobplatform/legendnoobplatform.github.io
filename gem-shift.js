// Gem Shift — the board is in the XY plane, one world unit per socket.
// Keep the gameplay seed independent of every decorative effect.
const W = 9, H = 6, COUNT = W * H, SCALE = 70, TILT = .30;
const COS = Math.cos(TILT), SIN = Math.sin(TILT), TAU = 2 * Math.PI;
const xOf = i => Math.floor(i / H) - 4;
const yOf = i => 2.5 - (i % H);
const clamp = (v, lo=0, hi=1) => Math.min(hi, Math.max(lo, v));
const screenX = x => 400 + x * SCALE;
const screenY = (y,z=0) => 236 - (COS * y + SIN * z) * SCALE;
const gems = [
  // cut, rotation, radii, depth, shadow, pigment, fire, highlight
  [6, .25, .465, .445, 0x004156, 0x008a78, 0x04de8c, 0x4effbf, 0xcaffdf],
  [4, .25, .455, .47,  0x90310e, 0xeb6915, 0xffb016, 0xffde40, 0xfff9ad],
  [8, .0625, .428, .432, 0x690c48, 0xd31559, 0xff3177, 0xff77a1, 0xffd8e8],
  [5, .25, .453, .446, 0x152479, 0x1155d9, 0x129dff, 0x49e2ff, 0xd5fbff],
  [3, .25, .515, .525, 0x3a126b, 0x7d22cc, 0xb449ff, 0xe286ff, 0xf8d7ff]
];
function randomStream(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function cluster(board, start) {
  const group = new Set([start]);
  for (const i of group) {
    if (board[i+H] === board[start]) group.add(i+H);
    if (board[i-H] === board[start]) group.add(i-H);
    if (i%H && board[i-1] === board[start]) group.add(i-1);
    if (i%H !== H-1 && board[i+1] === board[start]) group.add(i+1);
  }
  return group;
}
function canPlay(board) {
  return board.some((c,i) => board[i+H] === c || (i%H && board[i-1] === c));
}

// A1 is the upper left socket. Ice belongs to the tray, lightning to a
// particular gem. The same level always opens and refills in the same order.
const stages = [
  {seed:71017, moves:7, any:12},
  {seed:71130, moves:7, kind:2, any:7},
  {seed:71243, moves:8, ice:'A5 C3 D2 F6 H5'},
  {seed:71356, moves:7, ice:'B2 D2 F2 H2 E4 G5 H6', bolts:'A2'},
  {seed:71469, moves:10, kind:4, any:8, ice:'A5 C2 E4 H4 I3', bolts:'E4'},
  {seed:71582, moves:9, ice:'A5 I4 G4 H4', thick:'D4 E4', bolts:'A4 I2'},
  {seed:71695, moves:10, kind:1, any:12, ice:'B2 C3 F3 G3 H5', thick:'D2', bolts:'C3'},
  {seed:71808, moves:12, ice:'B2 C3 E5 G3 H2', thick:'D4 F4', bolts:'E3'},
  {seed:71921, moves:12, kind:2, any:13, ice:'A3 C2 D3 F4 G6 I6', thick:'C4 G5', bolts:'H6'},
  {seed:72034, moves:12, kind:3, any:12, ice:'A2 C3 E4 G3 I2 C5 G5', thick:'E2 E6', bolts:'B5'},
  {seed:72147, moves:12, kind:1, any:14, ice:'B2 B4 B6 D2 D6 F2 F6 H2 H4 H6', thick:'D4 F4', bolts:'I6'},
  {seed:72260, moves:12, kind:2, any:16, ice:'B3 H3 C2 G2', thick:'C4 E4 G4 D3 F3 E5', bolts:'A3 I4'}
];
const sockets = text => text ? text.split(' ').map(s=>(s.charCodeAt(0)-65)*H+Number(s[1])-1) : [];
export function createPuzzle({canvas, THREE:T, effect, updateHud, finish, t, variant='endless', level=0}) {
  const stageIndex=clamp(level|0,0,stages.length-1);
  const stage=variant==='tour'?stages[stageIndex]:null;
  const lightning=stage && stageIndex>=3;
  const centerY=stage?263:236, zoom=stage?.886:1;
  const projectX=x=>screenX(x*zoom);
  const projectY=y=>centerY+(screenY(y)-236)*zoom;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'low-power'});
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-400/SCALE,400/SCALE,240/SCALE,-240/SCALE,.1,50);
  camera.position.z = 16;
  const tray = new T.Group();
  tray.rotation.x = -TILT;
  tray.position.y = (240-centerY) / SCALE;
  tray.scale.setScalar(zoom);
  scene.add(tray);
  scene.background = new T.Color(0x091127);
  const sky = new T.HemisphereLight(0xddeeff,0xd2bdf8,1.55);
  const keyLight = new T.DirectionalLight(0xfffcf2,2.25);
  keyLight.position.set(-4,5,6);
  const rimLight = new T.DirectionalLight(0xaccfff,1.45);
  rimLight.position.set(4,-3,2);
  scene.add(sky, keyLight, rimLight);

  // Batch the bevels, facets and scattered mineral formations into solid meshes.
  function builder() {
    const positions = [], colors = [];
    const color = new T.Color();
    function triangle(a,b,c,A,B=A,C=A) {
      positions.push(...a,...b,...c);
      for (const shade of [A,B,C]) {
        color.setHex(shade);
        colors.push(color.r,color.g,color.b);
      }
    }
    function band(lower,upper,shades) {
      for (let i=0;i<lower.length;i++) {
        const j=(i+1)%lower.length;
        const paint=typeof shades==='number'?shades:shades[i%shades.length];
        triangle(lower[i],lower[j],upper[j],paint);
        triangle(upper[j],upper[i],lower[i],paint);
      }
    }
    function cap(ring,center,paint,middle=paint) {
      ring.forEach((a,i) => triangle(a, ring[(i+1)%ring.length], center, paint,paint,middle));
    }
    function geometry() {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();
      return g;
    }
    return {triangle,band,cap,geometry};
  }
  function bevel(x,y,w,h,r,z) {
    const a=w/2, b=h/2;
    return [[a-r,b],[r-a,b],[-a,b-r],[-a,r-b],[r-a,-b],[a-r,-b],[a,r-b],[a,b-r]]
      .map(([dx,dy])=>[dx+x,dy+y,z]);
  }
  function circle(x,y,z,r,n=8,rotation=0) {
    return Array.from({length:n},(_,i)=>[x+r*Math.cos(rotation+i*TAU/n),y+r*Math.sin(rotation+i*TAU/n),z]);
  }
  function solid(parent,geometry,material) {
    const mesh=new T.Mesh(geometry,material);
    parent.add(mesh);
    return mesh;
  }
  const metal = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function buildTray() {
    const frame=builder();
    const gold=[0xffedaa,0xffce72,0xf9ac4f,0xb56732,0x915028,0xd48438,0xffbf5c,0xffe393];
    const steel=[0x66829c,0x506988,0x385477,0x283958,0x182840,0x1d3557,0x375377,0x425776];
    const trim=(r,z)=>bevel(0,0,9+2*r,6+2*r,.12+Math.max(0,r-.08)*.5,z);
    let last=trim(.22,-.55);
    function ledge(r,z,paint) {
      const next=trim(r,z);
      frame.band(last,next,paint);
      last=next;
    }
    ledge(.265,-.46,0x070e20);
    ledge(.265,-.38,0x683921);
    ledge(.265,-.18,0x192e4d);
    ledge(.25,-.105,steel);
    ledge(.214,-.066,gold);
    ledge(.19,-.06,0x6f4124);
    ledge(.115,-.06,0x244567);
    ledge(.103,-.05,0xffdc83);
    ledge(.065,-.05,gold);
    ledge(.02,-.115,0x62391c);
    ledge(.012,-.23,0x081324);
    frame.cap(last,[0,0,-.23],0x06122a);
    for(let i=0;i<COUNT;i++) {
      const x=xOf(i), y=yOf(i);
      const socket=(s,z)=>bevel(x,y,s,s,.095,z);
      frame.band(socket(.99,-.225),socket(.952,-.16),steel);
      frame.band(socket(.952,-.16),socket(.908,-.16),0x203858);
      frame.band(socket(.908,-.16),socket(.847,-.20),[0x101931,0x11203c,0x162749,0x263d61,0x38618b,0x2b4a6b,0x11203b,0x101a30]);
      frame.cap(socket(.847,-.20),[x,y,-.208], (i + Math.floor(i/H))%2 ? 0x142949 : 0x192f50,0x081126);
    }
    for(const sign of [-1,1]) {
      for(const x of [-4.56,-3,-1.5,0,1.5,3,4.56]) {
        const y=sign*3.158, r=Math.abs(x)>4?.17:.061;
        const rim=circle(x,y,-.034,r,4);
        const face=circle(x,y,.016,r*.69,4);
        frame.band(rim,face,[0xfff7be,0xde803c,0xb96432,0xffcf65]);
        frame.cap(face,[x,y,.068],0x22c4cb,0xa2ffff);
      }
      for (let y=-2.5;y<=2.5;y++) {
        const x=sign*4.651;
        frame.band(circle(x,y,-.044,.064),circle(x,y,-.003,.04),gold);
        frame.cap(circle(x,y,-.003,.04),[x,y,.015],0xae6434,0xffdf81);
      }
    }
    solid(tray,frame.geometry(),metal);
  }
  function cutGem([n,offset,rx,ry,ink,dark,base,fire,light]) {
    const model=builder();
    // Clip the sharp corners, then give each stone a recessed pavilion,
    // narrow girdle, kite facets and an off-centre polished table.
    const points=[];
    const corner=i=>[Math.cos(TAU*(i/n+offset))*rx,Math.sin(TAU*(i/n+offset))*ry];
    const clip=n===3?.08:n===4?.044:.026;
    for(let i=0;i<n;i++) {
      const [x,y]=corner(i);
      for (const k of [i-1,i+1]) {
        const [a,b]=corner(k);
        points.push([x+(a-x)*clip,y+(b-y)*clip-(n===3?.077:n===5?.027:0)]);
      }
    }
    const ring=(s,z,dx=0,dy=0)=>points.map(([x,y])=>[x*s+dx,y*s+dy,z]);
    const baseRing=ring(1,-.05), edge=ring(.988,.017), crown=ring(.914,.075), top=ring(.545,.212,-.014,.016);
    model.band(ring(.77,-.145),baseRing,[ink,dark]);
    model.band(baseRing,edge,[dark,ink]);
    model.band(edge,crown,[light,fire,base,fire,light,base]);
    for(let i=0;i<top.length;i++) {
      const j=(i+1)%top.length;
      const a=crown[i], b=crown[j], c=top[j], d=top[i];
      const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      const m=[x*.826,y*.826,.163];
      const lit=y-x*.72>.04;
      const low=y<-.08;
      if (i%2===0) {
        model.triangle(a,b,c,light,lit?light:base,fire);
        model.triangle(a,c,d,lit?light:fire,base,low?light:fire);
      } else {
        model.triangle(a,b,m,lit?light:base,lit?fire:dark,lit?fire:ink);
        model.triangle(a,m,d,lit?fire:dark,lit?base:ink,base);
        model.triangle(m,b,c,lit?light:fire,lit?fire:base,lit?fire:dark);
        model.triangle(m,c,d,low?light:fire,low?fire:base,low?base:fire);
      }
      model.triangle(d,c,[-.044,.057,.212],d[1]<0?fire:base,c[1]<0?fire:base,base);
    }
    return model.geometry();
  }
  function instances(parent,geo,mat,capacity) {
    const batch=new T.InstancedMesh(geo,mat,capacity);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=false;
    batch.count=0;
    parent.add(batch);
    return batch;
  }
  const aux=new T.Object3D(), tint=new T.Color();
  function stamp(batch,x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,paint) {
    aux.position.set(x,y,z);
    aux.rotation.set(rx,ry,rz);
    aux.scale.set(sx,sy,sz);
    aux.updateMatrix();
    if (paint!==undefined) batch.setColorAt(batch.count,tint.setHex(paint));
    batch.setMatrixAt(batch.count++,aux.matrix);
  }
  const jewelMat = new T.MeshPhongMaterial({vertexColors:true,specular:0x455272,shininess:72,side:T.DoubleSide});
  const stones = gems.map(spec=>instances(tray,cutGem(spec),jewelMat,COUNT));
  const chips=instances(tray,new T.OctahedronGeometry(1),new T.MeshPhongMaterial({flatShading:true,shininess:22}),240);
  const outline=builder();
  outline.band(bevel(0,0,.971,.971,.112,0),bevel(0,0,.883,.883,.098,0),0xffffff);
  const halos=instances(tray,outline.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}),COUNT);
  buildTray();

  // Small canvas textures for soft light, glints, contact shadows and labels.
  function texture(w,h,paint) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    if(paint) paint(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  function radial(ctx,x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  const soft = texture(96,96,c=>radial(c,48,48,48,'#ffffff'));
  const shadowMap = texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,15,48,48,48);
    g.addColorStop(0,'#000413ef'); g.addColorStop(.54,'#000412ae'); g.addColorStop(1,'#00041300');
    c.fillStyle=g; c.fillRect(0,0,96,96);
  });
  const starMap=texture(96,96,c=>{
    radial(c,48,48,48,'#fcffffd9');
    c.fillStyle='#ffffff';
    c.beginPath();
    c.moveTo(48,1); c.quadraticCurveTo(52,45,93,48);
    c.quadraticCurveTo(52,51,48,95); c.quadraticCurveTo(44,51,3,48);
    c.quadraticCurveTo(44,45,48,1); c.fill();
  });
  const square=new T.PlaneGeometry(1,1);
  const layer=(map,add=false)=>new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    blending:add?T.AdditiveBlending:T.NormalBlending});
  const shadows=instances(tray,square,layer(shadowMap),COUNT);
  const flares=instances(tray,square,layer(starMap,true),COUNT+128);
  const lights=instances(tray,square,layer(soft,true),COUNT);
  const glow=instances(scene,square,layer(soft,true),20);
  const motes=instances(scene,square,layer(starMap,true),48);
  shadows.renderOrder=1; lights.renderOrder=2; flares.renderOrder=3;

  function mine() {
    const rng=randomStream(71);
    const back=texture(1200,720,c=>{
      c.scale(1.5,1.5);
      const g=c.createLinearGradient(0,0,0,480);
      g.addColorStop(0,'#080d24'); g.addColorStop(.53,'#103762'); g.addColorStop(1,'#090821');
      c.fillStyle=g; c.fillRect(0,0,800,480);
      radial(c,18,373,136,'#13b8db9f');
      radial(c,780,374,150,'#7d3cffa9');
      for(const s of [-1,1]) {
        c.save();
        c.translate(s<0?0:800,0); c.scale(-s,1);
        // Timber frame and the chains supporting the lantern.
        c.strokeStyle='#0b1228'; c.lineWidth=14;
        c.beginPath(); c.moveTo(11,0); c.lineTo(10,326); c.moveTo(5,131); c.lineTo(106,5); c.stroke();
        c.strokeStyle='#344562'; c.lineWidth=3; c.stroke();
        for(let i=0;i<8;i++){
          c.strokeStyle=i%2?'#bd7752':'#714543'; c.lineWidth=2;
          c.beginPath(); c.ellipse(32,i*7,2.7,4.5,0,0,TAU); c.stroke();
        }
        radial(c,32,78,84,'#fb86296e');
        c.restore();
      }
    });
    const panel=solid(scene,square,new T.MeshBasicMaterial({map:back}));
    panel.scale.set(800/SCALE,480/SCALE,1); panel.position.z=-5;
    const cave=builder();
    function shard(x,y,z,w,h,lean,palette) {
      const lower=circle(x,0,0,w,6).map(([u,d])=>[u,y,z+d]);
      const shoulder=lower.map(([u,v,d])=>[u+lean,v+h*.74,d]);
      cave.band(lower,shoulder,palette);
      shoulder.forEach((a,i)=>cave.triangle(a,shoulder[(i+1)%6],[x+lean*1.28,y+h,z],palette[(i+2)%6],palette[(i+3)%6],palette[5]));
    }
    for(const side of [-1,1]) {
      const palette=side<0?[0x1948ad,0x0bbed4,0x04eff5,0x34a9e4,0x2857c3,0xc4fffb]:
        [0x4c26a9,0x7834ef,0x9d68f1,0xd981ff,0x4f1ca5,0xffc5ff];
      for(let i=0;i<20;i++) {
        const x=side*(3.96+rng()*2),y=(i<11?-1:1)*(3.56-rng()*.32);
        shard(x,y,-2.2,.12+rng()*.23,(i<11?1:-1)*(.42+rng()*.58),rng()*.5-.25,
          [0x0b1730,0x172348,0x182953,0x324576,0x161a3d,0x3c4880]);
      }
      for(let j=0;j<7;j++) {
        const x=side*(4.85+j*.146),y=-3.53+rng()*.22;
        shard(x,y,-1.8+.06*j,.092+rng()*.13,.69+rng()*.93,(j-3)*.094,palette);
      }
      for(let j=0;j<7;j++) {
        shard(side*(4.95+rng()),-3.6,-1.23,.13+rng()*.16,.33+rng()*.35,.1,
          [0x0a1429,0x16264b,0x20305b,0x152138,0x0b1935,0x4b60a2]);
      }
      const x=side*(400-32)/SCALE,y=2.29;
      // A hexagonal brass lamp at each end of the board.
      const lampRing=(d,r)=>circle(x,0,0,r,6).map(([u,z])=>[u,y+d,z-.5]);
      const brass=[0x80361d,0xbb6935,0xffc359,0x95512c,0x321c2b,0x51202a];
      cave.band(lampRing(.17,.176),lampRing(.29,.062),brass);
      cave.band(lampRing(-.15,.143),lampRing(.17,.176),[0xfdb02a,0xffe58a,0xfffaac,0xffae28,0xf88022,0xbc4f16]);
      cave.band(lampRing(-.22,.09),lampRing(-.15,.16),brass);
      for (const dx of [-.113,.113]) {
        const beam=bevel(x+dx,y,.022,.35,.005,-.27);
        cave.cap(beam,[x+dx,y,-.26],0x794525);
      }
      stamp(glow,x,y,-.2,1.42,1.42,1,0,0,0,0x9d4b11);
      stamp(glow,x,y,-.19,.52,.64,1,0,0,0,0xffb64d);
      stamp(glow,x,-2.72,-1,1.35,1.35,1,0,0,0,side<0?0x006b8a:0x500092);
    }
    solid(scene,cave.geometry(),metal);
  }
  mine();

  // The tour's cave lights reflect in each rotating facet. A tiny static
  // cubemap gives sharp highlights without six extra scene renders per frame.
  if(stage) {
    const faces=Array.from({length:6},(_,face)=>{
      const panel=document.createElement('canvas');
      panel.width=panel.height=128;
      const c=panel.getContext('2d');
      c.fillStyle='#071326'; c.fillRect(0,0,128,128);
      c.translate(64,64); c.rotate([.5,-.6,.12,-.3,-.5,.6][face]);
      c.fillStyle=face%2?'#ffcb8c':'#a0dfff';
      c.fillRect(-116,-53,232,9);
      c.fillStyle='#ffffff';
      c.fillRect(-93,10,182,face===2?48:17);
      c.fillRect(-93,32,182,3);
      return panel;
    });
    jewelMat.envMap=new T.CubeTexture(faces);
    jewelMat.envMap.colorSpace=T.SRGBColorSpace;
    jewelMat.envMap.needsUpdate=true;
    jewelMat.combine=T.AddOperation;
    jewelMat.reflectivity=.115;
  }

  function snowflake(c,x,y,r) {
    c.save(); c.translate(x,y); c.lineCap='round'; c.strokeStyle='#edffff';
    c.lineWidth=r*.14;
    for(let i=0;i<6;i++) {
      c.rotate(Math.PI/3);
      c.beginPath(); c.moveTo(0,0); c.lineTo(0,r);
      c.moveTo(-r*.24,r*.64); c.lineTo(0,r*.43); c.lineTo(r*.24,r*.64); c.stroke();
    }
    c.restore();
  }
  function boltIcon(c,x,y,r) {
    c.save(); c.translate(x,y); c.scale(r/48,r/48);
    const color=c.createLinearGradient(0,-46,0,46);
    color.addColorStop(0,'#ffffff'); color.addColorStop(.48,'#fff889'); color.addColorStop(1,'#ffc326');
    c.beginPath(); c.moveTo(6,-46); c.lineTo(-30,8); c.lineTo(-4,8);
    c.lineTo(-14,46); c.lineTo(30,-11); c.lineTo(6,-11); c.lineTo(21,-46); c.closePath();
    c.lineJoin='round'; c.strokeStyle='#371b09'; c.lineWidth=14; c.stroke();
    c.strokeStyle='#ffae13'; c.lineWidth=6; c.stroke();
    c.fillStyle=color; c.fill(); c.restore();
  }
  // The frozen rim stays on the socket as stones fall past it. Numbers on
  // the corner tabs show exactly how many more hits are needed there.
  function iceTile(c,n) {
    const hue=c.createLinearGradient(0,0,128,128);
    hue.addColorStop(0,'#f1ffff'); hue.addColorStop(.33,'#72ddff');
    hue.addColorStop(.6,'#168dd8'); hue.addColorStop(1,'#c7ffff');
    c.beginPath(); c.roundRect(8,8,112,112,13); c.strokeStyle=hue; c.lineWidth=n===2?14:9; c.stroke();
    c.fillStyle=n===2?'#91e7ff44':'#91e7ff16'; c.fill();
    c.strokeStyle='#d3fcff'; c.lineWidth=2.5;
    c.beginPath(); c.moveTo(16,67); c.lineTo(27,60); c.lineTo(22,47); c.lineTo(43,38);
    c.moveTo(23,47); c.lineTo(10,38); c.moveTo(84,9); c.lineTo(78,27); c.lineTo(94,34); c.lineTo(87,51);
    c.moveTo(94,34); c.lineTo(111,23); c.stroke();
    c.beginPath(); c.moveTo(0,44); c.lineTo(0,12); c.lineTo(12,0); c.lineTo(49,0);
    c.lineTo(39,34); c.lineTo(0,44); c.fillStyle='#087dbf'; c.fill(); c.stroke();
    snowflake(c,21,18,15);
    c.beginPath(); c.arc(105,105,21,0,TAU); c.fillStyle='#032f61'; c.fill(); c.stroke();
    c.fillStyle='#ffffff'; c.font='900 32px Inter, sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    c.fillText(n,105,105);
  }
  function decal(map,order) {
    const mat=layer(map);
    mat.depthTest=false;
    const mesh=instances(tray,square,mat,COUNT);
    mesh.renderOrder=order;
    return mesh;
  }
  const ice=stage?[1,2].map(n=>decal(texture(128,128,c=>iceTile(c,n)),4)):[];
  const charges=lightning?decal(texture(128,128,c=>{
    radial(c,64,64,64,'#ffbe19e0'); boltIcon(c,64,64,51);
  }),5):null;
  const beams=lightning?decal(texture(512,52,c=>{
    const g=c.createLinearGradient(0,0,0,52);
    for(const [p,color] of [[0,'#ffaa0000'],[.48,'#ffe373'],[.5,'#ffffea'],[.52,'#ffe373'],[1,'#ffac0000']]) g.addColorStop(p,color);
    c.fillStyle=g; c.fillRect(0,0,512,52);
    c.strokeStyle='#ffffff'; c.lineWidth=2; c.beginPath(); c.moveTo(0,26);
    for(let i=1;i<=48;i++) c.lineTo(i*512/48,26+Math.sin(i*2.5)*8);
    c.stroke();
  }),6):null;

  function label(width,height) {
    const map=texture(width*2,height*2);
    map.generateMipmaps=false;
    map.minFilter=T.LinearFilter;
    const mat=layer(map);
    mat.depthTest=false;
    const mesh=solid(scene,square,mat);
    mesh.renderOrder=10;
    const c=map.image.getContext('2d');
    c.scale(2,2); c.textAlign='center'; c.textBaseline='middle';
    function place(x,y,size=1) {
      mesh.position.set((x-400)/SCALE,(240-y)/SCALE,6);
      mesh.scale.set(width/SCALE*size,height/SCALE*size,1);
    }
    function paint(draw) {
      c.clearRect(0,0,width,height);
      c.save(); draw(c); c.restore();
      map.needsUpdate=true;
    }
    return {mesh,mat,place,paint};
  }
  const shuffleButton=label(68,78), medals=stage?label(688,62):label(64,220), toast=label(250,76);
  if(stage) medals.place(400,32);
  else medals.place(768,240);
  if(lightning) {
    const guide=label(84,125);
    guide.place(749,240);
    guide.paint(c=>{
      c.fillStyle='#0d1831dd'; c.strokeStyle='#fcc269'; c.lineWidth=2;
      c.beginPath(); c.roundRect(8,4,68,117,22); c.fill(); c.stroke();
      c.font='900 22px Inter, sans-serif'; c.fillStyle='#ffeab8'; c.fillText('5+',42,25);
      c.fillStyle='#ffd263'; c.beginPath(); c.moveTo(35,43); c.lineTo(49,43); c.lineTo(42,51); c.fill();
      radial(c,42,83,37,'#ff9703b0'); boltIcon(c,42,83,25);
    });
  }
  function drawButton() {
    shuffleButton.paint(c=>{
      c.translate(34,39);
      c.shadowColor='#000925'; c.shadowBlur=10; c.shadowOffsetY=5;
      c.lineWidth=2.5; c.strokeStyle=shuffleAvailable?'#ffce7d':'#596779';
      const g=c.createLinearGradient(0,-24,0,24);
      g.addColorStop(0,shuffleAvailable?'#1b9ca9':'#243456');
      g.addColorStop(1,shuffleAvailable?'#06304b':'#0b1526');
      c.fillStyle=g; c.beginPath(); c.arc(0,0,25.4,0,TAU); c.fill(); c.stroke();
      c.shadowBlur=0; c.shadowOffsetY=0;
      c.lineWidth=3.6; c.strokeStyle=shuffleAvailable?'#e1ffff':'#627493';
      c.lineCap='round'; c.lineJoin='round';
      for(const sign of [-1,1]) {
        c.save(); c.scale(1,sign);
        c.beginPath(); c.moveTo(-12,-8);
        if(sign===1) c.bezierCurveTo(-1,-8,-1,8,12,8);
        else {c.quadraticCurveTo(-7,-8,-4,-4); c.moveTo(3,5); c.quadraticCurveTo(6,8,12,8);}
        c.moveTo(8,3); c.lineTo(13,8); c.lineTo(8,13); c.stroke(); c.restore();
      }
      c.fillStyle=shuffleAvailable?'#ffcd68':'#8392a7';
      c.beginPath(); c.arc(15,20,10,0,TAU); c.fill();
      c.fillStyle='#171a2c'; c.font='900 14px Inter, sans-serif';
      c.fillText(shuffleAvailable?'1':'0',15,20);
    });
  }
  function drawObjectives(c) {
    const goals=[];
    if(stage.any) {
      const names=t(['Green','Gold','Pink','Blue','Purple'],['Yeşil','Altın','Pembe','Mavi','Mor']);
      goals.push({title:names[stage.kind]||t('Any color','Her renk'),done:collected,total:stage.any});
    }
    if(iceTotal) goals.push({title:t('Break ice','Buz kır'),done:iceTotal-iceLeft,total:iceTotal,frozen:true});
    const width=goals.length===2?668:411, start=(688-width)/2;
    c.fillStyle='#07132af5'; c.lineWidth=1.5; c.strokeStyle='#5e83a4';
    c.beginPath(); c.roundRect(start,3,width,56,17); c.fill(); c.stroke();
    c.fillStyle='#ffcd67'; c.font='900 17px Inter, sans-serif';
    c.fillText(t('LEVEL ','BÖLÜM ')+String(stageIndex+1).padStart(2,'0'),start+61,31);
    const span=(width-119)/goals.length;
    goals.forEach(({title,done,total,frozen},i)=>{
      const left=start+116+i*span, x=left+30;
      c.fillStyle='#344568'; c.fillRect(left,12,1,38);
      if(frozen) {
        c.fillStyle='#128ac3'; c.beginPath(); c.roundRect(x-17,14,34,34,7); c.fill();
        snowflake(c,x,31,14);
      } else {
        const [n,offset,,,,,base,fire]=gems[stage.kind??0];
        const g=c.createLinearGradient(x,13,x,48);
        if(stage.kind===undefined) {
          ['#ffbbe4','#ff697c','#ffdd3b','#2affb8','#5f9aff','#cb63ff'].forEach((shade,j)=>g.addColorStop(j/5,shade));
        } else {
          g.addColorStop(0,'#fff'); g.addColorStop(.45,'#'+fire.toString(16).padStart(6,'0'));
          g.addColorStop(1,'#'+base.toString(16).padStart(6,'0'));
        }
        c.beginPath();
        for(let k=0;k<n;k++) c.lineTo(x+18*Math.cos((k/n+offset)*TAU),31+18*Math.sin((k/n+offset)*TAU));
        c.closePath(); c.fillStyle=g; c.fill(); c.strokeStyle='#eefbff'; c.stroke();
      }
      c.textAlign='left'; c.font='750 20px Inter, sans-serif'; c.fillStyle='#f2f7ff';
      c.fillText(title,left+54,27,span-151);
      c.textAlign='right'; c.font='900 22px Inter, sans-serif';
      c.fillStyle=done>=total?'#6bffbc':'#ffcd67';
      c.fillText(Math.min(total,done)+'/'+total,left+span-18,27,81);
      c.fillStyle='#314663'; c.fillRect(left+54,43,span-72,4);
      c.fillStyle=done>=total?'#59ffab':frozen?'#67deff':'#ffca5b';
      c.fillRect(left+54,43,(span-72)*Math.min(1,done/total),4);
    });
  }
  function drawMedals() {
    if(stage) return medals.paint(drawObjectives);
    medals.paint(c=>{
      c.translate(32,110);
      c.fillStyle='#07142fdb'; c.strokeStyle='#59709b'; c.lineWidth=1.5;
      c.beginPath(); c.roundRect(-25,-101,50,202,21); c.fill(); c.stroke();
      for(let tier=1;tier<=3;tier++) {
        const lit=score>=1000*tier;
        c.save(); c.translate(0,(2-tier)*63-9);
        c.beginPath();
        for(let j=0;j<10;j++) {
          const a=j*TAU/10-Math.PI/2, r=j%2?9:17;
          c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        }
        c.closePath();
        const g=c.createLinearGradient(0,-16,0,16);
        g.addColorStop(0,lit?'#fffac8':'#536990'); g.addColorStop(1,lit?'#ff8e14':'#17253f');
        if(lit){ c.shadowColor='#ff9b22'; c.shadowBlur=16; }
        c.fillStyle=g; c.strokeStyle=lit?'#ffde67':'#8ca9d4'; c.lineWidth=2; c.fill(); c.stroke();
        c.shadowBlur=0; c.fillStyle=lit?'#ffe284':'#c5d7f7';
        c.font='800 14px Inter, sans-serif'; c.fillText(String(1000*tier),0,26);
        c.restore();
      }
    });
  }
  let messageTime=0, messageDuration=1, messageX=400, messageY=240;
  function announce(text,sub,x,y,duration=.65,paint='#fff2ad') {
    messageTime=messageDuration=duration;
    messageX=clamp(x,143,657); messageY=clamp(y,78,416);
    toast.paint(c=>{
      c.font='900 31px Inter, sans-serif';
      c.shadowColor='#060e2d'; c.shadowOffsetY=3; c.shadowBlur=6;
      c.strokeStyle='#0d1935'; c.lineWidth=6; c.lineJoin='round';
      c.strokeText(text,125,sub?24:39,234); c.fillStyle=paint; c.fillText(text,125,sub?24:39,234);
      if(sub) {
        c.font='900 17px Inter, sans-serif';
        c.strokeText(sub,125,55,232); c.fillStyle='#e7faff'; c.fillText(sub,125,55,232);
      }
    });
  }

  let board,dropRandom,mixRandom,score,moves,streak,shuffleAvailable;
  let cursor,buttonHover,selected,preview,hint,animations,debris,invalid,shake,clock,busy,idle,ended;
  let collected, iceLeft, iceTotal, bolts, frost, complete, blastRows, flashTime;
  const nextGem=()=>Math.floor(dropRandom()*gems.length);
  function select(i) {
    const connected=cluster(board,i);
    const group=bolts.size?new Set(connected):connected;
    const rows=new Set();
    // A lightning gem can be detonated on its own, or with its colour group.
    for(const index of connected) {
      if(!bolts.has(index) || rows.has(index%H)) continue;
      rows.add(index%H);
      for(let j=index%H;j<COUNT;j+=H) group.add(j);
    }
    return {group,rows,connected};
  }
  function previewMove() {
    const current=cursor>=0?select(cursor):null;
    selected=current?.connected;
    preview=current?.rows;
  }
  function priority(group) {
    if(!stage) return group.size;
    let rank=group.size, remaining=(stage.any||0)-collected;
    for(const i of group) {
      if(frost[i]) rank+=12;
      if(remaining>0 && stage.kind===board[i]) { rank+=3; remaining--; }
    }
    return rank;
  }
  function readyBoard() {
    if(!bolts.size&&!canPlay(board)) board[H]=board[0];
    // In the campaign, prefer inviting players to break ice over raw points.
    hint=null;
    let best=-1;
    for(let i=0;i<COUNT;i++) {
      const {group,connected}=select(i);
      const rank=priority(group);
      if(group.size>=2 && rank>best) { hint=connected; best=rank; }
    }
    previewMove();
  }
  function reset() {
    const day=stage?.seed??Math.floor(Date.now()/86400000);
    dropRandom=randomStream(day); mixRandom=randomStream(day ^ 0x77bd3e);
    board=Array.from({length:COUNT},nextGem);
    score=streak=busy=shake=messageTime=clock=idle=0;
    moves=stage?.moves??20; cursor=invalid=-1; buttonHover=ended=complete=false;
    bolts=new Set(sockets(stage?.bolts));
    frost=new Uint8Array(COUNT);
    for(const i of sockets(stage?.ice)) frost[i]=1;
    for(const i of sockets(stage?.thick)) frost[i]=2;
    iceLeft=iceTotal=frost.reduce((sum,n)=>sum+n,0);
    collected=flashTime=0;
    blastRows=new Set();
    shuffleAvailable=true; animations=[]; debris=[];
    readyBoard(); drawMedals(); drawButton();
    updateHud(score,moves);
  }
  function burst(x,y,kind,star=false) {
    const total=reduced?2:star?26:11;
    for(let j=0;j<total && debris.length<235;j++) {
      const a=j*TAU/total+Math.random()*.32;
      const speed=(star?2.2:1.3)+Math.random()*1.35;
      debris.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed+.63,
        spin:Math.random()*TAU,age:0,life:reduced?.16:.34+Math.random()*.3,
        kind,flash:j%3===0,color:gems[kind][6+j%3]});
    }
  }
  function choose(i) {
    if(ended || complete || busy || !moves || i<0 || i>=COUNT) return;
    idle=0;
    const {group,rows,connected}=select(i), count=group.size;
    if(count<2) {
      invalid=i; shake=.3; effect('button');
      announce(t('Match 2+','En az 2 eşleştir'),'',projectX(xOf(i)),projectY(yOf(i))-46,.68,'#ffbdba');
      return;
    }
    shake=0;
    const kind=board[i], gain=10*count*count, prior=score;
    score+=gain; moves--;
    streak=count>=3?streak+1:0;
    const star=!stage && Math.min(3,Math.floor(score/1000))>Math.min(3,Math.floor(prior/1000));
    const charge=lightning && connected.size>=5;
    blastRows=rows; flashTime=rows.size?.35:0;
    let iceHits=0;
    let cx=0,cy=0;
    for (const index of group) {
      const x=xOf(index),y=yOf(index);
      cx+=x; cy+=y;
      burst(x,y,board[index]);
      if(frost[index]) { frost[index]--; iceHits++; iceLeft--; burst(x,y,3); }
      if(stage?.any && (stage.kind===undefined || board[index]===stage.kind)) collected++;
    }
    cx/=count; cy/=count;
    if(star){ burst(cx,cy,1,true); drawMedals(); }
    if(stage) {
      complete=iceLeft===0 && collected>=(stage.any||0);
      drawMedals();
      if(complete) burst(cx,cy,1,true);
    }
    const extra=complete?t('LEVEL CLEAR!','BÖLÜM GEÇİLDİ!'):charge?t('LIGHTNING READY','ŞİMŞEK HAZIR'):
      rows.size?t('LIGHTNING!','ŞİMŞEK!'):iceHits?t('ICE −','BUZ −')+iceHits:
      star ? t('STAR EARNED','YILDIZ KAZANDIN') : streak>1 ?
      t(streak+' IN A ROW',streak+' KEZ ÜST ÜSTE') : count>=5?t('BRILLIANT!','HARİKA!'):'';
    const highlight = '#' + gems[kind][8].toString(16).padStart(6,'0');
    announce('+'+gain,extra,projectX(cx),projectY(cy)-8,extra?.83:.62,star||complete?'#ffdd65':highlight);
    // Pack each column bottom-up. Drawing the replacements bottom-first
    // preserves the exact refill order of the original daily puzzle.
    animations=[];
    const remaining=new Set();
    for(let x=0;x<W;x++) {
      let dest=H-1;
      const index=x*H;
      for(let y=H-1;y>=0;y--) {
        if(group.has(index+y)) continue;
        board[index+dest]=board[index+y];
        if(bolts.has(index+y)) remaining.add(index+dest);
        if(dest>y) animations[index+dest]={distance:dest-y};
        dest--;
      }
      const missing=dest+1;
      if(charge && x===Math.floor(i/H)) remaining.add(index+dest);
      for(;dest>=0;dest--) {
        board[index+dest]=nextGem();
        animations[index+dest]={distance:missing,spawn:true};
      }
    }
    bolts=remaining;
    busy=reduced?.1:.3;
    readyBoard(); updateHud(score,moves); effect('collect');
  }
  function shuffle() {
    if(ended || complete || !moves || busy || !shuffleAvailable) return;
    const ids=Array.from({length:COUNT},(_,i)=>i);
    // Permute existing gems only. A shuffle can't change the refill stream.
    do {
      for(let i=COUNT-1;i>0;i--){
        const j=Math.floor(mixRandom()*(i+1));
        [ids[i],ids[j]]=[ids[j],ids[i]];
      }
    } while(!canPlay(ids.map(i=>board[i])));
    board=ids.map(i=>board[i]);
    bolts=new Set(ids.flatMap((from,to)=>bolts.has(from)?[to]:[]));
    animations=ids.map(from=>({from}));
    shuffleAvailable=false; shake=idle=0;
    busy=reduced?.1:.53;
    drawButton(); readyBoard(); effect('button');
    announce(t('Shuffled','Karıştırıldı'),'',400,240,.58,'#a7fff6');
  }
  function position(x,y) {
    const a=Math.floor((x-400)/(SCALE*zoom)+4.5), b=Math.floor((y-centerY)/(SCALE*COS*zoom)+3);
    return a>=0 && a<W && b>=0 && b<H ? a*H+b:-1;
  }
  const buttonX=stage?51:32;
  const overButton=(x,y)=>(x-buttonX)**2+(y-240)**2<=(stage?43:32)**2;
  function point(index,button=false) {
    if(cursor===index && button===buttonHover) return;
    cursor=index; buttonHover=button;
    previewMove();
    idle=0;
  }
  function tap(x,y) {
    point(-1);
    if(overButton(x,y)) shuffle();
    else choose(position(x,y));
  }
  function hover(x,y) {
    point(position(x,y),overButton(x,y));
  }
  function key(code) {
    if(code==='KeyS') return shuffle();
    let i=cursor<0?4*H+2:cursor;
    if(code==='ArrowRight' && i<COUNT-H) i+=H;
    if(code==='ArrowLeft' && i>=H) i-=H;
    if(code==='ArrowUp' && i%H>0) i--;
    if(code==='ArrowDown' && i%H<H-1) i++;
    point(i);
    if(code==='Space'||code==='Enter') choose(i);
  }
  function update(dt) {
    if(ended) return;
    clock+=dt; idle+=dt;
    busy=Math.max(0,busy-dt);
    flashTime=Math.max(0,flashTime-dt);
    messageTime=Math.max(0,messageTime-dt);
    shake=Math.max(0,shake-dt);
    if(!busy) animations=[];
    for(const p of debris) p.age+=dt;
    if(debris.length) debris=debris.filter(p=>p.age<p.life);
    if((complete||!moves) && !messageTime && !busy) {
      ended=true;
      if(!stage) return finish();
      const label=t('Level ','Bölüm ')+(stageIndex+1);
      const progress=[];
      if(stage.any) progress.push(t('Gems ','Kristal ')+Math.min(stage.any,collected)+'/'+stage.any);
      if(iceTotal) progress.push(t('Ice ','Buz ')+(iceTotal-iceLeft)+'/'+iceTotal);
      const result=complete?t('Cleared','Tamamlandı'):t('Out of moves','Hamle bitti');
      finish({won:complete,summary:[label,result,...progress].join(' · ')});
    }
  }
  const batches=[...stones,shadows,lights,halos,chips,flares,motes,...ice];
  if(lightning) batches.push(charges,beams);
  function draw() {
    const width=canvas.clientWidth||800;
    const scale=clamp(Math.ceil(width*(globalThis.devicePixelRatio||1)/80)/10,1,2);
    if(canvas.width!==Math.round(800*scale)) renderer.setSize(Math.round(800*scale),Math.round(480*scale),false);
    for(const b of batches) b.count=0;
    const wave=reduced?0:clock;
    const hinting=idle>6 && (idle-6)%4<1.65 && (!selected || selected.size<2) && !preview?.size;
    const pulse=Math.sin(wave*6);
    if(lightning && flashTime>0) {
      beams.material.opacity=Math.min(1,flashTime*4)*(reduced?.25:1);
      for(const row of blastRows) stamp(beams,0,yOf(row),0,9,flashTime*2.1,1);
    }
    for(let i=0;i<COUNT;i++) {
      const kind=board[i];
      const focus=!busy && i===cursor;
      const match=!busy && (selected?.size>1 && selected.has(i));
      const swept=!busy && preview?.has(i%H) && !selected.has(i);
      const suggest=hinting && hint?.has(i);
      const bad=i===invalid && !!shake;
      let x=xOf(i),y=yOf(i),z=.005,dx=0,dy=0,dz=0,size=1;
      if(frost[i]) stamp(ice[frost[i]-1],x,y,0,.957,.957,1);
      const anim=animations[i];
      if(anim && !reduced) {
        if(anim.from!==undefined) {
          const alpha=clamp(1-busy/.53);
          const ease=alpha*alpha*(3-2*alpha);
          x+=(xOf(anim.from)-x)*(1-ease);
          y+=(yOf(anim.from)-y)*(1-ease);
          z+=Math.sin(Math.PI*alpha)*(.28+i%5*.12);
          dz=Math.sin(Math.PI*alpha)*1.2;
          size=1-.5*Math.sin(Math.PI*alpha);
        } else {
          const p=clamp((.3-busy)/(.15+.016*anim.distance));
          const fall=(1-p*p)*anim.distance;
          y+=fall;
          const bounce=clamp((.3-busy-(.15+.016*anim.distance))/.052);
          y+=Math.sin(Math.PI*bounce)*.05;
          if(anim.spawn) {
            size=clamp((3.27-y)*1.37);
            dy=.6*(1-p); dz=.42*(i%2?1:-1)*(1-p);
            if(size<.015) continue;
          }
          dx=-.2*Math.sin(Math.PI*p);
        }
      } else if(!reduced) {
        dx=.047*Math.sin(wave*1.35+i*.86);
        dy=.056*Math.cos(wave*1.14+i*.74);
        dz=.034*Math.sin(wave*1.65+i*2);
      }
      if(bad&&!reduced) x+=Math.sin(shake*74)*.074*shake/.3;
      if(focus||match||suggest||bad||swept) {
        const paint=bad?0xff714f:focus?0xffdd61:swept?0xffad2b:match?0x9ffffb:0x75b4d5;
        stamp(halos,x,y,-.113,1,1,1,0,0,0,paint);
        stamp(lights,x,y,-.098,1.3,1.35,1,0,0,0,bad?0xad1227:focus||swept?0xf4a300:0x00b5b6);
        z+=focus?.095:match?.056:.033;
        size+=focus?.055:match?.035:.02;
        if(!reduced) { size+=.015*pulse; dy+=.145*Math.sin(clock*4); }
      }
      stamp(shadows,x+.037,y-.055,-.148,size*.995,size*.98,1);
      stamp(stones[kind],x,y,z,size,size,size,dx,dy,dz);
      if(bolts.has(i)) stamp(charges,x,y,z+.13,size*(.88+.048*pulse),size*(.88+.048*pulse),1);
      // The highlight travels across the crown as it catches the key light.
      const glint=(wave*.52+i*.759)%4;
      if(glint<.62 && !anim || match) {
        const radius=match?.19:.205*Math.sin(Math.PI*glint/.62);
        stamp(flares,x-(kind===4?.071:.142),y+.115,z+.271,radius,radius,1,0,0,wave*.65);
      }
    }
    for(const p of debris) {
      const progress=p.age/p.life, s=1-progress;
      const x=p.x+p.vx*p.age,y=p.y+p.vy*p.age-4.1*p.age*p.age;
      const z=.35+Math.sin(progress*Math.PI)*.78;
      if(p.flash) stamp(flares,x,y,z,.28*s,.28*s,1,0,0,p.spin+progress*3);
      else stamp(chips,x,y,z,.079*s,.138*s,.072*s,p.spin+progress*5,progress*4,p.spin+progress*7,p.color);
    }
    for(let i=0;i<38;i++) {
      const y=((i*.674+wave*.107)%6.9)-3.45;
      const x=(i%2?1:-1)*(4.84+(i*.751)% .98);
      const s=.018+.054*(.5+.5*Math.sin(wave*2+i*.532));
      stamp(motes,x,y,.21,s,s,1,0,0,i,0xffd692);
    }
    shuffleButton.place(buttonX,240,(stage?1.28:1)*(buttonHover&&shuffleAvailable?1.08:1));
    toast.mesh.visible=messageTime>0;
    if(messageTime>0) {
      const p=1-messageTime/messageDuration;
      toast.mat.opacity=clamp((1-p)*4);
      toast.place(messageX,messageY-(reduced?0:p*38),reduced?1:1+.12*Math.sin(Math.PI*clamp(p*4)));
    }
    if(!reduced) keyLight.position.x=-4+Math.sin(wave*.86)*1.2;
    for(const b of batches) {
      b.instanceMatrix.needsUpdate=true;
      if(b.instanceColor) b.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  function dispose() {
    const assets=new Set();
    scene.traverse(mesh=>{
      if(mesh.geometry) assets.add(mesh.geometry);
      if(mesh.material) {
        assets.add(mesh.material);
        if(mesh.material.map) assets.add(mesh.material.map);
        if(mesh.material.envMap) assets.add(mesh.material.envMap);
      }
      if(mesh.isInstancedMesh) mesh.dispose();
    });
    for(const asset of assets) asset.dispose();
    renderer.dispose();
  }
  return {reset,update,draw,key,tap,hover,dispose};
}
