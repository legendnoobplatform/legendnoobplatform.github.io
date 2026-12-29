/* Orbit Break — the pilot flies along -Z. The chase camera is offset so the
   flight path and the next opening stay visible beside the ship. */
export function createFlight({canvas, THREE: T, effect, updateHud, finish, thrust, t,
  variant='endless',level=0,held=()=>false}) {
  const TAU = Math.PI * 2;
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const combat=variant==='tour';
  const mission=combat?clamp(Math.floor(Number(level)||0),0,3):0;
  const random = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const rand = random(315147+mission*1137);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const mobile = globalThis.matchMedia?.('(max-width: 650px)').matches;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false});
  const resolution = mobile ? 1 : 1.5;
  renderer.setSize(800 * resolution, 480 * resolution, false);
  const world = new T.Scene();
  const camera = new T.PerspectiveCamera(51, 5/3, .12, 115);
  world.fog = new T.FogExp2(0x241950, .022);
  const v = new T.Vector3();
  const body = new T.Object3D();
  const palettes = [
    {name:t('Amethyst','Ametist'), rock:0x9586c8, rim:0x9093ff, haze:0x241950, accent:'#87f6ff'},
    {name:t('Ember','Kor'), rock:0xc77e8a, rim:0xff805d, haze:0x511b3d, accent:'#ffb487'},
    {name:t('Glacier','Buzul'), rock:0x72b4cf, rim:0x59ffec, haze:0x102b54, accent:'#79ffdc'},
    {name:t('Eclipse','Tutulma'), rock:0xc986cc, rim:0xff6df1, haze:0x421653, accent:'#ffadfa'}
  ];
  world.add(new T.HemisphereLight(0xf3f3ff, 0x655ab0, 1.38));
  function light(color, intensity, x, y, z) {
    const sun = new T.DirectionalLight(color, intensity);
    sun.position.set(x,y,z);
    world.add(sun);
    return sun;
  }
  light(0xffedde, 2.05, -7, 5, -3);
  const rim = light(0x9093ff, 2.25, 2, 2, -6);
  light(0x95caff, .8, 4, 2, 5);

  function surface(w, h) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el;
  }
  function texture(el) {
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  function glowSpot(ctx, x, y, radius, color, mid) {
    const g = ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0, color);
    if (mid) g.addColorStop(.32,mid);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }

  // Bake gas clouds and the banded, ringed planet into a single sky texture.
  // The distant sky needs no per-frame noise shader or external images.
  function makeSky() {
    const sky = surface(1600,960);
    const ctx = sky.getContext('2d');
    const clouds = surface(800,480);
    const cc = clouds.getContext('2d');
    const pixels = cc.createImageData(800,480);
    const values = Float32Array.from({length:65536}, rand);
    function noise(x,y) {
      const a = Math.floor(x), b = Math.floor(y);
      let u = x-a, w = y-b;
      u = u*u*(3-2*u);
      w = w*w*(3-2*w);
      const i = a&255, j = (a+1)&255, k = (b&255)*256, l = ((b+1)&255)*256;
      return (values[i+k]*(1-u)+values[j+k]*u)*(1-w) + (values[i+l]*(1-u)+values[j+l]*u)*w;
    }
    for (let y=0,p=0; y<480; y++) for (let x=0; x<800; x++) {
      const w = noise(x/140,y/120);
      let u = x/112+w*1.8, j = y/98+noise(y/111,x/151)*1.6;
      let f = 0, weight=.54;
      for (let i=0;i<6;i++) {
        f += weight*noise(u,j);
        u=u*2.12+12;
        j=j*2.07+4;
        weight*=.54;
      }
      const a = (y+x*.51-416 + w*105) / 75;
      const band = (y-x*.3-107 + w*103) / 112;
      const blue = Math.pow(f,3.2)*Math.exp(-a*a)*2.65;
      const purple = Math.pow(f,2.6)*Math.exp(-band*band)*1.75;
      const shade = 1 - Math.pow((x-420)/740,2) - Math.pow((y-145)/520,2);
      const dust = (rand()-.5)*5;
      const r=8 + purple*94 + blue*9, g=9 + blue*153 + purple*26, b=34 + blue*254 + purple*180;
      pixels.data[p++] = (mission===1?r*.54:mission===2?b:mission===3?b*.82:r)*shade + dust;
      pixels.data[p++] = (mission===1?b*.82:mission===2?g*.65:mission===3?r*.37:g)*shade + dust;
      pixels.data[p++] = (mission===2?r*1.3:mission===3?r*1.5+g*.25:b)*shade + dust;
      pixels.data[p++] = 255;
    }
    cc.putImageData(pixels,0,0);
    ctx.drawImage(clouds,0,0,1600,960);
    ctx.scale(2,2);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<2050;i++) {
      const x=rand()*800,y=rand()*480,r=.24+Math.pow(rand(),8)*.95;
      ctx.fillStyle = rand()<.34 ? '#bd9eff' : '#b1e1ff';
      ctx.globalAlpha = rand()*.77+.18;
      ctx.fillRect(x,y,r,r);
      if (i%38===0) {
        glowSpot(ctx,x,y,r*8+3,'#c1dfff','#5344aa88');
        ctx.fillRect(x-.3,y-3.7,.6,7.4);
        ctx.fillRect(x-3.2,y-.3,6.4,.6);
      }
    }
    ctx.globalAlpha=1;
    const orbits=[
      [158,154,-.34,1,'#9f71ff','#9442ffe0'],
      [680,122,.32,1.47,'#57d3ff','#167de9cc'],
      [118,363,-.45,1.87,'#ffb884','#ff612688'],
      [574,114,-.27,.94,'#ff9165','#ff493ee0']
    ];
    const [px,py,roll,size,core,aura]=orbits[mission];
    ctx.translate(px,py);
    ctx.rotate(roll);
    ctx.scale(size,size);
    glowSpot(ctx,0,0,178,core,aura);
    ctx.globalCompositeOperation='source-over';
    function rings(start) {
      for(let i=122;i<208;i+=.65) {
        if((i>136 && i<142) || (i>176 && i<184) || (i>191 && i<201)) continue;
        ctx.globalAlpha=(.24+rand()*.64)*(i<151?.52:i>190?.62:1);
        ctx.strokeStyle=mission===2?(rand()<.52?'#ffc167':'#ffbe99'):(rand()<.52?'#ad7ff5':'#dabafa');
        ctx.lineWidth=i%7<1?1.3:.72;
        ctx.beginPath();
        ctx.ellipse(0,0,i,i*.207,0,start,start+Math.PI);
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    if(mission%2===0) rings(Math.PI);
    // Sphere normals, atmospheric rim and warped latitudes.
    const disc = surface(440,440);
    const dc = disc.getContext('2d');
    const map = dc.createImageData(440,440);
    for (let y=0,i=0;y<440;y++) for (let x=0;x<440;x++,i+=4) {
      const nx=(x-219.5)/220, ny=(y-219.5)/220;
      const d=1-nx*nx-ny*ny;
      if (d<0) continue;
      const nz=Math.sqrt(d);
      const latitude=ny+.16*nz+noise(nx*4,ny*8)*.067+noise(nx*16,ny*30)*.025;
      const f=noise(nx*2,latitude*17)*.49 + noise(nx*6,latitude*45)*.33 +
              noise(nx*19,latitude*100)*.18+rand()*.055;
      const sun=clamp(.26-.58*nx-.84*ny+.17*nz,0,1.2);
      const band=sun*(.28+f*1.03);
      const air=Math.pow(1-nz,3.7);
      const r=24+band*190+air*115, g=12+band*118+air*111+sun*sun*sun*22;
      const b=55+band*227+air*186+f*22;
      map.data[i]=mission===1?g:mission===2?b:mission===3?r*.12+air*310:r;
      map.data[i+1]=mission===1?r*1.16:mission===3?g*.08+air*132:g;
      map.data[i+2]=mission===2?g*.54:mission===3?b*.14+air*78:b;
      map.data[i+3]=255;
    }
    dc.putImageData(map,0,0);
    ctx.drawImage(disc,-110,-110,220,220);
    if(mission%2===0) rings(0);
    ctx.globalCompositeOperation='lighter';
    ctx.translate(-32,-106);
    glowSpot(ctx,0,0,68,'#ffffdf','#ff6c665c');
    glowSpot(ctx,0,0,20,'#fffbe0','#ffb580');
    ctx.scale(1,.035);
    glowSpot(ctx,0,0,108,'#ffffdd','#ffbc74a6');
    return texture(sky);
  }
  const sky = makeSky();
  world.background=sky;
  const flareCanvas=surface(96,96);
  glowSpot(flareCanvas.getContext('2d'),48,48,48,'#ffffff','#ffffff66');
  const flare = texture(flareCanvas);
  const resources = new Set([sky,flare]);
  function track(resource) {
    resources.add(resource);
    return resource;
  }
  function glow(parent,x,y,z,r,color,opacity=1) {
    const mat=track(new T.SpriteMaterial({map:flare, color, opacity, transparent:true,
      blending:T.AdditiveBlending, depthWrite:false, fog:false}));
    const lamp=new T.Sprite(mat);
    lamp.position.set(x,y,z);
    lamp.scale.set(r,r,1);
    parent.add(lamp);
    return lamp;
  }
  function mesh(parent, geo, mat, x=0,y=0,z=0) {
    const obj=new T.Mesh(track(geo),track(mat));
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const alloy = new T.MeshPhongMaterial({vertexColors:true, flatShading:true, side:T.DoubleSide,
    specular:0x585680,shininess:35});
  const lit = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide});
  // Batch small, individually colored panels to keep the draw count low.
  function panels() {
    const coords=[], rgb=[];
    const col=new T.Color();
    function face(color,...points) {
      col.set(color);
      for (let i=2;i<points.length;i++) {
        coords.push(...points[0],...points[i-1],...points[i]);
        for(let k=0;k<3;k++) rgb.push(col.r,col.g,col.b);
      }
    }
    function box(color,x,y,z,w,h,d) {
      const l=x-w/2,r=x+w/2,u=y+h/2,b=y-h/2,n=z-d/2,f=z+d/2;
      face(color,[l,u,n],[l,u,f],[r,u,f],[r,u,n]);
      face(color,[l,b,f],[l,b,n],[r,b,n],[r,b,f]);
      face(color,[l,b,f],[r,b,f],[r,u,f],[l,u,f]);
      face(color,[r,b,n],[l,b,n],[l,u,n],[r,u,n]);
      face(color,[l,b,n],[l,b,f],[l,u,f],[l,u,n]);
      face(color,[r,b,f],[r,b,n],[r,u,n],[r,u,f]);
    }
    function geometry() {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.computeVertexNormals();
      return track(geo);
    }
    return {face,box,geometry};
  }

  const ship = new T.Group();
  world.add(ship);
  const jets=[];
  function buildShip() {
    const hull = panels(), lights = panels();
    const white=0xf1f5ff, pearl=0xcbd7ff, steel=0x697ba9, dark=0x172344;
    // Cross sections along the fuselage, from the nose to the engine deck.
    const stations = [
      [-2.58,.025,.04,-.035],[-1.27,.345,.23,-.125],
      [-.39,.52,.32,-.25],[.74,.65,.28,-.24],[1.25,.54,.22,-.18]
    ];
    for(const s of [-1,1]) {
      for(let i=1;i<stations.length;i++) {
        const [z,w,h,b]=stations[i-1],[Z,W,H,B]=stations[i];
        hull.face(white,[0,h,z],[s*w*.72,h*.88,z],[s*W*.72,H*.88,Z],[0,H,Z]);
        hull.face(pearl,[s*w*.72,h*.88,z],[s*w,.01,z],[s*W,.01,Z],[s*W*.72,H*.88,Z]);
        hull.face(i===1?steel:dark,[s*w,.01,z],[s*w*.8,b,z],[s*W*.8,B,Z],[s*W,.01,Z]);
        hull.face(steel,[s*w*.8,b,z],[0,b,z],[0,B,Z],[s*W*.8,B,Z]);
      }
      // Swept delta wings, inlaid identification stripes, raised wing tips.
      const a=[s*.36,.05,-1],b=[s*2.48,-.075,1.34],c=[s*2.42,-.08,1.56],d=[s*.43,.025,.98];
      const low=([x,y,z])=>[x,y-.115,z];
      hull.face(dark,a,b,c,d);
      hull.face(steel,a,low(a),low(b),b);
      hull.face(dark,b,low(b),low(c),c);
      hull.face(steel,c,low(c),low(d),d);
      hull.face(steel,low(a),low(b),low(c),low(d));
      const wingPoint=(u,w)=>[s*(.47+1.94*u), .07-.13*u, (-.8+2.15*u)*(1-w)+(.94+.53*u)*w];
      for (const [u0,u1,color] of [[0,.16,pearl],[.174,.45,white],[.46,.66,0x14bdf0],[.67,.93,white],[.94,1,steel]]) {
        hull.face(color,wingPoint(u0,0),wingPoint(u1,0),wingPoint(u1,1),wingPoint(u0,1));
      }
      hull.face(white,[s*2.3,-.06,1.19],[s*2.5,.34,1.46],[s*2.55,.35,1.75],[s*2.38,-.06,1.55]);
      lights.face(0x53efff,[s*2.34,-.06,1.56],[s*2.53,.35,1.75],[s*2.58,.35,1.76],[s*2.43,-.06,1.58]);
      glow(ship,s*2.46,.11,1.65,.62,0x00eaff);
      // Two stepped exhaust nacelles and their ceramic heat shields.
      hull.box(pearl,s*.53,.09,.87,.5,.39,1.06);
      hull.box(dark,s*.55,.3,.84,.32,.04,.78);
      for (let i=0;i<4;i++) hull.box(steel,s*.55,.33,.58+i*.15,.29,.04,.057);
      lights.box(0xff394c,s*.56,.225,1.41,.26,.07,.05);
      hull.face(white,[s*.71,.16,.2],[s*.88,.57,.96],[s*.92,.57,1.43],[s*.76,.16,1.24]);
      for (const [r,d,z,color] of [[.34,.55,1.28,dark],[.332,.18,1.46,steel],[.31,.135,1.62,dark],[.272,.04,1.69,0x219cff],[.204,.04,1.72,0xdbffff]]) {
        const mat = z<1.65?new T.MeshPhongMaterial({color,flatShading:true}):new T.MeshBasicMaterial({color});
        const ring=mesh(ship,new T.CylinderGeometry(r,r,d,12),mat,s*.43,-.045,z);
        ring.rotation.x=Math.PI/2;
      }
      const jet=glow(ship,s*.43,-.045,1.82,1.58,0x00afff);
      jets.push(jet);
    }
    hull.box(dark,0,.01,1.22,.68,.38,.09);
    hull.box(steel,0,.25,1.03,.36,.12,.62);
    lights.box(0xff6051,0,.26,1.36,.24,.055,.045);
    mesh(ship,hull.geometry(),alloy);
    mesh(ship,lights.geometry(),lit);
    const canopy = mesh(ship,new T.SphereGeometry(1,14,10),
      new T.MeshPhongMaterial({color:0x1364bf,emissive:0x03264c,specular:0xbefaff,shininess:18}),0,.27,-.53);
    canopy.scale.set(.34,.325,.838);
    canopy.rotation.x=-.07;
    const rimMat=new T.MeshPhongMaterial({color:0x17274d});
    const base=mesh(ship,new T.SphereGeometry(1,14,8),rimMat,0,.237,-.53);
    base.rotation.x=-.07;
    base.scale.set(.39,.2,.9);
    const brace=mesh(ship,new T.TorusGeometry(.339,.03,5,20,Math.PI),rimMat,0,.284,-.25);
    brace.scale.y=.97;
  }
  buildShip();

  // Two tapered ribbons follow the actual position of the engines across turns.
  const strands = [];
  const trailMat = track(new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  for(const side of [-1,1]) {
    const geo=new T.BufferGeometry(), idx=[];
    const pos = new T.BufferAttribute(new Float32Array(33*6*3),3);
    const color = new T.BufferAttribute(new Float32Array(33*6*4),4);
    const samples = Array.from({length:33},()=>new T.Vector3());
    for(let i=0;i<=32;i++) {
      const power=1-i/32;
      for(let j=0;j<6;j++) {
        const k=i*6+j;
        const c=Math.min(j,5-j);
        color.setXYZW(k,c===2?power*.95:0,c===2?1:.46,1,c===0?0:power*(c===2?1:.59));
        if(i<32 && j<5) idx.push(k,k+6,k+1,k+1,k+6,k+7);
      }
    }
    geo.setIndex(idx);
    geo.setAttribute('position',pos);
    geo.setAttribute('color',color);
    const trail=mesh(world,geo,trailMat);
    trail.frustumCulled=false;
    strands.push({side,pos,samples});
  }
  const offsets=[-1,-.55,-.25,.25,.55,1];
  function jetTrails(dt,init) {
    const length=(boost?4.65:3.25)*(1+.026*Math.sin(time*46))*ship.scale.x;
    ship.updateMatrixWorld();
    for(const {side,pos,samples} of strands) {
      const f=1-Math.exp(-dt*65);
      samples[0].set(side*.43,-.045,1.73).applyMatrix4(ship.matrixWorld);
      for(let i=1;i<33;i++) {
        if(init) samples[i].copy(samples[0]);
        else samples[i].lerp(samples[i-1],f);
      }
      for(let i=0;i<=32;i++) {
        const w=.44*ship.scale.x*(1-.88*i/32)*(1+Math.sin(i*.85-time*32)*.06);
        const p=samples[i];
        for(let j=0;j<6;j++) {
          const d=offsets[j]*w;
          pos.setXYZ(i*6+j,p.x-d*.45,p.y+d*.89,p.z+length*i/32);
        }
      }
      pos.needsUpdate=true;
    }
  }

  // The frames pull apart after a pass. The luminous inside edge is the
  // collision plane. Rocks attached to the frame sit outside this boundary.
  const frame=panels(), lamps=panels();
  frame.box(0x24274c,0,.22,0,6.58,.28,.36);
  frame.box(0x7281ae,0,.34,0,6.21,.115,.34);
  lamps.box(0xffffff,0,.07,.16,6.38,.105,.13);
  for(const side of [-1,1]) {
    for(let n=0;n<3;n++) {
      frame.box(0x444867,side*(2.93-.38*n),.21,.19,.15,.27,.11);
      lamps.box(0xffffff,side*(2.93-.38*n),.23,.25,.055,.16,.03);
    }
    frame.box(0x464876,side*3.31,.27,0,.55,.84,.67);
    frame.box(0xa3a7cf,side*3.29,.26,.32,.39,.62,.14);
    lamps.box(0xffffff,side*3.29,.16,.41,.21,.38,.04);
  }
  for(let i=-1;i<=1;i++) {
    const x=i*.49;
    lamps.face(0xffffff,[x-.21,.31,.192],[x,.16,.192],[x,.25,.192],[x-.21,.40,.192]);
    lamps.face(0xffffff,[x,.16,.192],[x+.21,.31,.192],[x+.21,.40,.192],[x,.25,.192]);
  }
  const frameGeo=frame.geometry();
  const lampGeo=lamps.geometry();
  const starPanels=panels();
  for(let i=0;i<8;i++) {
    const ray=n=>{
      const a=n*TAU/8, r=n%2?.21:.52;
      return [Math.cos(a)*r,Math.sin(a)*r*1.22,0];
    };
    starPanels.face([0xffee7f,0xffffed,0xffd538,0xffa51d][i%4],[0,0,.28],ray(i),ray(i+1));
    starPanels.face(0xffa622,[0,0,-.25],ray(i),ray(i+1));
  }
  const starGeo=starPanels.geometry();
  function makeGate() {
    const root=new T.Group();
    const halves=[];
    const beam=track(new T.MeshBasicMaterial({color:0x65efff,side:T.DoubleSide}));
    for(const sign of [-1,1]) {
      const part=new T.Group();
      part.rotation.z=sign<0?Math.PI:0;
      mesh(part,frameGeo,alloy);
      mesh(part,lampGeo,beam);
      const bloom=glow(part,0,.09,.31,1,0x00cfff,.6);
      bloom.scale.set(8.8,.81,1);
      root.add(part);
      halves.push({part,sign,bloom});
    }
    const gem=mesh(root,starGeo,lit);
    const halo=glow(root,0,0,-.05,2.72,0xff9800,.95);
    world.add(root);
    return {root,halves,beam,gem,halo};
  }
  const rowCount=5, spacing=14.2;
  const rows=Array.from({length:combat?0:rowCount},makeGate);

  // Faceted rocks are instanced together, including the pieces flanking each gate.
  const geoRock=track(new T.IcosahedronGeometry(1,1));
  const coords=geoRock.getAttribute('position');
  const shades=[];
  for (let i=0;i<coords.count;i++) {
    v.fromBufferAttribute(coords,i);
    const p=Math.sin(6*v.y+3*v.z)*Math.cos(8*v.x-2*v.y);
    const k=.84+p*.21+Math.sin(5*v.z)*.095;
    coords.setXYZ(i,v.x*k,v.y*k,v.z*k);
    const shade=.62+.25*p+.13*rand();
    shades.push(shade,shade,shade*1.08);
  }
  geoRock.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  geoRock.computeVertexNormals();
  const rockMat=track(new T.MeshPhongMaterial({flatShading:true,color:palettes[0].rock,
    specular:0x15121c,vertexColors:true}));
  const beltSize=112;
  const belt=Array.from({length:beltSize},(_,i)=>{
    const side=i%2?1:-1;
    const overhead=i%5===0;
    const r=.21+rand()**2*1.92;
    return {
      x: overhead?rand()*23-12:side*(r+5.65+rand()*14),
      y: overhead?(rand()<.5?-1:1)*(r+7+rand()*4):rand()*23-11,
      z:-rand()*78,r,rate:(rand()-.5)*.7,phase:rand()*TAU
    };
  });
  const rocks=new T.InstancedMesh(geoRock,rockMat,beltSize+rows.length*8);
  rocks.frustumCulled=false;
  rocks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  world.add(rocks);
  function placeRock(index,x,y,z,r,a) {
    body.position.set(x,y,z);
    body.rotation.set(a*.75,a,a*.43);
    body.scale.set(r*1.17,r,r*.91);
    body.updateMatrix();
    rocks.setMatrixAt(index,body.matrix);
  }
  function asteroidField() {
    let n=0;
    for(const chunk of belt) {
      const z=9-((9-chunk.z-distance*.79)%87+87)%87;
      const appear = clamp((z+78)/11,0,1);
      const x=combat?Math.sign(chunk.x)*(Math.abs(chunk.x)+10):chunk.x;
      placeRock(n++,x,chunk.y,z,chunk.r*appear,chunk.phase+chunk.rate*time);
    }
    for(const row of rows) {
      const growth=clamp((row.z+spacing*rowCount)/10,0,1);
      const spin=row.index*2.3+time*.14;
      for(const sign of [-1,1]) {
        const gap=row.edge;
        for(const s of [-1,1]) {
          placeRock(n++,s*3.64,row.y+sign*(gap+1.35),row.z-.33,1.28*growth,s*spin+sign);
          placeRock(n++,s*1.31,row.y+sign*(gap+1.55),row.z-.26,1.35*growth,s*spin-sign);
        }
      }
    }
    rocks.instanceMatrix.needsUpdate=true;
  }
  // Deep space dust streaks convey forward motion between gates.
  const dustGeo=track(new T.BufferGeometry());
  const streaks=Array.from({length:136},()=>({
    x:(rand()-.5)*34,y:(rand()-.5)*23,z:rand()*46,length:.16+rand()*.8
  }));
  const dustCoords=new T.BufferAttribute(new Float32Array(streaks.length*6),3);
  dustGeo.setAttribute('position',dustCoords);
  const dust=new T.LineSegments(dustGeo,track(new T.LineBasicMaterial({
    color:0x8bcaff,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false
  })));
  dust.frustumCulled=false;
  dust.visible=!reduced;
  world.add(dust);
  function updateDust() {
    let i=0;
    for(const p of streaks) {
      const z=(distance*1.4+p.z)%46-37;
      dustCoords.setXYZ(i++,p.x,p.y,z);
      dustCoords.setXYZ(i++,p.x,p.y,z+p.length);
    }
    dustCoords.needsUpdate=true;
  }

  // HUD is independent of the WebGL framebuffer. Moving a small marker should
  // not require a full-resolution texture upload on every phone frame.
  const hud=surface(800*resolution,480*resolution);
  hud.className='flight-hud';
  hud.setAttribute('aria-hidden','true');
  Object.assign(hud.style,{position:'absolute',inset:'0',pointerEvents:'none'});
  const ui=hud.getContext('2d');
  ui.scale(resolution,resolution);
  const vignette=ui.createRadialGradient(400,235,105,400,235,470);
  vignette.addColorStop(0,'#04061a00');
  vignette.addColorStop(.74,'#03081b12');
  vignette.addColorStop(1,'#03031682');
  const sparks=Array.from({length:26},()=>({
    angle:rand()*TAU, speed:54+rand()*128, size:rand()*2.6+1
  }));
  let time, distance, playerY, velocity, boost, score, gates, combo, shield;
  let started, over, nextIndex, lastY, flash, notice, reward, impactY, phase;
  const speed=()=>Math.min(15.4,8+gates*.23);
  const sector=()=>Math.floor(gates/6);
  const palette=()=>palettes[sector()%palettes.length];
  const startCourse=[.55,-1.2,1.18,.2,2.05,-.72];
  function prepare(row,z) {
    const i=nextIndex++;
    const span=Math.min(5.9,4+i*.06);
    const y=startCourse[i] ?? clamp(lastY+(rand()-.5)*span,-2.55,2.55);
    lastY=y;
    Object.assign(row,{
      index:i,z,base:y,y,passed:false,half:Math.max(1.52,2.69-.043*i),
      swing:i>=12&&i%3!==1?Math.min(.58,.24+i*.01):0
    });
  }
  function flyThrough(row) {
    const delta=Math.abs(playerY-row.y);
    const missed=delta>row.half;
    if(missed && !shield) {
      over=true;
      effect('crash');
      finish();
      return;
    }
    row.passed=true;
    gates++;
    score+=50;
    flash=.83;
    impactY=playerY;
    if(missed) {
      // Apply a small corrective impulse to return from an edge of the course.
      shield=false;
      combo=0;
      velocity=Math.sign(row.y-playerY)*2.5;
      notice=t('Shield depleted','Kalkan tükendi');
      reward='hit';
      effect('crash');
    } else if(delta<.93) {
      score+=100;
      combo++;
      notice='+150';
      reward='star';
      if(combo===3) {
        combo=0;
        if(shield) {
          score+=150;
          notice=t('Triple  +300','Üçlü  +300');
        } else {
          shield=true;
          notice=t('Shield restored  +150','Kalkan doldu  +150');
        }
      }
      effect('collect');
    } else {
      combo=0;
      notice='+50';
      reward='clear';
      effect('button');
    }
    updateHud(score,gates);
  }
  function advance(dt) {
    if(started) {
      const dz=dt*speed();
      distance+=dz;
      velocity+=(boost?17.6:-15.3)*dt;
      velocity*=Math.exp(-2.6*dt);
      playerY=clamp(playerY+velocity*dt,-4.75,4.75);
      if(Math.abs(playerY)>=4.75) velocity=0;
      for(const row of rows) {
        row.z+=dz;
        row.y=row.base+row.swing*Math.sin(time*1.47+row.index);
        if(row.z>=0 && !row.passed) {
          flyThrough(row);
          if(over) return;
        }
      }
      if(rows[0].z>=6) {
        const recycled=rows.shift();
        prepare(recycled,rows.at(-1).z-spacing);
        rows.push(recycled);
      }
    }
    flash=Math.max(0,flash-dt);
    time+=dt;
  }
  const targetRock=new T.Color(), targetRim=new T.Color(), targetFog=new T.Color();
  function pose(dt, init=false) {
    const active=rows.find(row=>!row.passed);
    const skin=palette();
    const blend=init?1:1-Math.exp(-dt*1.65);
    rockMat.color.lerp(targetRock.set(skin.rock),blend);
    rim.color.lerp(targetRim.set(skin.rim),blend);
    world.fog.color.lerp(targetFog.set(skin.haze),blend);
    for(const row of rows) {
      const near=row===active;
      const fade=clamp(1-row.z*.29,0,1);
      row.root.position.set(0,row.y,row.z);
      row.edge=row.half+Math.max(row.z,0)*1.9;
      row.root.visible=fade>0;
      row.gem.visible=!row.passed;
      row.gem.rotation.y=.38+Math.sin(time*2.15+row.index)*.36;
      row.gem.rotation.z=.14*Math.sin(time*2.7);
      row.gem.scale.setScalar(near?1.08:1);
      row.halo.visible=!row.passed;
      row.halo.material.opacity=near?.85+.12*Math.sin(time*5):.4;
      row.beam.color.set(!near?0x568abf:Math.abs(playerY-row.y)>row.half?0xff735d:0x76ffff);
      for(const {part,sign,bloom} of row.halves) {
        part.position.y=sign*row.edge;
        part.scale.setScalar(fade);
        bloom.visible=near;
        bloom.material.color.copy(row.beam.color);
      }
    }
    const idle=started || reduced?0:Math.sin(time*1.9)*.12;
    ship.position.set(0,playerY+idle,0);
    const shake=reduced?0:reward==='hit'?Math.max(flash-.48,0):0;
    const turn=1-Math.exp(-dt*9);
    if(init) ship.rotation.set(0,0,0);
    ship.rotation.x+=(velocity*.039-ship.rotation.x)*turn;
    ship.rotation.z+=(-.09-velocity*.027+.033*Math.sin(time*1.9)-ship.rotation.z)*turn;
    ship.rotation.y=.016*Math.sin(time*1.3)+shake*Math.sin(time*68)*.24;
    for(const jet of jets) jet.scale.setScalar((boost?1.92:1.52)+.06*Math.sin(time*35));
    camera.position.set(5.9+shake*.33*Math.sin(time*70),2.42+playerY*.53,8.1);
    camera.rotation.set(-.118,.35,0,'YXZ');
    camera.updateMatrixWorld();
    jetTrails(dt,init);
    asteroidField();
    if(!reduced) updateDust();
  }
  function reset() {
    time=distance=playerY=velocity=score=gates=combo=nextIndex=lastY=flash=impactY=0;
    shield=true;
    started=over=boost=false;
    notice=reward='';
    phase=rand()*TAU;
    for(let i=0;i<rows.length;i++) prepare(rows[i],-spacing*(i+1));
    pose(0,true);
    updateHud(0,0);
  }
  function update(dt) {
    if(over) return;
    boost=started&&thrust();
    const elapsed=Math.min(.25,Math.max(0,dt));
    let left=elapsed;
    while(left>0 && !over) {
      const step=Math.min(1/90,left);
      advance(step);
      left-=step;
    }
    pose(elapsed);
  }
  function project(x,y,z) {
    v.set(x,y,z).project(camera);
    return [(v.x+1)*400,(1-v.y)*240];
  }
  function polygon(color,...points) {
    ui.fillStyle=color;
    ui.beginPath();
    for(const [x,y] of points) ui.lineTo(x,y);
    ui.closePath();
    ui.fill();
  }
  function wording(value,x,y,color,size,align='left') {
    ui.fillStyle=color;
    ui.font='800 '+size+'px Inter, system-ui, sans-serif';
    ui.textAlign=align;
    ui.fillText(value,x,y);
  }
  function drawMarkers() {
    const row=rows.find(r=>!r.passed);
    if(!row || over) return;
    const [x,y]=project(0,playerY,row.z);
    const [sx,sy]=project(0,row.y,row.z);
    const [ax,ay]=project(0,playerY,-2.38);
    const safe=Math.abs(playerY-row.y)<row.half;
    const ok=Math.abs(playerY-row.y)<.93;
    const color=!safe?'#ff9074':ok?'#fff3b3':'#97faff';
    const r=Math.min(30,Math.max(15,392/(9.6-row.z)));
    const strength=clamp((-row.z-.65)/3,0,1);
    ui.save();
    ui.globalAlpha=strength;
    ui.shadowColor='#030521';
    ui.shadowBlur=4;
    ui.strokeStyle=color;
    ui.lineWidth=1.7;
    if(row.z<-3.8) {
      ui.beginPath();
      ui.moveTo(ax,ay);
      ui.lineTo(x,y);
      ui.setLineDash([2,6]);
      ui.stroke();
      ui.setLineDash([]);
    }
    // Brackets mark the ship's height at the gate, not the screen center.
    for(const sign of [-1,1]) {
      const theta=sign<0?Math.PI:0;
      ui.beginPath();
      ui.arc(x,y,r,theta-.61,theta+.61);
      ui.moveTo(x+sign*r,y);
      ui.lineTo(x+sign*(r+7),y);
      ui.stroke();
    }
    if(!ok) {
      const d=Math.sign(sy-y);
      polygon(color,[x-5,y+4*d],[x+5,y+4*d],[x,y+11*d]);
    }
    // A subtle pulse around the active star sets it apart from distant stars.
    if(!reduced && !ok) {
      const wave=(time*1.2)%1;
      ui.globalAlpha=strength*(1-wave)*.52;
      ui.strokeStyle='#ffda68';
      ui.lineWidth=1.5;
      ui.beginPath();
      ui.arc(sx,sy,r*(.8+.75*wave),0,TAU);
      ui.stroke();
    }
    ui.restore();
  }
  function drawReward() {
    if(flash<=0) return;
    const [x,y]=project(0,impactY,0);
    const age=.83-flash;
    const hit=reward==='hit';
    const ink=hit?'#ff987b':reward==='star'?'#ffe177':'#9defff';
    ui.save();
    ui.globalAlpha=clamp(flash*4,0,1);
    if(!reduced) {
      if(reward!=='clear') for(const spark of sparks) {
        const d=40+spark.speed*age;
        const a=spark.angle+phase;
        ui.fillStyle=ink;
        ui.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d*.67,spark.size,spark.size);
      }
      if(hit || age<.33) {
        ui.strokeStyle=hit?'#8ae4ffce':'#9affff8f';
        ui.lineWidth=2.2;
        ui.beginPath();
        ui.ellipse(x,y,62+age*165,35+age*112,-.12,0,TAU);
        ui.stroke();
      }
    }
    ui.shadowColor='#050718';
    ui.shadowBlur=6;
    wording(notice,x+24,Math.max(89,y-63-(reduced?0:age*47)),ink,21,'center');
    ui.restore();
  }
  function draw() {
    renderer.render(world,camera);
    ui.clearRect(0,0,800,480);
    ui.fillStyle=vignette;
    ui.fillRect(0,0,800,480);
    drawMarkers();
    drawReward();
    const color=shield?'#85faff':'#ffa28e';
    const plate='#080e2ad9';
    polygon(plate,[16,15],[249,15],[235,60],[16,60]);
    polygon(color,[16,15],[19,15],[19,60],[16,60]);
    polygon(color,[30,28],[40,24],[50,28],[49,41],[40,50],[31,41]);
    polygon('#161b38',[33,30],[40,27],[47,30],[46,40],[40,46],[34,40]);
    if(shield) polygon(color,[36,32],[40,30],[44,32],[43,39],[40,43],[37,39]);
    else polygon(color,[34,44],[32,41],[46,29],[48,32]);
    wording(shield?t('Shield','Kalkan'):t('Empty','Boş'),59,44,color,18);
    for(let i=0;i<3;i++) {
      const x=155+i*28;
      polygon(i<combo?'#ffdf6a':'#626a92',[x,27],[x+8,37],[x,47],[x-8,37]);
      if(i>=combo) polygon(plate,[x,31],[x+5,37],[x,43],[x-5,37]);
    }
    const ink=palette().accent;
    polygon(plate,[548,15],[784,15],[784,60],[562,60]);
    wording(String(sector()+1).padStart(2,'0')+'  /  '+palette().name,766,40,ink,18,'right');
    for(let i=0;i<6;i++) {
      ui.fillStyle=i<gates%6?ink:'#454d74';
      ui.fillRect(580+i*32,48,26,3);
    }
    if(!started) {
      polygon('#070b25ed',[117,389],[696,389],[679,448],[100,448]);
      polygon('#74f9ff',[117,389],[122,389],[105,448],[100,448]);
      wording(t('Hold Space, ↑ or touch to launch','Başlatmak için Boşluk, ↑ veya ekrana basılı tut'),400,415,'#f6fbff',20,'center');
      wording(t('Hold to climb   /   Release to dive','Yükselmek için basılı tut   /   Alçalmak için bırak'),400,437,'#99eaff',15,'center');
    }
  }
  function launch() {
    if(!started && !over) {
      started=true;
      velocity=1.3;
    }
  }
  function key(code) {
    if(code==='ArrowUp'||code==='Space') launch();
  }
  function dispose() {
    hud.remove();
    rocks.dispose();
    for(const resource of resources) resource.dispose();
    renderer.dispose();
  }
  // The tour shares the fighter, engine trails and sky renderer with endless
  // flight. It has its own camera, controls, threats, waves and win conditions.
  function createSquadron() {
    const names=[
      t('First Contact','İlk Temas'),t('Ice Run','Buz Geçidi'),
      t('Blackout','Karartma'),t('Dreadnought','Dev Savaş Gemisi')
    ];
    const goals=[6,10,3,3];
    const needed=goals[mission];
    const skin=palettes[[0,2,1,3][mission]];
    rockMat.color.set(skin.rock);
    rim.color.set(skin.rim);
    world.fog.color.set(skin.haze);
    world.fog.density=.012;
    ship.scale.setScalar(.59);
    const muzzleLight=new T.PointLight(0x38dfff,0,5);
    const blastLight=new T.PointLight(0xff611b,0,12);
    const shieldLight=new T.PointLight(0xff563a,0,6);
    ship.add(muzzleLight,shieldLight);
    muzzleLight.position.set(0,.76,-.7);
    shieldLight.position.set(0,1.15,1.3);
    world.add(blastLight);
    const gunLights=[-1,1].map(s=>glow(ship,s*1.3,.04,-.09,1.43,0x42eaff,0));
    const weapon=panels();
    for(const s of [-1,1]) {
      weapon.box(0x293354,s*1.3,.02,.65,.14,.15,1.11);
      weapon.box(0xa9c8ee,s*1.3,.04,.29,.19,.15,.52);
      weapon.box(0x2e3e62,s*1.3,.04,-.03,.11,.12,.25);
    }
    mesh(ship,weapon.geometry(),alloy);
    const night=0x1b1d34, iron=0x4d5273, panel=0x858ca2;
    const trim=0xcbd4ed, copper=0xd95a2a, orange=0xffb430;
    const hullPaint=track(new T.MeshPhongMaterial({vertexColors:true,flatShading:true,
      side:T.DoubleSide,shininess:25,specular:0x77768b}));
    const molten=track(new T.MeshBasicMaterial({color:0xffb455}));
    const plasma=track(new T.MeshBasicMaterial({color:0x82faff}));
    const white=track(new T.MeshBasicMaterial({color:0xfff6c8}));
    const cold=track(new T.MeshBasicMaterial({color:0x88d3ff}));
    const red=track(new T.MeshBasicMaterial({color:0xff3548}));
    const ball=track(new T.IcosahedronGeometry(1,1));
    const axis=new T.Vector3(0,0,1);
    const group=parent=>{const obj=new T.Group();parent.add(obj);return obj};
    function disc(parent,radius,depth,z,material) {
      const disc=mesh(parent,new T.CylinderGeometry(radius,radius,depth,12),material,0,0,z);
      disc.rotation.x=Math.PI/2;
      return disc;
    }
    const darkMetal=track(new T.MeshPhongMaterial({color:night,flatShading:true,shininess:48}));
    const lightMetal=track(new T.MeshPhongMaterial({color:panel,flatShading:true,shininess:35}));
    const steelRing=track(new T.TorusGeometry(1,.119,6,20));
    const thinRing=track(new T.TorusGeometry(1,.032,5,32));

    // Batched geometry for interceptor wings and heat-seeking rockets.
    function craftModel(rocket) {
      const deck=panels(), running=panels();
      const tip=rocket?2.5:1.2;
      for(const s of [-1,1]) {
        const w=s*(rocket?.44:.77);
        deck.face(trim,[0,.44,-1],[w,.11,-1],[w,.11,.49],[0,.49,.41]);
        deck.face(iron,[0,-.39,-1],[w,.11,-1],[w,.11,.49],[0,-.41,.41]);
        deck.face(copper,[0,.49,.41],[w,.11,.49],[0,0,tip]);
        deck.face(iron,[0,-.41,.41],[w,.11,.49],[0,0,tip]);
        if(rocket) {
          for(const d of [-1,1]){
            const p=[s*.25,d*.22,.14], b=[s*1.11,d*.68,-1.1], c=[s*.32,d*.22,-1.1];
            deck.face(copper,p,b,c);
            running.face(orange,b,[s*.99,d*.61,-1.09],[s*.29,d*.26,0]);
          }
        } else {
          const wing=[[s*.36,.08,.64],[s*2.13,.48,-.35],[s*2.34,.51,-.92],[s*.31,.17,-1.1]];
          const lower=wing.map(([x,y,z])=>[x,y-.25,z]);
          deck.face(iron,...wing);
          deck.face(night,...lower);
          deck.face(copper,wing[0],wing[1],lower[1],lower[0]);
          deck.face(trim,wing[1],wing[2],lower[2],lower[1]);
          deck.box(night,s*1.2,.05,.14,.47,.49,1.48);
          deck.box(panel,s*1.2,.31,.16,.42,.07,.91);
          deck.box(night,s*1.2,.05,.92,.22,.21,.76);
          running.box(0xff573a,s*1.2,.05,1.33,.16,.15,.06);
          running.box(0xff8150,s*1.96,.39,-.22,.41,.068,.11);
          deck.face(trim,[s*.52,.2,-.3],[s*1.11,1.03,-.95],[s*1.11,1.06,-1.29],[s*.56,.24,-1.15]);
        }
      }
      return [deck.geometry(),running.geometry()];
    }
    const droneGeometry=craftModel(false), missileGeometry=craftModel(true);
    const targets=[];
    function target(kind,hp,slot) {
      const root=group(world), rotor=group(root);
      const rocket=kind==='missile', mobileTarget=rocket||kind==='drone';
      if(mobileTarget) {
        const [deck,strips]=rocket?missileGeometry:droneGeometry;
        mesh(root,deck,hullPaint);
        mesh(root,strips,lit);
        const eye=mesh(root,ball,rocket?molten:red,0,rocket?0:.19,rocket?2.01:.85);
        eye.scale.set(rocket?.27:.63,.19,.29);
        if(rocket) {
          const cone=mesh(root,new T.ConeGeometry(.39,4.7,8),molten,0,0,-3.19);
          cone.rotation.x=-Math.PI*.5;
          glow(root,0,0,-1.12,3.6,0xff6909);
        }
      } else {
        const scale=kind==='core'?1.62:1;
        root.scale.setScalar(scale);
        disc(root,2,.74,-.39,darkMetal);
        disc(root,1.79,.4,.11,lightMetal);
        disc(root,1.5,.4,.39,darkMetal);
        const housing=panels(), bands=panels();
        for(let i=0;i<8;i++){
          const a=i*TAU/8, x=Math.cos(a), y=Math.sin(a);
          housing.box(i%2===0?panel:iron,x*1.8,y*1.8,.25,.64,.64,.81);
          bands.box(i%2===0?0xffdc85:0xff6b34,x*1.82,y*1.82,.68,.38,.38,.075);
        }
        if(kind==='turret')for(const s of [-1,1]) {
          housing.box(night,s*.95,.03,1.87,.52,.52,3);
          housing.box(panel,s*.95,.34,1.87,.42,.12,2.82);
          bands.box(0xff5f44,s*.95,.03,3.39,.39,.37,.15);
        }
        mesh(rotor,housing.geometry(),hullPaint);
        mesh(rotor,bands.geometry(),lit);
        mesh(root,steelRing,molten,0,0,.63).scale.setScalar(1.19);
        mesh(root,ball,white,0,0,.71).scale.setScalar(.79);
        if(kind==='generator'){
          const ring=mesh(rotor,thinRing,cold);
          ring.scale.setScalar(2.72);
          ring.rotation.x=.7;
        }
      }
      const glare=glow(root,0,0,rocket?2.46:mobileTarget?1.29:1.51,
        mobileTarget?3.13:5.4,0xff581b,.74);
      const unit={kind,hp,max:hp,root,rotor,glare,slot,alive:false,age:0,hit:0,cooldown:0,
        active:false,x:0,y:0,rad:0,phase:0,origin:new T.Vector3(),impact:new T.Vector3()};
      root.visible=false;
      targets.push(unit);
      return unit;
    }
    const base=group(world);
    const batteries=[], units=[];
    let reactor, barrier;
    if(mission===0) {
      for(let i=0;i<3;i++)units.push(target('drone',5,i));
    } else if(mission===1) {
      for(let i=0;i<5;i++)units.push(target('missile',3,i));
    } else {
      const flagship=mission===3;
      const armor=panels(), windows=panels();
      if(flagship){
        // Stacked hangars, flight decks and a bridge over the forward reactor.
        armor.box(night,0,0,-3.8,12,5.65,7.2);
        armor.box(iron,0,3.24,-3.1,7.4,1.3,5.24);
        armor.box(panel,0,4.44,-3.62,5.3,1.22,3.54);
        armor.box(night,0,5.13,-3,6.2,.43,3);
        windows.box(0xffcf98,0,4.49,-1.81,4.84,.26,.14);
        for(const s of [-1,1]){
          armor.box(iron,s*9,.12,-3,8,4,6);
          armor.box(night,s*11,-.25,-4.8,10,2.2,6.6);
          armor.box(panel,s*12.7,.97,-4,5,.4,4.2);
          armor.box(iron,s*14.9,0,-3,1.35,3,4.2);
          armor.box(copper,s*15,0,-.74,.63,2.58,.5);
          armor.box(iron,s*4.65,-1.7,.24,2.73,3.45,1.57);
          armor.box(night,s*4.74,-2.26,1.07,2.17,1.78,.32);
          armor.box(panel,s*2.31,5.72,-3.56,.17,2.23,.21);
          windows.box(0xff4b32,s*2.31,6.91,-3.56,.23,.23,.23);
          for(let j=0;j<9;j++){
            armor.box(j%3?iron:panel,s*(3+j*1.14),2.21,-.8,.87,.51,1.66);
            windows.box(j%2?0x93cfff:0xffac72,s*(3+j*1.14),1.74,.13,.61,.15,.14);
            windows.box(0xff9732,s*(3.9+j*.21),-1.84,1.27,.11,.34,.08);
          }
          for(let j=0;j<4;j++){
            armor.box(panel,s*4.53,1.4-.66*j,.46,2.42,.29,.44);
            windows.box(0xff974d,s*4.53,1.4-.66*j,.71,2,.09,.07);
          }
        }
        batteries.push(target('turret',23,-1),target('turret',23,1));
        reactor=target('core',39,0);
        barrier=mesh(reactor.root,new T.SphereGeometry(2.56,16,10),
          new T.MeshBasicMaterial({color:0x55bcff,transparent:true,opacity:.44,wireframe:true,
            blending:T.AdditiveBlending,depthWrite:false}));
      } else {
        // Floating power station. Every pylon has its own rotating coil.
        armor.box(night,0,0,-2,26,1.12,1.44);
        armor.box(panel,0,.69,-2,25,.23,.85);
        windows.box(0x9ceaff,0,.17,-1.19,25,.14,.25);
        for(const s of [-1,0,1]){
          const x=s*9.6,y=s===0?2.3:-1.35;
          armor.box(iron,x,y-.82,-1,2.96,6.4,1.79);
          armor.box(iron,x,y,-2,4.8,4.8,2.48);
          for(const d of [-1,1]){
            armor.box(night,x+d*2.7,y,-.81,.42,6.91,.81);
            windows.box(0xff8735,x+d*2.7,y,-.32,.18,6.61,.17);
          }
          for(let j=0;j<6;j++)armor.box(panel,x-1.23+j*.5,y-3.26,-.04,.18,1.41,.21);
          batteries.push(target('generator',17,s));
        }
        for(let i=0;i<2;i++)units.push(target('drone',4,i));
      }
      mesh(base,armor.geometry(),hullPaint);
      mesh(base,windows.geometry(),lit);
    }
    // White material keeps the instance colors on the incandescent debris.
    const fragments=track(new T.InstancedMesh(track(new T.OctahedronGeometry(1)),
      track(new T.MeshBasicMaterial({color:0xffffff})),192));
    fragments.count=0;
    fragments.frustumCulled=false;
    world.add(fragments);
    const splinters=[];
    const embers=Array.from({length:7},()=>glow(world,0,0,0,4,0xff7722,0));
    function detonate(p,power=1,blue=false) {
      const halo=embers.find(g=>!g.visible)||embers[0];
      halo.position.copy(p);
      halo.material.color.set(blue?0x33cdff:0xff7825);
      halo.userData={age:0,power};
      halo.visible=true;
      blastLight.position.copy(p);
      blastLight.position.z+=1.9;
      blastLight.intensity=power*64;
      const count=Math.floor(power*(reduced?8:27));
      for(let i=0;i<count;i++) {
        if(splinters.length===192)splinters.shift();
        const vel=new T.Vector3(rand()-.5,rand()-.5,rand()-.25).multiplyScalar(13*power);
        splinters.push({p:p.clone(),vel,life:.2+rand()*.58,r:(.08+.14*rand())*power,
          color:new T.Color(blue?0x7ae2ff:i%3?0xff992e:0xffefb4)});
      }
    }
    function drift(dt) {
      blastLight.intensity*=Math.exp(-dt*9);
      for(const g of embers) if(g.visible) {
        const d=g.userData;
        d.age+=dt;
        g.scale.setScalar(d.power*(7+d.age*17));
        g.material.opacity=1.3*Math.max(0,1-d.age*2.4);
        if(d.age>.44)g.visible=false;
      }
      for(let j=splinters.length-1;j>=0;j--){
        const p=splinters[j];
        p.life-=dt;
        if(p.life<=0){splinters.splice(j,1);continue}
        p.p.addScaledVector(p.vel,dt);
      }
      fragments.count=splinters.length;
      for(let i=0;i<splinters.length;i++){
        const p=splinters[i],s=p.r*Math.min(1,p.life*4);
        body.position.copy(p.p);
        body.rotation.set(p.life*13,p.vel.x,p.vel.y);
        body.scale.set(.45*s,s*1.8,.54*s);
        body.updateMatrix();
        fragments.setMatrixAt(i,body.matrix);
        fragments.setColorAt(i,p.color);
      }
      fragments.instanceMatrix.needsUpdate=true;
      if(fragments.instanceColor)fragments.instanceColor.needsUpdate=true;
    }
    const boltGeo=track(new T.BoxGeometry(1,1,1));
    const bolts=Array.from({length:20},(_,i)=>{
      const hostile=i>=9;
      const root=group(world);
      const beam=mesh(root,boltGeo,hostile?molten:plasma);
      beam.scale.set(hostile?.27:.13,hostile?.27:.13,hostile?1.26:2.17);
      const light=glow(root,0,0,0,hostile?2.71:1.12,hostile?0xff4c15:0x3dcaff);
      light.material.opacity=1;
      root.visible=false;
      return {root,hostile,to:new T.Vector3(),from:new T.Vector3(),age:0,life:0,lock:null};
    });
    const move=new T.Vector3(),cursor={x:400,y:203};
    const flyKeys=['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyW','KeyA','KeyS','KeyD','Space'];
    let hull,progress,shooting,cooldown,invulnerable,locked,nextSpawn,elapsed,shotSide;
    let hitMark,blast,won,ending,endingTime,dodged,reveal,frameX,frameY,pressed,entry,comboTime;
    const banner={message:'',life:0,color:''};
    function notify(message,color='#ffdd82') {
      Object.assign(banner,{message,life:.83,color});
    }
    function objective() {
      if(mission===0)return t('Destroy drones','Dronları vur');
      if(mission===1)return t('Intercept missiles','Füzeleri durdur');
      if(mission===2)return t('Destroy generators','Jeneratörleri vur');
      return progress<2?t('Destroy turrets','Taretleri vur'):t('Hit the reactor','Reaktörü vur');
    }
    function activate(u) {
      u.root.visible=u.alive=u.active=true;
      u.age=u.hit=0;
      u.phase=rand()*TAU;
      u.cooldown=1.62+rand()*.66+.75*(u.slot+1);
      u.hp=u.max;
      u.root.rotation.set(0,0,0);
      u.root.scale.setScalar(u.kind==='core'?1.62:1);
      if(u.kind==='missile'){
        const x=[-13,10,-4,14,1][u.slot]+rand()*4-2;
        u.origin.set(x,1+rand()*10,-41);
        u.impact.copy(ship.position);
        u.duration=5.1-progress*.085;
      }
    }
    function aimAt(x,y) {
      cursor.x=clamp(x,40,760);
      cursor.y=clamp(y,55,381);
    }
    function engage(x,y){
      if(ending||over)return;
      started=true;
      shooting=true;
      pressed=.12;
      aimAt(x,y);
    }
    function keyDown(code) {
      if(!flyKeys.includes(code)||ending||over)return;
      started=true;
      if(code==='Space')pressed=.12;
    }
    function pilot(dt) {
      const dx=Number(held('KeyD')||held('ArrowRight'))-Number(held('KeyA')||held('ArrowLeft'));
      const dy=Number(held('KeyS')||held('ArrowDown'))-Number(held('KeyW')||held('ArrowUp'));
      const rate=(locked?310:397)*dt/Math.max(1,Math.hypot(dx,dy));
      if(dx||dy)aimAt(cursor.x+dx*rate,cursor.y+dy*rate);
      const x=(cursor.x-400)/55, y=(206-cursor.y)/83;
      const response=1-Math.exp(-dt*6.72);
      const bank=clamp((ship.position.x-x)*.26,-.69,.69);
      ship.position.x+=(x-ship.position.x)*response;
      ship.position.y+=(y-ship.position.y)*response;
      ship.rotation.z+=(bank-x*.034-ship.rotation.z)*response;
      ship.rotation.x+=((y-ship.position.y)*.18+y*.08-ship.rotation.x)*response;
      ship.rotation.y+=(-x*.07-ship.rotation.y)*response;
      shieldLight.intensity=Math.min(1,Math.max(0,(invulnerable-.68)*5))*11;
      muzzleLight.intensity*=Math.exp(-dt*22);
      for(const lamp of gunLights)lamp.material.opacity*=Math.exp(-dt*21);
      const shake=reduced?0:blast*.063;
      camera.position.set(ship.position.x*.36+shake*Math.sin(time*64),
        3.47+ship.position.y*.24+shake*Math.cos(time*73),9.45);
      camera.rotation.set(-.127,0,reduced?0:ship.rotation.z*.037,'YXZ');
      camera.updateMatrixWorld();
      [frameX,frameY]=project(ship.position.x,ship.position.y,0);
      boost=Math.abs(x-ship.position.x)+Math.abs(y-ship.position.y)>1.6;
    }
    function end(success) {
      if(ending)return;
      won=success;
      ending=true;
      endingTime=success?1.1:.83;
      if(won) {
        score+=hull*100+Math.max(0,Math.round(450-elapsed*8));
        effect('collect');
      } else {
        ship.visible=false;
        for(const lamp of jets)lamp.visible=false;
        trailMat.opacity=0;
        detonate(ship.position,1.3);
      }
      for(const b of bolts)b.root.visible=false;
      updateHud(score,hull);
    }
    function report(){
      over=true;
      const result=won?t('Mission complete','Görev tamamlandı'):t('Mission failed','Görev başarısız');
      const summary=names[mission]+' · '+result+' · '+progress+'/'+needed+' · '+
        score+t(' pts',' puan')+' · '+elapsed.toFixed(1)+t(' s',' sn');
      finish({won,summary});
    }
    function hitPlayer(p) {
      if(ending||invulnerable>0)return;
      const gap=Math.hypot(p.x-ship.position.x,p.y-ship.position.y);
      if(gap>1.24) {
        if(gap<3.65) {
          dodged++;
          score+=25;
          notify(t('Evasion  +25','Kaçış  +25'),'#9ffffe');
          updateHud(score,hull);
        }
        return;
      }
      hull--;
      combo=0;
      invulnerable=1.06;
      detonate(ship.position,.56,true);
      blast=1.18;
      notify(t('Hull hit  −1','Gövde hasarı  −1'),'#ffa778');
      updateHud(score,hull);
      effect('crash');
      if(!hull)end(false);
    }
    function strike(u) {
      if(!u.alive||!u.active||ending)return;
      hitMark=.149;
      u.hit=.105;
      if(--u.hp>0){
        detonate(u.root.position,.21,true);
        return;
      }
      if(locked===u)locked=null;
      u.alive=u.active=u.root.visible=false;
      u.cooldown=1.8+rand()*.98;
      const primary=mission!==2||u.kind==='generator';
      if(primary)progress++;
      combo=comboTime>0?Math.min(5,combo+1):1;
      comboTime=3.45;
      const value=(primary?200:65)+(combo-1)*25;
      score+=value;
      blast=.39;
      detonate(u.root.position,u.kind==='core'?2.6:primary?1.52:1.04);
      notify((combo>1?combo+'×  ':'')+'+'+value);
      if(mission===3&&progress===2){
        reactor.active=true;
        reactor.cooldown=1.13;
        barrier.visible=false;
        reveal=1.7;
      }
      effect('collect');
      updateHud(score,hull);
      if(progress===needed)end(true);
    }
    function fire(targetUnit,hostile) {
      const bolt=bolts.find(p=>p.hostile===hostile&&!p.root.visible);
      if(!bolt)return;
      bolt.age=0;
      bolt.root.visible=true;
      bolt.lock=null;
      if(hostile){
        bolt.from.copy(targetUnit.root.position);
        bolt.to.copy(ship.position);
        bolt.life=mission===0?1.62:mission===3?1.12:1.32;
      }else{
        shotSide=1-shotSide;
        if(shotSide)effect('shot');
        gunLights[shotSide].material.opacity=1.25;
        muzzleLight.intensity=8;
        ship.updateMatrixWorld();
        bolt.from.set(shotSide?1.3:-1.3,.05,-.16).applyMatrix4(ship.matrixWorld);
        if(targetUnit){
          bolt.lock=targetUnit;
          bolt.to.copy(targetUnit.root.position);
        }else{
          move.set(cursor.x/400-1,1-cursor.y/240,.53).unproject(camera);
          move.sub(camera.position).normalize();
          bolt.to.copy(camera.position).addScaledVector(move,(-57-camera.position.z)/move.z);
        }
        bolt.life=Math.max(.062,bolt.from.distanceTo(bolt.to)/101);
      }
      bolt.root.position.copy(bolt.from);
    }
    function projectiles(dt) {
      for(const b of bolts)if(b.root.visible){
        b.age+=dt;
        if(b.lock?.alive)b.to.copy(b.lock.root.position);
        const k=Math.min(1,b.age/b.life);
        b.root.position.lerpVectors(b.from,b.to,k);
        move.subVectors(b.to,b.from).normalize();
        b.root.quaternion.setFromUnitVectors(axis,move);
        if(k===1) {
          b.root.visible=false;
          if(b.hostile)hitPlayer(b.to);
          else if(b.lock)strike(b.lock);
        }
      }
    }
    function placeUnits(dt){
      if(mission>=2){
        base.position.set(Math.sin(elapsed*.55)*2.7,3.63+Math.cos(elapsed*.87)*.85,-31.3+Math.sin(elapsed*.41)*2);
        for(const u of batteries){
          u.root.position.copy(base.position);
          u.root.position.x+=u.slot*(mission===2?9.6:9);
          u.root.position.y+=mission===2?(u.slot===0?2.3:-1.35):0;
          u.root.position.z+=1.01;
          if(u.kind==='generator')u.rotor.rotation.z=time*.69+u.slot;
        }
        if(reactor){
          reactor.root.position.copy(base.position);
          reactor.root.position.z+=1;
          reactor.rotor.rotation.z=time*.75;
          barrier.rotation.y=-time*.43;
        }
      }
      for(const u of units) {
        const missile=u.kind==='missile';
        if(!u.alive){
          u.cooldown-=dt;
          if(missile){
            if(nextSpawn>0)continue;
            nextSpawn=1.41-progress*.045;
          }else if(u.cooldown>0 || (mission===0&&units.filter(v=>v.alive).length>=needed-progress))continue;
          activate(u);
        }
        const m=u.root;
        if(missile){
          const k=Math.min(1,u.age/u.duration);
          if(k<.62)u.impact.copy(ship.position);
          m.position.lerpVectors(u.origin,u.impact,k);
          m.position.x+=Math.sin(k*6+u.phase)*2.8*Math.sin(k*Math.PI);
          m.position.y+=Math.sin(k*Math.PI)*3.35;
          move.subVectors(u.impact,m.position).normalize();
          m.quaternion.setFromUnitVectors(axis,move);
          if(k>=1){
            u.root.visible=u.alive=u.active=false;
            hitPlayer(u.impact);
            if(ending)return;
          }
        }else{
          const lane=mission===0?u.slot-1:u.slot===0?-1:1;
          const d=u.phase+u.age*(mission===0?.92:1.28);
          const travel=Math.max(0,1-u.age/1.18);
          const z=-18.6-3.6*Math.cos(d*.73)-travel*travel*13;
          const y=(mission===0?2.84:0)+Math.sin(d*1.54)*2.32+travel*2;
          m.position.set(lane*8.55+Math.sin(d)*3.71,y,z);
          m.rotation.set(.06*Math.cos(d),-.21*Math.sin(d),-.28*Math.cos(d));
        }
      }
      locked=null;
      let best=Infinity;
      for(const u of targets)if(u.alive){
        u.age+=dt;
        u.hit=Math.max(0,u.hit-dt);
        u.cooldown-=dt;
        const charge=u.active&&u.cooldown<.5&&u.kind!=='missile';
        u.glare.material.color.set(u.hit?0x80edff:charge?0xff1002:0xff7512);
        u.glare.material.opacity=u.hit?2:charge?1.7:.79;
        if(u.kind!=='missile'&&u.active&&u.cooldown<=0&&started){
          fire(u,true);
          u.cooldown=u.kind==='core'?1.62:u.kind==='turret'?2.85:u.kind==='generator'?5.4+rand():4.05+rand()*1.7;
        }
        const p=u.root.position;
        [u.x,u.y]=project(p.x,p.y,p.z);
        const scale=496/(9.45-p.z);
        u.rad=clamp(scale*(u.kind==='missile'?1.13:u.kind==='core'?3.48:2.15),17,52);
        const gap=Math.hypot(cursor.x-u.x,cursor.y-u.y);
        if(u.active&&gap<best&&gap<u.rad+30) {
          locked=u;
          best=gap;
        }
      }
    }
    function resetMission(){
      time=distance=progress=score=shotSide=combo=cooldown=invulnerable=0;
      elapsed=hitMark=blast=dodged=endingTime=reveal=pressed=entry=comboTime=0;
      hull=5;
      nextSpawn=1.35;
      shooting=started=over=ending=boost=won=false;
      banner.life=0;
      locked=null;
      aimAt(400,203);
      ship.visible=true;
      ship.position.set(0,0,0);
      ship.rotation.set(0,0,0);
      for(const j of jets)j.visible=true;
      for(const j of gunLights)j.material.opacity=0;
      trailMat.opacity=1;
      blastLight.intensity=muzzleLight.intensity=0;
      base.visible=true;
      splinters.length=fragments.count=0;
      for(const g of embers)g.visible=false;
      for(const b of bolts)b.root.visible=false;
      for(const u of targets){
        u.root.visible=u.active=u.alive=false;
        u.cooldown=0;
        if(u.kind!=='missile'||u.slot===0)activate(u);
      }
      if(reactor){reactor.active=false;barrier.visible=true}
      if(mission===1)units[0].age=.9;
      pilot(0);
      placeUnits(0);
      jetTrails(0,true);
      asteroidField();
      updateDust();
      updateHud(0,5);
    }
    function step(dt){
      time+=dt;
      distance+=dt*(mission===1?26:14);
      drift(dt);
      if(ending){
        endingTime-=dt;
        if(won&&mission>=2&&endingTime>.2){
          if(endingTime<.54)base.visible=false;
          if((entry-=dt)<0){
            entry=.109;
            move.set(rand()*19-9.5,rand()*5-2.5,1).add(base.position);
            detonate(move,1.75);
          }
        }
        if(endingTime<=0)report();
        return;
      }
      if(!started)return;
      elapsed+=dt;
      blast=Math.max(0,blast-dt*2.9);
      comboTime=Math.max(0,comboTime-dt);
      hitMark=Math.max(0,hitMark-dt);
      banner.life=Math.max(0,banner.life-dt);
      reveal=Math.max(0,reveal-dt);
      invulnerable=Math.max(0,invulnerable-dt);
      nextSpawn-=dt;
      pilot(dt);
      placeUnits(dt);
      if(ending)return;
      cooldown-=dt;
      if((shooting||pressed>0||held('Space'))&&cooldown<=0) {
        fire(locked,false);
        cooldown=.113;
      }
      pressed=Math.max(0,pressed-dt);
      projectiles(dt);
    }
    function updateMission(dt){
      if(over)return;
      const elapsed=Math.min(.15,Math.max(0,dt));
      let left=elapsed;
      while(left>0&&!over){
        const tick=Math.min(1/90,left);
        step(tick);
        left-=tick;
      }
      jetTrails(elapsed,false);
      asteroidField();
      if(!reduced)updateDust();
    }
    function ring(x,y,r,color,width,amount=1) {
      ui.beginPath();
      ui.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*amount);
      ui.strokeStyle=color;
      ui.lineWidth=width;
      ui.stroke();
    }
    function warning(point,remaining){
      const [x,y]=project(point.x,point.y,point.z);
      const near=Math.hypot(point.x-ship.position.x,point.y-ship.position.y)<1.29;
      const color=near?'#ff735a':'#98ffd6';
      ring(x,y,43,'#120b27ae',6);
      ring(x,y,43,color,3,clamp(remaining,0,1));
      ring(x,y,13+remaining*28,color,1.5);
      if(near){
        polygon(color,[x-10,y-52],[x,y-37],[x+10,y-52]);
        ui.save();
        ui.shadowBlur=6;
        ui.shadowColor='#27041b';
        wording(t('DODGE','KAÇ'),x,y-58,'#ffe2ad',16,'center');
        ui.restore();
      }
    }
    function radar(){
      for(const u of targets)if(u.alive){
        const r=u.rad+4, x=u.x,y=u.y;
        if(!u.active){
          ui.fillStyle='#0f1848d4';
          ui.fillRect(x-48,y-10,96,20);
          wording(t('SHIELDED','KALKANLI'),x,y+5,'#a1faff',13,'center');
          continue;
        }
        const lock=locked===u;
        const color=u.hit?'#fff':lock?'#81fff1':u.kind==='drone'?'#ff9283':'#ffda7b';
        ui.save();
        ui.shadowColor='#01081a';
        ui.shadowBlur=4;
        ui.strokeStyle=color;
        ui.lineWidth=lock?2.6:1.5;
        ui.beginPath();
        for(const s of [-1,1])for(const d of [-1,1]){
          ui.moveTo(x+s*(r-8),y+d*r*.78);
          ui.lineTo(x+s*r,y+d*r*.78);
          ui.lineTo(x+s*r,y+d*(r*.78-8));
        }
        ui.stroke();
        ui.fillStyle='#080820cf';
        ui.fillRect(x-r-1,y-r*.78-10,2*r+2,7);
        ui.fillStyle=color;
        ui.fillRect(x-r,y-r*.78-9,2*r*u.hp/u.max,5);
        if(lock) {
          polygon(color,[x-6,y-r*.78-20],[x+6,y-r*.78-20],[x,y-r*.78-13]);
        }
        ui.restore();
        if(u.kind==='missile'&&u.age/u.duration>.68)warning(u.impact,(1-u.age/u.duration)/.32);
      }
      for(const b of bolts)if(b.hostile&&b.root.visible)warning(b.to,1-b.age/b.life);
      const x=cursor.x,y=cursor.y,color=locked?'#87fff1':'#ffffff';
      ring(x,y,14,'#090d25bf',4.5);
      ring(x,y,14,color,1.9);
      ui.fillStyle=color;
      ui.fillRect(x-2,y-2,4,4);
      for(const s of [-1,1]){
        ui.fillRect(x+16*s,y-1,s*8,2);
        ui.fillRect(x-1,y+16*s,2,s*8);
      }
      if(hitMark>0) {
        ui.strokeStyle='#ffec93';
        ui.lineWidth=2.5;
        ui.beginPath();
        for(const s of [-1,1])for(const d of [-1,1]){
          ui.moveTo(x+s*6,y+d*6);
          ui.lineTo(x+s*11,y+d*11);
        }
        ui.stroke();
      }
      if(invulnerable>.6&&!reduced) {
        ring(frameX,frameY,69+(1.06-invulnerable)*85,'#80eaff88',2.3);
      }
    }
    function drawMission(){
      renderer.render(world,camera);
      ui.clearRect(0,0,800,480);
      ui.fillStyle=vignette;
      ui.fillRect(0,0,800,480);
      if(!ending)radar();
      const plate='#080e2be3', ink=skin.accent;
      polygon(plate,[13,12],[329,12],[312,65],[13,65]);
      polygon(ink,[13,12],[17,12],[17,65],[13,65]);
      wording('0'+(mission+1)+'   '+names[mission],28,33,ink,16);
      const current=mission===3&&progress<2?progress+'/2':mission===3?
        Math.ceil(100*reactor.hp/reactor.max)+'%':progress+'/'+needed;
      wording(objective(),28,55,'#fff',17);
      wording(current,296,55,'#ffdd85',18,'right');
      polygon(plate,[606,12],[787,12],[787,65],[592,65]);
      wording(t('Hull','Gövde'),619,34,'#e6f2ff',17);
      wording(elapsed.toFixed(1)+t(' s',' sn'),773,34,'#f7fbff',16,'right');
      for(let i=0;i<5;i++){
        ui.fillStyle=i>=hull?'#42415a':hull<=2?'#ff7b63':'#81fce6';
        ui.fillRect(612+i*33,43,28,11);
      }
      if(!started) {
        polygon(plate,[76,392],[743,392],[723,463],[56,463]);
        wording(t('Steer with WASD or arrows. Hold Space to fire.',
          'WASD veya yön tuşlarıyla uç. Ateş için Boşluk tuşunu basılı tut.'),400,420,'#fff',18,'center');
        wording(t('Or hold and drag to steer and fire. Dodge red circles.',
          'Ya da basılı tutup sürükleyerek ateş et. Kırmızı halkalardan kaç.'),400,446,'#93efff',17,'center');
      } else if(ending||reveal>0||banner.life>0){
        const text=ending?(won?t('Mission complete','Görev tamamlandı'):t('Hull breached','Gövde parçalandı')):
          reveal>0?t('Reactor exposed','Reaktör savunmasız'):banner.message;
        const color=ending?(won?'#91ffdf':'#ff8e72'):reveal>0?'#ffed87':banner.color;
        const top=ending?195:426;
        polygon(plate,[258,top],[553,top],[539,top+40],[244,top+40]);
        wording(text,400,top+27,color,20,'center');
      }
    }
    return {reset:resetMission,update:updateMission,draw:drawMission,key:keyDown,tap:engage,
      drag:engage,release(){shooting=false},dispose};
  }
  canvas.after(hud);
  return combat?createSquadron():{reset,update,draw,key,tap:launch,dispose};
}
