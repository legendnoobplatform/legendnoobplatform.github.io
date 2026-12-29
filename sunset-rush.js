// Sunset Rush — geometry, textures and effects are generated locally.
export function createRace({canvas, THREE: T, effect, updateHud, finish, t = en => en, variant = 'endless', level = 0, held = () => false}) {
  const width = 800, height = 480, laneWidth = 3.9, sector = 500;
  const tour = variant === 'tour';
  const course = tour ? Math.max(0,Math.min(2,Math.trunc(Number(level)||0))) : 0;
  // Fixed bends and traffic patterns make every course repeatable for time trials.
  const track = [
    {length:1350,limit:39,gold:27,silver:32,pace:15,spacing:91,bend:[.22,76,.136,128,.35]},
    {length:1800,limit:45,gold:34,silver:39,pace:16,spacing:80,bend:[.274,57,.164,98,1.82]},
    {length:2250,limit:51,gold:42,silver:46,pace:17,spacing:71,bend:[.294,46,.187,88,3.56]}
  ][course];
  const bends = tour ? track.bend : [.285,58,.179,97,.79];
  const [amp1,period1,amp2,period2,phase] = bends;
  const elapsedLabel = seconds => seconds.toFixed(2).replace('.',t('.',',')) + t(' s',' sn');
  const medals=[
    {id:'gold',label:t('Gold','Altın'),color:'#ffd55b',limit:track.gold},
    {id:'silver',label:t('Silver','Gümüş'),color:'#d3edff',limit:track.silver},
    {id:'bronze',label:t('Bronze','Bronz'),color:'#ff9e74',limit:track.limit}
  ];
  const grade=seconds=>medals.find(m=>Math.round(seconds*100)<=m.limit*100)||medals[2];
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  const resolution = Math.min(2, Math.max(1, Math.ceil((canvas.clientWidth || 800) * (globalThis.devicePixelRatio || 1) / 200) / 4));
  renderer.setSize(width * resolution, height * resolution, false);
  renderer.autoClear = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, width/height, .25, 255);
  const ui = new T.Scene(), uiCamera = new T.OrthographicCamera(0, width, height, 0, .1, 10);
  uiCamera.position.z = 1;
  scene.fog = new T.Fog([0xff987f,0xb259af,0x787ab8][course], 31, 175);
  const resources = new Set();
  const keep = obj => (resources.add(obj), obj);
  const paint = (w,h,fn,flat=false) => {
    const sheet = document.createElement('canvas');
    sheet.width=w; sheet.height=h;
    fn(sheet.getContext('2d'));
    const map = keep(new T.CanvasTexture(sheet));
    map.colorSpace=T.SRGBColorSpace;
    if (flat) { map.generateMipmaps=false; map.minFilter=T.LinearFilter; }
    return map;
  };
  const material = options => keep(new T.MeshBasicMaterial(options));
  const {sin,cos,PI,min,max,abs,floor,exp} = Math;
  const clamp = (x,a,b) => min(b,max(a,x));
  let seed = 273578;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const choose = list => list[floor(rand()*list.length)];
  function gradient(ctx,y,h,colors) {
    const g=ctx.createLinearGradient(0,y,0,y+h);
    for (const [part,color] of colors) g.addColorStop(part,color);
    return g;
  }
  function glow(ctx,x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }

  // A wide panorama leaves space to pan with the bends.
  const sunset=paint(1920,960,c => {
    c.scale(2,2);
    const skies=[
      ['#351576','#952478','#f54376','#ff8948','#ffce70'],
      ['#170f4a','#4d187b','#9929a3','#fb5984','#ff945a'],
      ['#080c2b','#17225d','#48388d','#885399','#ff9066']
    ];
    c.fillStyle=gradient(c,0,180,skies[course].map((col,i)=>[[0,.32,.59,.86,1][i],col]));
    c.fillRect(0,0,960,181);
    const sun=[438,495,567][course];
    for(let i=0;i<165;i++) {
      c.fillStyle=choose(['#fff2c8aa','#ffdfda7a','#baffff99']);
      c.fillRect(rand()*960,rand()**2*92,rand()+.2,1);
    }
    for (let i=0;i<70;i++) {
      const x=rand()*990-40, y=45+rand()*105;
      c.fillStyle=choose(['#ff825f55','#ff939353','#feaa7164','#ed477647']);
      for(let j=0;j<8;j++) c.fillRect(x+rand()*42,y+rand()*4,rand()*64,rand()*1.8+.5);
    }
    if(course===2) {
      glow(c,sun,96,112,'#8ecaffaf');
      c.fillStyle=gradient(c,61,72,[[0,'#ffffeb'],[1,'#9ecafc']]);
      c.beginPath(); c.arc(sun,96,35,0,PI*2); c.fill();
      c.fillStyle='#b9ceef';
      for(let j=0;j<7;j++) {
        c.beginPath(); c.arc(sun+12*cos(j*5),96+24*sin(j*2),1.9+j*.55,0,PI*2); c.fill();
      }
    } else {
    glow(c,sun,123,210,course===1?'#fc308ab0':'#ff7e34cf');
    glow(c,sun,122,97,'#ffbf34cc');
    c.save();
    c.beginPath(); c.arc(sun,123,54,0,PI*2); c.clip();
    c.fillStyle=gradient(c,69,108,[[0,'#ffffb5'],[.35,'#ffef79'],[.73,'#ffce5b'],[1,'#ff9241']]);
    c.fillRect(sun-54,69,108,50);
    for(let i=0; i<7; i++) c.fillRect(sun-54,120+i*9,108,8-i*.8);
    c.fillStyle='#ff665c80';
    for(let i=0; i<7; i++) c.fillRect(sun-54,128+i*8.2,108,1+i*.8);
    c.restore();
    }
    for(const [y,color,amp] of [[165,'#c95173',27],[174,'#8b386e',21],[178,'#5e2964',13]]) {
      c.fillStyle=color; c.beginPath(); c.moveTo(0,190);
      for(let x=0;x<=965;x+=5) {
        const scale = min(1,abs(x-sun)/145);
        c.lineTo(x, y-(.67+sin(x*.042+y)*.46+.24*cos(x*.1)+.25*rand())*scale*amp);
      }
      c.lineTo(965,190); c.fill();
    }
    c.fillStyle=gradient(c,178,300,[[0,'#f7878b'],[.04,'#a24b9e'],[.16,'#54247c'],[.4,'#271953'],[1,'#140d36']]);
    c.fillRect(0,178,960,303);
    for (const [shade,k] of [['#722769',1],['#342065',.75],['#191649',.6]]) {
      for(let x=-20;x<965;x+=5+rand()*17) {
        const gap = abs(x-sun);
        if(gap<104 || x>305 && x<380) continue;
        const w=6+floor(rand()*18), h=floor(k*(10+rand()**2*89)*min(1,(gap-92)/90));
        c.fillStyle=shade; c.fillRect(x,178-h,w,h);
        if(rand()<.5) {
          c.fillRect(x+w*.2,174-h,w*.6,8);
          c.fillRect(x+w*.38,166-h,1,14);
          c.fillStyle='#ff748c'; c.fillRect(x+w*.38,165-h,1,1);
        }
        c.fillStyle=choose(['#ffa678','#e555af','#9e71ed','#58b1fa']);
        for(let i=3;i<w-1;i+=3) for(let j=4;j<h;j+=4)
          if(rand()>.47) c.fillRect(x+i,178-j,1.6,1.8);
        c.fillStyle='#fb8c8980'; c.fillRect(x,178-h,1,h);
        c.fillStyle='#24154b7a'; c.fillRect(x,178,w,h*.8);
      }
    }
    for(let i=0;i<4900;i++) {
      const x=rand()*960, y=rand()**2*246;
      c.fillStyle=choose(['#87d9ff65','#f69fee69','#f8618b54','#59338370']);
      if(abs(x-sun) < rand()*(37+y*.55)) c.fillStyle=choose(course===2?['#4b90e1','#39b4ff','#9ed8ff','#eef8ff']:['#ff9046','#ffae66','#ffd374','#fff2b7']);
      c.fillRect(x,178+y,rand()*(7+.09*y),.5+rand()*(y*.01+.6));
    }
  },true);
  sunset.repeat.x=800/960;
  scene.background=sunset;

  // Each prop has just one draw call. The faceted sides use baked dusk lighting.
  const tinted=material({vertexColors:true,side:T.DoubleSide});
  const colors=new Map();
  function rgb(shade) {
    if(typeof shade !== 'string') return shade;
    if(!colors.has(shade)) colors.set(shade,new T.Color(shade).toArray());
    return colors.get(shade);
  }
  const dim=(shade,k)=>rgb(shade).map(v=>v*k);
  function model(build) {
    const p=[],col=[],idx=[];
    function tri(a,b,c,color) {
      const start=p.length/3, tone=rgb(color);
      p.push(...a,...b,...c); col.push(...tone,...tone,...tone); idx.push(start,start+1,start+2);
    }
    function quad(a,b,c,d,color,end=color) {
      const start=p.length/3, tone=rgb(color), to=rgb(end);
      p.push(...a,...b,...c,...d); col.push(...tone,...tone,...to,...to);
      idx.push(start,start+1,start+2,start,start+2,start+3);
    }
    function box(x,y,z,w,h,d,color,top=color) {
      const a=x-w/2, b=x+w/2, f=z+d/2, r=z-d/2, u=y+h/2, l=y-h/2;
      const A=[a,l,f],B=[b,l,f],C=[b,u,f],D=[a,u,f];
      const E=[a,l,r],F=[b,l,r],G=[b,u,r],H=[a,u,r];
      quad(A,B,C,D,color); quad(D,C,G,H,top); quad(A,E,H,D,dim(color,.6));
      quad(B,F,G,C,dim(color,.78)); quad(E,F,G,H,dim(color,.55)); quad(A,B,F,E,dim(color,.28));
    }
    build({box,tri,quad});
    const geo=keep(new T.BufferGeometry());
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setIndex(idx);
    return new T.Mesh(geo,tinted);
  }
  const signs=[-1,1];
  const roadMap=paint(1024,1024,c=>{
    c.fillStyle='#211b3b'; c.fillRect(0,0,1024,1024);
    const bands=c.createLinearGradient(0,0,1024,0);
    for(const [p,col] of [[0,'#bc3670'],[.06,'#58254e'],[.18,'#26204c'],[.33,'#403459'],[.45,'#492b54'],[.49,'#713856'],[.51,'#683354'],[.61,'#392555'],[.85,'#261d4a'],[.96,'#4b3475'],[1,'#da4d77']])
      bands.addColorStop(p,col);
    c.fillStyle=bands; c.fillRect(0,0,1024,1024);
    for(let i=0;i<14000;i++) {
      const x=rand()*1024, y=rand()*1024;
      c.fillStyle=choose(['#190f2f2a','#15112832','#8565b11a','#b89add12']);
      if(abs(x-500)<rand()*92 && rand()<.5) c.fillStyle='#ffab6625';
      if(abs(x-960)<rand()*38 && rand()<.5) c.fillStyle='#42f9ff32';
      if(abs(x-64)<rand()*38 && rand()<.5) c.fillStyle='#f6318138';
      const w=.7+rand()*2, h=rand()**2*80+2;
      c.fillRect(x,y,w,h);
      if(y+h>1024) c.fillRect(x,y-1024,w,h);
    }
    // Parallel tire wear and subtle pools of light under the street lamps.
    for(const center of [192,512,832]) {
      for(const sign of signs) {
        const x=center+sign*75;
        const r=c.createLinearGradient(x-22,0,x+22,0);
        r.addColorStop(0,'#110b2000'); r.addColorStop(.5,'#110b2036'); r.addColorStop(1,'#110b2000');
        c.fillStyle=r; c.fillRect(x-22,0,44,1024);
      }
    }
    if(course) {
      c.fillStyle=course===1?'#280f4247':'#0b184e63'; c.fillRect(0,0,1024,1024);
      for(const x of [72,952]) glow(c,x,520,274,course===1?'#f426b844':'#61def660');
    }
    for(let i=0;i<8;i++) {
      c.fillStyle=i%2?'#ff416a':'#ffccac';
      c.fillRect(0,i*128,25,128); c.fillRect(999,i*128,25,128);
      if(i%2===0) {
        c.fillStyle='#f7eaff';
        for(const x of [352,672]) c.fillRect(x-6,i*128,12,112);
      }
    }
    c.fillStyle='#ffe3d5'; c.fillRect(33,0,9,1024); c.fillRect(982,0,9,1024);
  });
  roadMap.wrapT=T.RepeatWrapping;
  roadMap.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
  // Cross sections are deformed in the camera's coordinate system, keeping
  // the car upright and eliminating floating point drift on very long runs.
  const segments=96;
  function ribbon(strips,mat) {
    const geo=keep(new T.BufferGeometry()), pos=[],uv=[],idx=[],col=[];
    for(const [x0,x1,y0,y1,shade='#ffffff'] of strips) {
      for(let i=0;i<=segments;i++) {
        const s=i*2-12,n=pos.length/3;
        pos.push(x0,y0,-s,x1,y1,-s);
        uv.push(0,s/30,1,s/30); col.push(...rgb(shade),...rgb(shade));
        if(i<segments) idx.push(n,n+1,n+2,n+1,n+3,n+2);
      }
    }
    const points = new T.Float32BufferAttribute(pos,3);
    points.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',points);
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geo.setIndex(idx);
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=false; scene.add(mesh);
    return centers=>{
      for(let j=0;j<strips.length;j++) {
        const [x0,x1]=strips[j];
        for(let i=0;i<=segments;i++) {
          const off=6*(i+(segments+1)*j);
          points.array[off]=centers[i]+x0;
          points.array[off+3]=centers[i]+x1;
        }
      }
      points.needsUpdate=true;
    };
  }
  const road=ribbon([[-6.24,6.24,0,0]],material({map:roadMap}));
  const rails=ribbon(signs.flatMap(s=>[
    [s*6.2,s*8.4,-.02,-.02,'#261a40'],
    [s*6.35,s*6.35,0,.23,'#151331'],
    [s*6.35,s*6.58,.23,.23,'#be79ae'],
    [s*6.5,s*6.5,.45,.68,'#42365c'],
    [s*6.5,s*6.68,.68,.68,'#ffe3af'],
    [s*6.48,s*6.48,.57,.64,s>0?'#4cf4ff':'#ff4595']
  ]),tinted);
  const centers=new Float32Array(segments+1);

  function palm({quad,tri},x,z,h) {
    const bend=(rand()-.5)*2, x0=x+bend;
    for(let i=0;i<6;i++) {
      const a=i*PI/3,b=a+PI/3;
      quad([x+.24*cos(a),0,z+.24*sin(a)],[x+.24*cos(b),0,z+.24*sin(b)],
        [x0+.12*cos(b),h,z+.12*sin(b)],[x0+.12*cos(a),h,z+.12*sin(a)],
        ['#211537','#150f35','#190e30','#37204a','#652448','#28133c'][i]);
    }
    for(let n=0;n<14;n++) {
      const a=n*2.4, dx=cos(a),dz=sin(a),r=2.25+rand()*1.65;
      const lift=1.4+rand()*1.6, curve=n%3===0?1.65:3.45;
      const tone=choose(['#161237','#151743','#17143b','#27194d','#351746']);
      const point=(p,w=0,sag=0)=>[x0+dx*r*p-dz*w,h+lift*p-curve*p*p-sag,z+dz*r*p+dx*w];
      for(let i=0;i<6;i++) {
        const f=i/6,p=(i+1)/6, w=.49*(1-p*.65);
        for(const s of signs) {
          const edge=point(p,w*s,.24+p*.18);
          quad(point(f),point(p),edge,point(f+.02,w*s*.75,.12),s>0?tone:'#100f2b');
          tri(point(f+.01),edge,point(p+.11,w*s*.96,.35+p*.26),s>0?tone:'#27173d');
        }
      }
    }
  }
  function hotel({box},side,x,z,h) {
    const w=6+rand()*6, panel=choose(['#201746','#30205b','#352064','#211646']);
    const light=choose(['#ff438c','#53dff6','#fcab68','#b779ff']);
    box(side*x,h*.5-2,z,w,h+4,8,panel,'#522560');
    box(side*x,h+1,z,w*.55,2,5,'#4e2c64');
    box(side*(x-w*.5),h*.5,z+4,.16,h,.14,light);
    box(side*x,h-.34,z+4,w,.16,.1,light);
    for(let j=1;j<h-1;j+=1.45) {
      const shade=rand()<.25?light:'#784992';
      box(side*x,j,z+4,w*.83,.32,.06,shade);
      box(side*(x-w*.5),j,z,.045,.32,7,shade);
    }
  }
  function streetlight({box,quad},s,x,z) {
    const p=s*x, q=p-s*1.9;
    box(p,3.2,z,.12,6.4,.15,'#201936');
    quad([p,6.25,z],[p,6.42,z],[q,7.1,z],[q,6.96,z],'#2a1947');
    box(q-.65*s,7.02,z,1.4,.2,.24,'#292047');
    box(q-.65*s,6.93,z+.035,1.28,.105,.24,'#fff4b4');
    box(p-s*.065,4,z,.025,4,.13,s>0?'#75ecff':'#ff75c3');
  }
  function bridge({box,quad},s) {
    const x=s*7.45;
    box(x,7,0,.82,14,1.2,'#311f51','#ff9591');
    box(x,7,.61,.22,13,.03,'#f56d9c');
    box(x,14.02,0,.75,.25,.75,'#fff3c4');
    for(const k of signs) {
      const p=i=>[x, 13.4 - 6.75*(1-(1-i/5)**2), k*i*2.5];
      for(let i=0;i<5;i++) {
        const a=p(i), b=p(i+1);
        quad(a,b,[x,b[1]-.16,b[2]],[x,a[1]-.16,a[2]],'#f49bcc');
        box(x,b[1]*.5,b[2],.065,b[1],.08,'#b889db');
      }
    }
  }
  const scenery=Array.from({length:3},(_,district)=>Array.from({length:4},(_,variant)=>model(parts=>{
    const {box,quad}=parts;
    for(const s of signs) {
      for(let i=0;i<5;i++) {
        box(s*6.57,.39,i*5-10,.175,.79,.175,'#302048','#ffb680');
        box(s*6.47,.7,i*5-10,.15,.18,.19,s>0?'#76efff':'#ff83b4');
      }
      if (district===2) {
        bridge(parts,s);
      } else {
        palm(parts,s*7.66,0,6+rand()*3);
        if(district===1) {
          hotel(parts,s,15+rand()*4,-.5,8+rand()*19);
          hotel(parts,s,19+rand()*5,10,10+rand()*26);
        } else if (s===1 && variant!==1) {
          hotel(parts,s,21+rand()*9,1,10+rand()*8);
        }
        if(variant%2===0 || district===1) streetlight(parts,s,7.1,9);
        else palm(parts,s*7.84,11,4.4+rand()*2);
      }
      if(variant===1 || variant===3) {
        box(s*7,1.64,-5,.13,2.7,.14,'#221841');
        box(s*7,2.1,-5,1.15,1.25,.14,'#191636');
        for(const k of signs)
          quad([s*6.65,2.12,-4.91],[s*6.96,2.12,-4.91],[s*7.36,2.12+k*.46,-4.91],[s*7.05,2.12+k*.46,-4.91],'#ffcf47');
      }
    }
    if(district===2 && variant%2===0) {
      box(0,11.33,0,15,.55,.7,'#332053','#ff92b0');
      box(0,11.2,.37,14,.12,.06,'#60f1ff');
    }
  })));
  const surroundings=Array.from({length:8},()=>{
    const m=scenery[0][0].clone(); scene.add(m); return m;
  });
  const gate=model(({box})=>{
    for(const s of signs) {
      box(s*6.95,3.85,0,.66,7.7,.8,'#2a1948');
      box(s*6.95,3.85,.43,.18,7.7,.06,'#63fcff');
      for(let j=0;j<6;j++) for(let k=0;k<2;k++)
        box(s*(4.45+j*.373),6.75+k*.373,.44,.375,.375,.06,(j+k)%2?'#fff3d3':'#21123a');
    }
    box(0,6.98,0,13.8,1.5,.8,'#1b1137');
    box(0,7.59,.43,13.2,.1,.1,'#ff539c');
    box(0,6.33,.43,13.2,.1,.1,'#6cfff4');
  });
  const bannerMap=paint(1024,128,c=>{
    c.fillStyle='#fff6d9'; c.textAlign='center'; c.textBaseline='middle';
    c.font='italic 900 89px Arial, sans-serif';
    c.fillText(tour?t('FINISH','BİTİŞ'):t('CHECKPOINT','KONTROL NOKTASI'),512,66,980);
  });
  const banner=new T.Mesh(keep(new T.PlaneGeometry(8.1,1.08)),material({map:bannerMap,transparent:true}));
  banner.position.set(0,6.97,.48); gate.add(banner); scene.add(gate);

  if(tour) {
    const finishLine=model(({quad})=>{
      const cell=12.44/24;
      for(let i=0;i<24;i++) for(let k=0;k<4;k++) {
        const x=i*cell-6.22,z=(k-2)*cell;
        quad([x,.029,z],[x+cell,.029,z],[x+cell,.029,z+cell],[x,.029,z+cell],(i+k)%2?'#fffdeb':'#0e0c21');
      }
    });
    gate.add(finishLine);
  }

  // Build the cars from a succession of tapered cross sections.
  function vehicle(body,highlight,type=0) {
    return model(({box,quad,tri})=>{
      const sports=type===0, hatch=type===2;
      const shadow=dim(body,.43), dark='#100d25', rubber='#0a0a18';
      const rim='#c6cae3', glass='#22163c';
      const zBack=hatch?1.81:2.12;
      const top=sports?1.3:hatch?1.65:1.47;
      const roof=sports?.75:.84, back=hatch?1.68:1.45;
      function slice(a,b,base,cap,sides) {
        const [aw,ay,az,af]=a, [bw,by,bz,bf]=b;
        quad([-aw,ay,az],[aw,ay,az],[bw,by,bz],[-bw,by,bz],base,cap);
        for(const s of signs) {
          quad([s*aw,ay,az],[s*aw,ay,af],[s*bw,by,bf],[s*bw,by,bz],sides,cap);
        }
        quad([-aw,ay,af],[aw,ay,af],[bw,by,bf],[-bw,by,bf],sides,cap);
      }
      const c0=[.96,.19,zBack-.09,-2], c1=[1.09,.34,zBack,-2.16];
      const c2=[1.12,.72,zBack,-2.17], c3=[1.03,.865,zBack-.11,-2.04];
      slice(c0,c1,dark,shadow,shadow);
      slice(c1,c2,body,body,shadow);
      slice(c2,c3,body,highlight,body);
      quad([-1.03,.865,zBack-.11],[1.03,.865,zBack-.11],[1.03,.865,-2.04],[-1.03,.865,-2.04],highlight,body);
      const base=[.966,.865,back,-1.49], upper=[roof,top,hatch?1.13:.38,-.64];
      slice(base,upper,'#171837',sports?'#613873':'#784676',glass);
      quad([-roof,top,upper[2]],[roof,top,upper[2]],[roof,top,-.64],[-roof,top,-.64],body,highlight);
      for(const s of signs) {
        // Rear pillars, door trims, mirrors and side intakes.
        quad([s*.967,.865,back+.01],[s*.829,.865,back+.01],[s*(roof-.082),top,upper[2]+.01],[s*roof,top,upper[2]+.01],body,highlight);
        quad([s*.97,.865,back],[s*.97,.865,back-.38],[s*roof,top,upper[2]-.15],[s*roof,top,upper[2]],body);
        quad([s*.969,.865,-1.49],[s*.969,.865,-1.33],[s*roof,top,-.53],[s*roof,top,-.64],body,highlight);
        box(s*1.07,.934,-.95,.35,.13,.2,body,highlight);
        box(s*1.11,.927,-.843,.19,.074,.014,'#6b5e99');
        box(s*1.11,.53,0,.033,.12,3.95,dark);
        if(sports) for(let i=0;i<4;i++) box(s*1.126,.51+i*.064,.29,.021,.023,1.23,body);
        // Tires and machined wheels.
        if(!sports) for(const z of [zBack-.61,-1.39]) {
          const point=(angle,r,x)=>[s*x,.36+r*sin(angle),z+r*cos(angle)];
          const steps=10;
          for(let i=0;i<steps;i++) {
            const a=i/steps*2*PI, b=(i+1)/steps*2*PI;
            quad(point(a,.37,.76),point(b,.37,.76),point(b,.37,1.144),point(a,.37,1.144),i%2?rubber:'#111024');
            quad(point(a,.37,1.144),point(b,.37,1.144),point(b,.26,1.144),point(a,.26,1.144),rubber);
            tri(point(a,.26,1.145),point(b,.26,1.145),point(0,0,1.145),i%2?rim:'#513d72');
          }
        }
      }
      // Louvers on the sloped rear window.
      for(let i=1;i<7;i++) {
        const p=i/7;
        box(0,.865+p*(top-.865),back+p*(upper[2]-back)+.014,1.64+p*(roof*2-1.78),sports?.039:.013,.022,sports?'#130e29':'#bf7288','#b278a6');
      }
      box(0,top+.007,upper[2],roof*2,.025,.07,body,highlight);
      const z=zBack;
      box(0,.596,z+.018,2.104,.322,.06,'#160e27');
      box(0,.395,z+.034,2.16,.043,.042,highlight);
      box(0,.302,z+.045,2.22,.088,.097,'#2a152c','#5b263d');
      box(0,.213,z+.064,1.84,.147,.083,dark);
      for (let i=-3;i<4;i++) box(i*.102,.212,z+.126,.035,.106,.05,'#5e4669');
      for(const s of signs) {
        box(s*.685,.606,z+.055,.646,.229,.038,'#c40e42');
        for(let i=0;i<3;i++) {
          box(s*.685,.534+i*.07,z+.08,.6,.042,.023,i===2?'#fff5bc':'#ff7658');
        }
        for(let j=1;j<4;j++) box(s*(.365+j*.157),.603,z+.096,.013,.222,.01,'#8c153f');
        for(let i=0;i<2;i++) {
          const x=s*(.552+i*.173);
          const circle=(j,r,d)=>[x+r*sin(j*PI/6),.195+r*cos(j*PI/6),z+d];
          for(let j=0;j<12;j++) {
            quad(circle(j,.077,.055),circle(j+1,.077,.055),circle(j+1,.077,.226),circle(j,.077,.226),j<6?'#a899b5':'#65618c');
            quad(circle(j,.077,.226),circle(j+1,.077,.226),circle(j+1,.057,.226),circle(j,.057,.226),rim);
            tri(circle(j,.057,.225),circle(j+1,.057,.225),[x,.195,z+.224],'#110d1c');
          }
        }
      }
      box(0,.557,z+.063,.46,.18,.04,'#fff3d6');
      for(let i=0;i<5;i++) box(-.146+i*.073,.558,z+.09,i%2?.051:.032,.097,.022,'#30234e');
      if(sports) {
        for(const s of signs) {
          box(s*.718,.98,1.8,.077,.243,.18,'#32132b');
          box(s*1.058,1.066,1.814,.071,.14,.287,body,highlight);
        }
        box(0,1.082,1.827,2.118,.071,.257,body,highlight);
        box(0,1.037,1.97,2.102,.035,.037,shadow);
      }
    });
  }
  const hero=vehicle('#ed1236','#ff8255');
  // Keep the wheels on the road while the sprung body pitches and rolls.
  const chassis=new T.Group();
  chassis.add(hero); scene.add(chassis);
  const wheels=[];
  for(const s of signs) {
    const alloy=model(({quad,tri})=>{
      const point=(a,r,x)=>[s*x,r*sin(a),r*cos(a)];
      for(let i=0;i<24;i++) {
        const a=i*PI/12,b=(i+1)*PI/12;
        quad(point(a,.37,-.16),point(b,.37,-.16),point(b,.37,.16),point(a,.37,.16),i%2?'#10101e':'#1b1829');
        quad(point(a,.37,.16),point(b,.37,.16),point(b,.34,.19),point(a,.34,.19),'#2c2438');
        quad(point(a,.34,.19),point(b,.34,.19),point(b,.262,.19),point(a,.262,.19),'#110f1d');
        quad(point(a,.262,.19),point(b,.262,.19),point(b,.241,.19),point(a,.241,.19),'#fff2d3');
        tri(point(a,.243,.168),point(b,.243,.168),[s*.168,0,0],'#292339');
        tri(point(a,.07,.2),point(b,.07,.2),[s*.2,0,0],'#ffc75d');
        if(i%3===0) quad(point(a,.05,.196),point(b+.25,.05,.196),point(b+.19,.245,.19),point(a+.28,.245,.19),'#b3adcc','#ffe3d3');
      }
    });
    for(const z of [-1.39,1.51]) {
      const wheel=alloy.clone();
      wheel.position.set(s*.996,.375,z);
      wheel.rotation.order='YXZ';
      wheels.push(wheel); chassis.add(wheel);
    }
  }
  const paintCoat=keep(new T.MeshPhongMaterial({
    vertexColors:true,side:T.DoubleSide,specular:0xd27b81,shininess:38
  }));
  hero.geometry.computeVertexNormals(); hero.material=paintCoat;
  const sunLight=new T.DirectionalLight(course===2?0xafdbff:0xffe4d0,1.45);
  const fillLight=new T.HemisphereLight(0xfff4ff,0x9a86b6,2.2);
  const rimLight=new T.DirectionalLight(0x85eaff,1.34);
  sunLight.position.set(-4,5,3); rimLight.position.set(5,3,-5);
  scene.add(fillLight,sunLight,rimLight);
  const brakeLight=model(({box})=>{
    box(0,.894,1.5,.66,.05,.035,'#fff0bf');
    for(const s of signs) {
      for(let i=0;i<3;i++) box(s*.683,.534+i*.07,2.225,.59,.04,.022,'#fff8c8');
    }
  });
  brakeLight.visible=false;
  hero.add(brakeLight);
  const rivals=[
    vehicle('#048cfa','#75feff',1), vehicle('#ff9b15','#fff1a0',2),
    vehicle('#8e47e8','#f0b3ff',1), vehicle('#11a899','#a8ffdf',2),
    vehicle('#e2d6ed','#fafbfe',1)
  ];
  const fade=paint(128,128,c=>glow(c,64,64,64,'#ffffff'));
  const flatGeo=keep(new T.PlaneGeometry(1,1));
  function poolLight(color,opacity,add=true) {
    const mat=material({map:fade,color,transparent:true,depthWrite:false,opacity,
      blending:add?T.AdditiveBlending:T.NormalBlending});
    const m=new T.Mesh(flatGeo,mat); m.rotation.x=-PI*.5;
    return m;
  }
  // Short marks behind the driven axle are anchored to recent wheel positions,
  // so the tires leave a curved trace when braking into a turn.
  const tireHistory=[];
  const markGeo=keep(new T.BufferGeometry());
  const markPos=new T.Float32BufferAttribute(new Float32Array(2*2*3*18),3);
  markPos.setUsage(T.DynamicDrawUsage);
  const markIndex=[],markTint=[];
  for(let side=0;side<2;side++) for(let i=0;i<18;i++) {
    const n=side*36+i*2;
    markTint.push(.014,.009,.023,1-i/17,.014,.009,.023,1-i/17);
    if(i<17) markIndex.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  markGeo.setAttribute('position',markPos);
  markGeo.setAttribute('color',new T.Float32BufferAttribute(markTint,4));
  markGeo.setIndex(markIndex);
  const marks=new T.Mesh(markGeo,material({transparent:true,side:T.DoubleSide,vertexColors:true,opacity:.68,depthWrite:false}));
  marks.frustumCulled=false;
  marks.visible=false;
  if(tour) scene.add(marks);
  function traceTires() {
    marks.visible=tireHistory.length>1;
    if(!marks.visible) return;
    for(let i=0;i<18;i++) {
      const sample=tireHistory[min(i,tireHistory.length-1)];
      const z=1.51+distance-sample.distance;
      for(let j=0;j<2;j++) {
        const n=j*36+i*2;
        const x=sample.x+signs[j]*.99;
        markPos.setXYZ(n,x-.159,.012,z);
        markPos.setXYZ(n+1,x+.159,.012,z);
      }
    }
    markPos.needsUpdate=true;
  }
  const blur=poolLight('#07061a',.97,false);
  blur.scale.set(4,6.9,1); blur.position.y=.019;
  const shadow=blur.clone(); scene.add(shadow);
  const underbody=poolLight('#fe1876',.6);
  underbody.scale.set(4.5,6.8,1); underbody.position.y=.028; scene.add(underbody);
  const tailGlow=poolLight('#ff1714',.66); tailGlow.rotation.x=0;
  tailGlow.scale.set(1.47,.71,1);
  const lights=[],flames=[],headlights=[];
  for(const s of signs) {
    const beam=poolLight(course===2?'#87cdff':'#ffdbaa',tour?.33:.14);
    beam.scale.set(2.8,10.2,1);
    headlights.push(beam); scene.add(beam);
  }
  for(const s of signs) {
    const m=tailGlow.clone(); m.position.set(s*.68,.62,2.275); hero.add(m);
    const shine=poolLight('#ff2944',.59);
    shine.scale.set(1.07,3.6,1); lights.push(shine); scene.add(shine);
    const exhaust=poolLight('#70faff',1); exhaust.rotation.x=-PI*.47;
    exhaust.position.set(s*.644,.202,2.68); hero.add(exhaust); flames.push(exhaust);
  }
  function token(turbo) {
    return model(({tri,quad,box})=>{
      const count=turbo?6:24, r=turbo?.86:.65;
      const point=(i,r,z)=>[r*sin(i/count*2*PI),r*cos(i/count*2*PI),z];
      const face=turbo?'#009ee6':'#ffad09', edge=turbo?'#aaffff':'#fff89c', rim=turbo?'#0246aa':'#bf5105';
      for(let i=0;i<count;i++) {
        const j=i+1;
        quad(point(i,r,-.114),point(j,r,-.114),point(j,r,.114),point(i,r,.114),i<count/2?rim:face);
        for(const s of signs) {
          const z=s*.114;
          quad(point(i,r,z),point(j,r,z),point(j,r*.81,z),point(i,r*.81,z),edge);
          quad(point(i,r*.81,z),point(j,r*.81,z),point(j,r*.73,z*.8),point(i,r*.73,z*.8),rim);
          tri(point(i,r*.73,z*.8),point(j,r*.73,z*.8),[0,0,z*.8],face);
        }
      }
      if(turbo) {
        for(const s of signs) {
          const z=s*.132;
          tri([.18,.55,z],[-.32,-.055,z],[.094,-.055,z],'#ffffff');
          tri([-.18,-.55,z],[.32,.055,z],[-.094,.055,z],'#ffffff');
        }
      } else {
        box(.034,-.017,0,.19,.605,.248,rim);
        box(0,.015,0,.16,.598,.274,'#fffbd5');
      }
    });
  }
  const gold=token(false), bolt=token(true);
  const coinGlint=poolLight('#ffb518',.86), turboGlint=poolLight('#1edfff',.92);
  coinGlint.scale.set(1.85,2.5,1); turboGlint.scale.set(2.45,3.31,1);
  const items=[];
  function addObject(lane,dist,kind,variant=0) {
    let entry=items.find(o=>!o.active);
    if(!entry) {
      const mesh=new T.Mesh(gold.geometry,tinted);
      const glow=blur.clone(); scene.add(mesh,glow);
      entry={mesh,glow};
      items.push(entry);
    }
    entry.mesh.geometry=kind==='car'?rivals[variant].geometry:kind==='gold'?gold.geometry:bolt.geometry;
    const aura=kind==='car'?blur:kind==='gold'?coinGlint:turboGlint;
    entry.glow.material=aura.material; entry.glow.scale.copy(aura.scale);
    entry.mesh.rotation.set(0,0,0);
    entry.mesh.visible=entry.glow.visible=true;
    Object.assign(entry,{lane,dist,kind,active:true,passed:false,spin:0,deflect:0});
  }
  function hide(entry) {
    entry.active=entry.mesh.visible=entry.glow.visible=false;
  }
  const fragments=model(({quad})=>{
    quad([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],'#ffffff');
  });
  const particles=new T.InstancedMesh(fragments.geometry,tinted,80);
  particles.frustumCulled=false; scene.add(particles);
  const sparks=[],dummy=new T.Object3D();
  function burst(x,y,z,shade,amount) {
    for(let i=0;i<amount;i++) {
      if(sparks.length===particles.instanceMatrix.count) sparks.shift();
      const angle=rand()*PI*2, v=rand()*4+2;
      sparks.push({x,y,z,vx:cos(angle)*v,vy:rand()*5+1,vz:sin(angle)*v+5,
        life:.24+rand()*.32,angle,tone:new T.Color(i%4?shade:'#fff5be')});
    }
  }
  function drawSparks() {
    particles.count=sparks.length;
    if(!particles.count) return;
    for(let i=0;i<sparks.length;i++) {
      const p=sparks[i],s=min(1,p.life*4);
      dummy.position.set(p.x,p.y,p.z);
      dummy.rotation.set(0,0,p.angle+p.life*7);
      dummy.scale.set(.15*s,.071*s,1); dummy.updateMatrix();
      particles.setMatrixAt(i,dummy.matrix); particles.setColorAt(i,p.tone);
    }
    particles.instanceMatrix.needsUpdate=true; particles.instanceColor.needsUpdate=true;
  }
  const districts=[
    t('Sunset Bay','Günbatımı Koyu'), t('Neon Mile','Neon Caddesi'), t('Sky Bridge','Gök Köprüsü')
  ];
  const speedUnit=t('km/h','km/sa'), chainLabel=t('CHAIN','SERİ');
  const hudMap=paint(1200,162,()=>{},true);
  const hudCtx=hudMap.image.getContext('2d'); hudCtx.scale(1.5,1.5);
  const hud=new T.Mesh(keep(new T.PlaneGeometry(800,108)),material({map:hudMap,transparent:true,depthTest:false,depthWrite:false}));
  hud.position.set(400,426,0); hud.renderOrder=2; ui.add(hud);

  // A compact instrument cluster leaves the road and the horizon unobstructed.
  let lowerMap,lowerCtx;
  if(tour) {
    lowerMap=paint(1200,96,()=>{},true);
    lowerCtx=lowerMap.image.getContext('2d'); lowerCtx.scale(1.5,1.5);
    const dash=new T.Mesh(keep(new T.PlaneGeometry(800,64)),material({map:lowerMap,transparent:true,depthTest:false,depthWrite:false}));
    dash.position.set(400,32,0); dash.renderOrder=3; ui.add(dash);
  }
  const flashMap=paint(256,154,c=>{
    const g=c.createRadialGradient(128,77,18,128,77,144);
    g.addColorStop(0,'#ffffff00'); g.addColorStop(.37,'#ffffff0c');
    g.addColorStop(.67,'#ffffff57'); g.addColorStop(1,'#fffffffe');
    c.fillStyle=g;c.fillRect(0,0,256,154);
  });
  const flash=new T.Mesh(keep(new T.PlaneGeometry(800,480)),material({map:flashMap,transparent:true,depthTest:false,depthWrite:false}));
  flash.position.set(400,240,0); ui.add(flash);
  const trails=model(({tri})=>{
    for(let i=0;i<70;i++) {
      const a=rand()*2*PI, length=rand()*.38+.15, dx=490*cos(a),dy=320*sin(a);
      tri([dx,dy,0],[dx+4,dy+4,0],[dx*(1-length),dy*(1-length),0],choose(['#fdfafe','#66e5ff','#9ffeff']));
    }
  });
  trails.material=material({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.58,depthTest:false,depthWrite:false});
  trails.position.set(400,268,0); trails.renderOrder=1; ui.add(trails);

  let time,distance,speed,boost,shield,shake,nextRow,row,lastSafe;
  let lane,player,bank,follow,lives,coins,bonus,combo,stage,ended;
  let lateral,steering,throttle,brake,pitch,turnForce,gear,shiftDelay;
  let touch,railCooldown,passes,draft,zoom,layoutSeed;
  function paintDash() {
    const c=lowerCtx;
    c.clearRect(0,0,800,64);
    c.fillStyle='rgba(12,10,32,.82)';
    c.beginPath(); c.moveTo(16,10); c.lineTo(178,10); c.lineTo(166,54); c.lineTo(4,54); c.fill();
    c.beginPath(); c.moveTo(634,10); c.lineTo(796,10); c.lineTo(784,54); c.lineTo(622,54); c.fill();
    c.textAlign='left'; c.textBaseline='middle';
    c.font='italic bold 16px Arial,sans-serif'; c.fillStyle='#f5eeff';
    c.fillText(t('PASSES','SOLLAMA')+'    '+passes,24,26,132);
    c.fillStyle='#694779'; c.fillRect(23,40,130,4);
    c.fillStyle='#7ee9ff'; c.fillRect(86+steering*60,37,6,10);
    const accent=brake?'#ff6e69':boost?'#66faff':throttle?'#a5ffd6':'#d1bade';
    c.fillStyle=accent; c.font='italic 900 24px Arial,sans-serif';
    c.fillText('D'+gear,644,32);
    c.font='italic 900 14px Arial,sans-serif';
    const pedal=brake?t('BRAKE','FREN'):boost?'TURBO':draft?t('DRAFT','TAKİP'):throttle?t('GAS','GAZ'):t('COAST','SEYİR');
    c.fillText(pedal,694,26,70);
    const rpm=clamp(speed/([0,17,28,39,49,58,74][gear]),0,1);
    for(let i=0;i<10;i++) {
      c.fillStyle=i<rpm*10?i>=9?'#ff6175':accent:'#5c4569';
      c.fillRect(693+i*8.1,37,6,5);
    }
    if(time<4.2 && !touch && !throttle && !brake) {
      c.fillStyle='rgba(15,11,44,.84)'; c.fillRect(195,14,410,37);
      c.fillStyle='#fff1d9'; c.textAlign='center'; c.font='bold 17px Arial,sans-serif';
      c.fillText(t('Hold W / ↑ or touch to accelerate','Gaz için W / ↑ veya ekrana basılı tut'),400,33,394);
    } else {
      const medal=grade(time);
      c.fillStyle='rgba(13,11,39,.84)';
      c.beginPath(); c.moveTo(298,18); c.lineTo(520,18); c.lineTo(512,52); c.lineTo(290,52); c.fill();
      c.fillStyle=medal.color;
      c.beginPath(); c.arc(314,35,7,0,PI*2); c.fill();
      c.textAlign='left'; c.font='italic 900 17px Arial,sans-serif';
      c.fillText(medal.label,328,36,61);
      c.fillStyle='#fff4e7'; c.textAlign='right';
      const elapsed=time.toFixed(2).replace('.',t('.',','));
      c.fillText(elapsed+' / '+medal.limit+t(' s',' sn'),498,36,107);
    }
    lowerMap.needsUpdate=true;
  }
  let toast='',toastColor='',toastUntil=0,priority=0,hudDrawTime=0;
  function showToast(label,color,duration,importance=0) {
    if (importance<priority && time<toastUntil) return;
    toast=label; toastColor=color; toastUntil=time+duration; priority=importance;
    hudDrawTime=-1;
  }
  function paintHud() {
    if(time-hudDrawTime < .045) return;
    hudDrawTime=time;
    const c=hudCtx;
    c.clearRect(0,0,800,108);
    c.textBaseline='middle'; c.textAlign='left';
    const panel=(x,y,w,h)=>{
      c.fillStyle='rgba(13,11,42,.82)'; c.beginPath();
      c.moveTo(x+9,y); c.lineTo(x+w,y); c.lineTo(x+w-9,y+h); c.lineTo(x,y+h); c.fill();
    };
    panel(12,12,232,53);
    c.fillStyle='#ff7588'; c.fillRect(26,23,4,16);
    c.font='italic 900 18px Arial,sans-serif'; c.fillStyle='#fff8ef';
    const remaining=tour?track.length-distance:sector-distance%sector;
    c.fillText(districts[tour?course:stage%3],37,32,122);
    c.textAlign='right'; c.font='bold 14px Arial,sans-serif';
    c.fillStyle='#ffcb99'; c.fillText(max(0,Math.ceil(remaining))+' m',226,33);
    c.fillStyle='#655380'; c.fillRect(26,48,198,5);
    c.fillStyle=boost?'#5affff':'#ff8469'; c.fillRect(26,48,198*(tour?min(1,distance/track.length):distance%sector/sector),5);

    panel(624,12,164,53);
    c.fillStyle=boost?'#7cffff':'#fff8ef'; c.font='italic 900 28px Arial,sans-serif';
    c.fillText(String(Math.round(speed*3.6)),711,32);
    c.font='italic bold 16px Arial,sans-serif';
    c.fillText(speedUnit,764,34);
    c.fillStyle='#ffdc7c'; c.font='bold 12px Arial,sans-serif';
    c.textAlign='left'; c.fillText(chainLabel,639,53);
    for(let i=0;i<5;i++) {
      c.fillStyle=combo>i?'#ffce46':'#614562';
      c.fillRect(688+16*i,49,13,7);
    }
    c.textAlign='center';
    if(tour) {
      const left=max(0,track.limit-time);
      panel(321,12,158,48);
      c.font='italic 900 28px Arial,sans-serif';
      c.fillStyle=left<8?'#ff8177':'#fff9ef';
      c.fillText(elapsedLabel(left),400,34,137);
      c.fillStyle=boost?'#55ffff':left<8?'#ff7275':'#ffac73';
      c.fillRect(327,56,143*(boost?boost/3:left/track.limit),4);
      if(boost) {
        panel(485,15,128,36);
        c.fillStyle='#8cffff'; c.font='italic 900 16px Arial,sans-serif';
        c.fillText('TURBO  '+boost.toFixed(1).replace('.',t('.',',')),548,33);
      }
      paintDash();
    } else if(boost>0) {
      panel(308,12,184,36);
      c.fillStyle='#67f9ff'; c.font='italic 900 19px Arial,sans-serif';
      c.fillText('TURBO   '+boost.toFixed(1)+' s',400,30);
      c.fillRect(314,45,174*boost/3,3);
    }
    if(time<toastUntil) {
      c.globalAlpha=min(1,(toastUntil-time)*4);
      c.font='italic 900 23px Arial,sans-serif';
      c.lineWidth=4.5; c.strokeStyle='#210e37'; c.lineJoin='round';
      const y=tour?84:boost?76:41-min(1,toastUntil-time)*4;
      c.strokeText(toast,400,y,342);
      c.fillStyle=toastColor; c.fillText(toast,400,y,342);
      c.globalAlpha=1;
    }
    hudMap.needsUpdate=true;
  }

  // Traffic travels with the player at 9 m/s. Pickups form a readable route
  // through the same moving rows. Every row leaves at least one lane open.
  function spawnRow() {
    let safe;
    if(row===0) safe=0;
    else if(row===1) safe=1;
    else if(row===2) safe=0;
    else {
      const candidates=[-1,0,1].filter(n=>abs(n-lastSafe)<=1);
      if(rand()<.82) candidates.splice(candidates.indexOf(lastSafe),1);
      safe=choose(candidates);
    }
    const others=[-1,0,1].filter(n=>n!==safe);
    let block=row===0?-1:row===1?0:row===2?1:choose(others);
    if(lastSafe!==safe && row>2 && rand()<.6) block=lastSafe;
    addObject(block,nextRow,'car',floor(rand()*rivals.length));
    if(row>=8 && rand()<min(.64,.25+time*.004)) {
      addObject(others.find(n=>n!==block),nextRow,'car',floor(rand()*rivals.length));
    }
    addObject(safe,nextRow,row%12===5?'bolt':'gold');
    nextRow+=36+rand()*5;
    lastSafe=safe;
    row++;
  }
  // A separate generator keeps traffic independent of particles, frame rate
  // and the driver's previous run. Rows have a shared pace so gaps never close.
  function courseRandom() {
    layoutSeed=(Math.imul(layoutSeed,1664525)+1013904223)>>>0;
    return layoutSeed/4294967296;
  }
  function tourRow() {
    const pick=list=>list[floor(courseRandom()*list.length)];
    const adjacent=[-1,0,1].filter(n=>abs(n-lastSafe)===1);
    const safe=row===0?0:row===1?(course===1?-1:1):courseRandom()<.17?lastSafe:pick(adjacent);
    const free=[-1,0,1].filter(n=>n!==safe);
    const blocked=safe!==lastSafe && (row===1||courseRandom()<.75)?lastSafe:pick(free);
    addObject(blocked,nextRow,'car',floor(courseRandom()*rivals.length));
    if(row>1 && row%[6,4,3][course]===2) {
      addObject(free.find(n=>n!==blocked),nextRow+3.1,'car',floor(courseRandom()*rivals.length));
    }
    addObject(safe,nextRow,row%8===4?'bolt':'gold');
    if(row%3===0) addObject(safe,nextRow+10,'gold');
    nextRow+=track.spacing+courseRandom()*5;
    lastSafe=safe; row++;
  }
  function fillRoad() {
    while(nextRow<159 && (!tour || distance+nextRow<track.length+8)) {
      if(tour) tourRow();
      else spawnRow();
    }
  }
  function reset() {
    for (const entry of items) hide(entry);
    time=distance=lane=player=bank=follow=boost=shield=shake=stage=combo=coins=bonus=0;
    ended=false; row=lastSafe=0; sparks.length=0;
    toastUntil=priority=0; hudDrawTime=-1;
    lateral=steering=pitch=turnForce=railCooldown=passes=zoom=shiftDelay=0;
    throttle=brake=draft=false; touch=null; tireHistory.length=0; layoutSeed=3571+course*101;
    lives=3; speed=tour?22:34; nextRow=tour?49:39; gear=tour?2:3;
    addObject(0,tour?22:15,'gold'); fillRoad();
    updateHud(0,3);
  }
  function collect(o) {
    const x=o.lane*laneWidth;
    if(o.kind==='bolt') {
      boost=3;
      burst(x,1,-o.dist,'#27faff',32);
      showToast(t('SHIELD ON','KALKAN AÇIK'),'#8affff',1.12,1);
    } else {
      bonus+=100; coins++; combo++;
      burst(x,.82,-o.dist,'#ffbd25',16);
      if(combo===5) {
        combo=0; bonus+=200;
        showToast(t('5 IN A ROW  +200','5’Lİ SERİ  +200'),'#ffdd55',1.1,1);
      } else showToast('+100','#ffec9a',.58);
    }
    hide(o); effect('collect');
  }
  function deflect(o) {
    if(!tour) { hide(o); return; }
    o.spin=.52;
    o.deflect=Math.sign(o.lane-player) || Math.sign(o.lane) || 1;
    o.passed=true;
  }
  function collide(o) {
    if(boost>0) {
      burst(o.lane*laneWidth,.9,-o.dist,'#6afafa',26);
      deflect(o); return;
    }
    if(shield>0) { deflect(o); return; }
    lives--; combo=0; shake=.38; shield=1.35;
    if(tour) {
      speed=max(13,speed*.58);
      lateral=(player>o.lane?.72:-.72); pitch=-.045;
    }
    burst(o.lane*laneWidth,.9,-o.dist,'#ff5329',34);
    deflect(o); effect('crash');
    showToast(t('−1 LIFE','−1 CAN'),'#ff7c77',.92,3);
  }
  function drive(dt) {
    railCooldown=max(0,railCooldown-dt);
    shiftDelay=max(0,shiftDelay-dt);
    const previous=speed;
    let axis=Number(held('KeyD')||held('ArrowRight'))-Number(held('KeyA')||held('ArrowLeft'));
    if(touch) {
      // A thumb drag is relative to the point of contact. Returning to the
      // original pixel also returns the car to its original position.
      const target=clamp(touch.from+(touch.x-touch.x0)/109,-1.21,1.21);
      axis=clamp((target-player)*3.45-lateral*.23,-1,1);
    }
    brake=Boolean(held('KeyS') || held('ArrowDown') || held('Space') || touch && touch.y-touch.y0>61);
    throttle=!brake && Boolean(touch || held('KeyW') || held('ArrowUp'));
    steering+=(axis-steering)*(1-exp(-15*dt));
    const grip=1-.21*clamp((speed-29)/30,0,1);
    const curve=-amp1/period1*sin(distance/period1+phase)-amp2/period2*sin(distance/period2+1.05);
    turnForce=curve*speed*speed;
    const drift=turnForce*(.009+course*.0035);
    const sideTarget=steering*min(2.62,.124*speed)-drift;
    lateral+=(sideTarget-lateral)*(1-exp(-dt*(brake?11:9)*grip));
    player+=lateral*dt;
    bank+=(clamp(lateral*.22+turnForce*.009,-.72,.72)-bank)*(1-exp(-9*dt));
    draft=!brake && !boost && items.some(o=>o.active && !o.spin && o.kind==='car' && o.dist>6 && o.dist<29 && abs(o.lane-player)<.4);
    let force=brake?-20:boost?22:throttle?11-speed*.13:(31-speed)*.71;
    if(draft && throttle) force+=3.8;
    force-=abs(steering)*speed*.037 + abs(turnForce)*.076;
    if(abs(player)>1.27) {
      player=Math.sign(player)*1.27;
      lateral=-Math.sign(player)*.5;
      if(!railCooldown) {
        railCooldown=.74; shake=.17; speed*=.88;
        burst(Math.sign(player)*6.05,.35,.4,'#ffbf57',13);
      }
    }
    const cap=boost?72:draft?60:56;
    if(speed>cap) force=min(force,-11);
    if(shiftDelay && force>0) force*=.14;
    speed=clamp(speed+force*dt,10,max(cap,previous));
    pitch+=(clamp((speed-previous)/dt*.0016,-.026,.024)-pitch)*(1-exp(-9*dt));
    zoom+=((speed-28)/46-zoom)*(1-exp(-4*dt));
  }
  function step(dt) {
    time+=dt;
    boost=max(0,boost-dt); shield=max(0,shield-dt); shake=max(0,shake-dt);
    if(tour) drive(dt);
    else {
      speed=34+min(24,time*.42)+(boost?16:0);
      player+=(lane-player)*(1-exp(-13*dt));
      bank+=((lane-player)-bank)*(1-exp(-19*dt));
    }
    const shifts=[0,17,28,39,49,58,74];
    if(gear<6 && speed>shifts[gear]) { gear++; shiftDelay=.1; }
    if(gear>1 && speed<shifts[gear-1]-2.5) gear--;
    distance+=speed*dt;
    if(tour) {
      if(brake && speed>14) {
        tireHistory.unshift({x:player*laneWidth-.38*bank,distance});
        if(tireHistory.length>18) tireHistory.pop();
      } else if(tireHistory.length && distance-tireHistory[0].distance>4.8) {
        tireHistory.length=0;
      }
    }
    const shift=(speed-(tour?track.pace:9))*dt;
    nextRow-=shift;
    follow+=(player-follow)*(1-exp(-6*dt));
    for(let i=sparks.length-1;i>=0;i--) {
      const p=sparks[i];
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.vy-=14*dt;
      p.life-=dt;
      if (p.life<=0 || p.y<0) sparks.splice(i,1);
    }
    for(const o of items) {
      if(!o.active) continue;
      if(o.spin>0) {
        o.spin=max(0,o.spin-dt);
        o.dist-=44*(1-o.spin/.52)*dt;
        if(!o.spin) hide(o);
        continue;
      }
      o.dist-=shift;
      if(o.dist<-11 || (tour && distance+o.dist>track.length+95)) { hide(o); continue; }
      const gap=abs(player-o.lane);
      if(o.kind==='car') {
        if(o.dist<3.95 && o.dist>-3.86 && gap<.52) collide(o);
        else if(tour && o.dist<-3.87 && !o.passed) {
          passes++; o.passed=true;
          const close=gap<.745 && speed>34;
          bonus+=close?100:50;
          if(close) showToast(t('CLOSE PASS  +100','YAKIN SOLLAMA  +100'),'#aefffa',.65,1);
        }
      } else if(!o.passed) {
        if(o.dist<2.25 && o.dist>-.78 && gap<.48) collect(o);
        else if(o.dist<-.78) {
          if(o.kind==='gold') combo=0;
          o.passed=true;
        }
      }
    }
    if(!tour && distance >= (stage+1)*sector && lives>0) {
      stage++; bonus+=250; effect('collect');
      burst(player*laneWidth,1,-2,'#ffe477',24);
      showToast(t('CHECKPOINT  +250','KONTROL NOKTASI  +250'),'#fff6ab',1.28,2);
    }
    fillRoad();
  }
  function update(dt) {
    if(ended) return;
    // Substeps keep collisions reliable on slower hardware.
    while(dt>0 && lives>0 && (!tour || time<track.limit && distance<track.length)) {
      const h=min(dt,1/60,tour?track.limit-time:Infinity);
      step(h); dt-=h;
    }
    if(tour && (distance>=track.length || time>=track.limit || !lives)) {
      ended=true;
      const won=distance>=track.length && lives>0;
      if(won) {
        time-=(distance-track.length)/speed;
        distance=track.length;
        bonus+=Math.round((track.limit-time)*100)+lives*150;
        effect('collect');
      }
      hudDrawTime=-1;
      updateHud(floor(distance*1.4)+bonus,lives);
      const medal=won?grade(time):null;
      const result=won?medal.label+' · '+elapsedLabel(time)
        :(!lives?t('Out of lives','Canlar bitti'):t('Time up','Süre doldu'))+' · '+floor(distance)+' m';
      const overtakes=passes+t(passes===1?' pass':' passes',' sollama');
      finish({won,time:Math.round(time*100)/100,medal:medal?.id??null,
        summary:districts[course]+' · '+result+' · '+overtakes});
      return;
    }
    updateHud(floor(distance*1.4)+bonus,lives);
    if(lives<=0) { ended=true; finish(); }
  }
  function draw() {
    const a=distance/period1+phase,b=distance/period2+1.05;
    const slope=amp1*cos(a)+amp2*cos(b);
    const r1=amp1*period1,r2=amp2*period2;
    const base=r1*sin(a)+r2*sin(b);
    const path=s=>r1*sin(a+s/period1)+r2*sin(b+s/period2)-base-s*slope;
    const yaw=s=>-Math.atan(amp1*cos(a+s/period1)+amp2*cos(b+s/period2)-slope);
    for(let i=0;i<=segments;i++) centers[i]=path(i*2-12);
    road(centers); rails(centers);
    roadMap.offset.y=(distance%30)/30;
    sunset.offset.x=(80+slope*109)/960;
    const lead=floor((distance-12)/25);
    for(let i=0;i<surroundings.length;i++) {
      const n=lead+i,m=surroundings[i],s=n*25-distance;
      m.geometry=scenery[tour?course:floor(max(0,n*25)/sector)%3][(n+4)%4].geometry;
      m.position.set(path(s),0,-s); m.rotation.y=yaw(s);
    }
    const ahead=(tour?track.length:(stage+1)*sector)-distance;
    gate.visible=ahead<=162;
    if(gate.visible) {
      gate.position.set(path(ahead),0,-ahead);
      gate.rotation.y=yaw(ahead);
    }
    for(const o of items) {
      if(!o.active) continue;
      const skid=o.spin?1-o.spin/.52:0;
      const x=path(o.dist)+o.lane*laneWidth+o.deflect*min(3.9,6.35-abs(o.lane)*3.9)*skid*(2-skid);
      const m=o.mesh;
      if(o.kind==='car') {
        m.position.set(x,.13*sin(skid*PI),-o.dist);
        m.rotation.set(.082*sin(skid*PI),yaw(o.dist)-o.deflect*skid*1.55,-o.deflect*.13*sin(skid*PI));
      } else {
        m.position.set(x,1.05+.09*cos(time*4+o.dist*.2),-o.dist);
        m.rotation.y=o.kind==='bolt'?.23*sin(time*5):1.04*sin(time*4.1+o.dist*.025);
      }
      o.glow.position.set(x,.021,-o.dist);
      o.glow.rotation.z=-yaw(o.dist);
    }
    const x=player*laneWidth, turn=clamp(bank,-.7,.7);
    chassis.position.x=x; chassis.rotation.y=-turn*.25;
    for(const wheel of wheels) {
      wheel.rotation.x=-distance/.37;
      wheel.rotation.y=wheel.position.z<0?-steering*.24:0;
    }
    hero.position.set(0,.022+.009*sin(distance*1.9)+shake*.08,0);
    hero.rotation.set(shake*.07+pitch,0,turn*.09+shake*.1*sin(time*75));
    sunLight.position.x=-4+slope*8;
    rimLight.intensity=1.6+cos(distance*PI/12.5)*.46;
    brakeLight.visible=brake;
    if(tour) traceTires();
    tailGlow.material.opacity=brake?1:.59;
    shadow.position.x=x; underbody.position.x=x;
    shadow.rotation.z=underbody.rotation.z=turn*.25;
    underbody.material.color.set(boost?'#0ddcff':'#fe1876');
    underbody.material.opacity=boost?.96:.54;
    for(let i=0;i<2;i++) {
      const sign=signs[i];
      lights[i].position.set(x+sign*.68-turn*.53,.031,2.45);
      lights[i].material.color.set(boost?'#40deff':'#ff354b');
      lights[i].material.opacity=brake?.92:.54;
      lights[i].scale.y=brake?5.33:3.6;
      headlights[i].position.set(x+sign*.81+turn*.92,.037,-5.9);
      headlights[i].rotation.z=turn*.25;
      flames[i].visible=boost>0;
      if(boost) flames[i].scale.set(.63+sin(time*80+i)*.12,2.15+sin(time*55+i)*.39,1);
    }
    flash.visible=boost>0 || shield>0;
    if(flash.visible) {
      flash.material.color.set(shield?'#ff1a45':'#13ccff');
      flash.material.opacity=shield?shake*1.7+.09+.05*cos(time*29):.29+.12*cos(time*8);
    }
    trails.visible=boost>0;
    if(boost) trails.scale.setScalar(.93+(time*4%1)*.26);
    if(tour) {
      camera.fov=54+zoom*5.5; camera.updateProjectionMatrix();
      camera.position.set(follow*2.7+shake*.21*sin(time*117),3.17-zoom*.15+shake*.13*cos(time*98),8.12+zoom*.48);
      camera.rotation.set(-.132-zoom*.012,0,-.023*turn-.00073*turnForce);
    } else {
      camera.position.set(follow*2.64+shake*.21*sin(time*117),3.05+shake*.13*cos(time*98),8.09+(boost?.45:0));
      camera.rotation.set(-.132,0,-.023*turn);
    }
    drawSparks(); paintHud();
    renderer.clear(); renderer.render(scene,camera); renderer.render(ui,uiCamera);
  }
  function steer(dir) {
    if(!ended) lane=clamp(lane+dir,-1,1);
  }
  function tap(x,y=240) {
    if(!tour) steer(x<400?-1:1);
    else touch={x,y,x0:x,y0:y,from:player};
  }
  function drag(x,y=240) {
    if(touch) { touch.x=x; touch.y=y; }
  }
  function release() { touch=null; }
  function key(code) {
    if(tour) return;
    if(code==='ArrowLeft' || code==='KeyA') steer(-1);
    if(code==='ArrowRight' || code==='KeyD') steer(1);
  }
  function dispose() {
    particles.dispose();
    for (const resource of resources) resource.dispose();
    resources.clear(); renderer.dispose();
  }
  return {reset,update,draw,key,tap,drag,release,speed:()=>speed||0,gear:()=>gear||1,dispose};
}
