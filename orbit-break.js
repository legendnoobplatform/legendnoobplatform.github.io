/* Orbit Break — the pilot flies along -Z. The chase camera is offset so the
   flight path and the next opening stay visible beside the ship. */
export function createFlight({canvas, THREE: T, effect, updateHud, finish, thrust, t}) {
  const TAU = Math.PI * 2;
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const random = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const rand = random(315147);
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
      const b = (y-x*.3-107 + w*103) / 112;
      const blue = Math.pow(f,3.2)*Math.exp(-a*a)*2.65;
      const purple = Math.pow(f,2.6)*Math.exp(-b*b)*1.75;
      const shade = 1 - Math.pow((x-420)/740,2) - Math.pow((y-145)/520,2);
      const dust = (rand()-.5)*5;
      pixels.data[p++] = (8 + purple*94 + blue*9)*shade + dust;
      pixels.data[p++] = (9 + blue*153 + purple*26)*shade + dust;
      pixels.data[p++] = (34 + blue*254 + purple*180)*shade + dust;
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
    ctx.translate(158,154);
    ctx.rotate(-.34);
    glowSpot(ctx,0,0,178,'#9f71ff','#9442ffe0');
    ctx.globalCompositeOperation='source-over';
    function rings(start) {
      for(let i=122;i<208;i+=.65) {
        if((i>136 && i<142) || (i>176 && i<184) || (i>191 && i<201)) continue;
        ctx.globalAlpha=(.24+rand()*.64)*(i<151?.52:i>190?.62:1);
        ctx.strokeStyle=rand()<.52?'#ad7ff5':'#dabafa';
        ctx.lineWidth=i%7<1?1.3:.72;
        ctx.beginPath();
        ctx.ellipse(0,0,i,i*.207,0,start,start+Math.PI);
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    rings(Math.PI);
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
      map.data[i]=24+band*190+air*115;
      map.data[i+1]=12+band*118+air*111+sun*sun*sun*22;
      map.data[i+2]=55+band*227+air*186+f*22;
      map.data[i+3]=255;
    }
    dc.putImageData(map,0,0);
    ctx.drawImage(disc,-110,-110,220,220);
    rings(0);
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
    const length=(boost?4.65:3.25)*(1+.026*Math.sin(time*46));
    ship.updateMatrixWorld();
    for(const {side,pos,samples} of strands) {
      const f=1-Math.exp(-dt*65);
      samples[0].set(side*.43,-.045,1.73).applyMatrix4(ship.matrixWorld);
      for(let i=1;i<33;i++) {
        if(init) samples[i].copy(samples[0]);
        else samples[i].lerp(samples[i-1],f);
      }
      for(let i=0;i<=32;i++) {
        const w=.44*(1-.88*i/32)*(1+Math.sin(i*.85-time*32)*.06);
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
  const rows=Array.from({length:rowCount},makeGate);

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
  const rocks=new T.InstancedMesh(geoRock,rockMat,beltSize+rowCount*8);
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
      placeRock(n++,chunk.x,chunk.y,z,chunk.r*appear,chunk.phase+chunk.rate*time);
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
  canvas.after(hud);
  return {reset,update,draw,key,tap:launch,dispose};
}
