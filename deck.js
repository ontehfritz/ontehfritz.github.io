'use strict';

// Parametric street deck. X runs nose to tail, Y along the axles, +Z toward
// the ground. Parts carry their own separation vectors for the exploded view.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('board');
  const lab = $('deck');
  const tau = Math.PI * 2;
  const add = (a,b) => a.map((x,i) => x+b[i]);
  const sub = (a,b) => a.map((x,i) => x-b[i]);
  const mul = (a,k) => a.map(x => x*k);
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const unit = a => mul(a,1/(Math.hypot(...a) || 1));
  const zero = [0,0,0];
  const metal = 3, dark = 4, lime = 5, ivory = 6, steel = 7;

  function model() {
    const data = [];
    let shift = zero;
    function quad(a,b,c,d,material,normals) {
      const n = unit(cross(sub(b,a),sub(d,a)));
      const xyz = [a,b,c,d];
      for (const i of [0,1,2,0,2,3]) data.push(...xyz[i],...(normals?.[i] || n),material,...shift);
    }
    // The concave deck is pressed into a shallow U, with steeper kicks at both ends.
    function height(x,y) {
      const end = Math.max(0, Math.abs(x)-2.12);
      return -.085*y*y - .24*end*end/(end+.35);
    }
    function surface(x,y,side) { return [x,y,height(x,y) + side*.054]; }
    function normal(x,y,side) {
      const z = height(x,y);
      return mul(unit([(z-height(x+.001,y))*1000,(z-height(x,y+.001))*1000,1]),side);
    }
    const outline = [];
    for(let i=0;i<=108;i++) {
      const x = 4*Math.sin((i/108-.5)*Math.PI);
      const t = Math.max(0,(Math.abs(x)-2.9)/1.1);
      outline.push([x,1.045*Math.sqrt(Math.max(.00001,1-t*t))]);
    }
    for(let i=1;i<outline.length;i++) {
      const [x0,y0] = outline[i-1], [x1,y1] = outline[i];
      for(let j=-9;j<9;j++) {
        const points = [[x0,y0*j/9],[x1,y1*j/9],[x1,y1*(j+1)/9],[x0,y0*(j+1)/9]];
        for (const side of [-1,1]) {
          quad(...points.map(([x,y]) => surface(x,y,side)),side===1 ? 0 : 1,
            points.map(([x,y]) => normal(x,y,side)));
        }
      }
      for(const s of [-1,1]) {
        const a = [x0,y0*s], b = [x1,y1*s];
        quad(surface(...a,1),surface(...b,1),surface(...b,-1),surface(...a,-1),2);
      }
    }

    // Revolve a profile between two points. Segmented profiles also model
    // washers, recessed bearings, rolled urethane shoulders and hex nuts.
    function lathe(start,end,profile,material,n=24) {
      const axis = sub(end,start), z = unit(axis);
      const u = unit(cross(z,Math.abs(z[0])>.8 ? [0,1,0] : [1,0,0]));
      const v = cross(z,u);
      const radial = i => add(mul(u,Math.cos(i*tau/n)),mul(v,Math.sin(i*tau/n)));
      function point([t,r],direction) { return add(add(start,mul(axis,t)),mul(direction,r)); }
      for(let j=1;j<profile.length;j++) {
        const p=profile[j-1], q=profile[j];
        const slope = (p[1]-q[1])/(Math.hypot(...axis)*(q[0]-p[0]) || .000001);
        for(let i=0;i<n;i++) {
          const a=radial(i), b=radial(i+1);
          const na=unit(add(a,mul(z,slope))), nb=unit(add(b,mul(z,slope)));
          quad(point(p,a),point(p,b),point(q,b),point(q,a),material,
            n>8 ? [na,nb,nb,na] : null);
        }
      }
    }
    function rod(a,b,r,m=metal,n=22) {
      lathe(a,b,[[0,.0001],[0,.88*r],[.09,r],[.91,r],[1,.88*r],[1,.0001]],m,n);
    }
    function box(x,y,z,w,h,d,m) {
      const ring = sign => [[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>[x+a/2,y+b/2,z+sign*d/2]);
      const a = ring(1), b = ring(-1);
      quad(...a,m);quad(...b,m);
      for(let i=0;i<4;i++) quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],m);
    }
    for (const side of [-1,1]) {
      const x=1.83*side;
      shift = [0,0,.73];
      box(x,0,.064,.78,.56,.065,dark);
      box(x,0,.114,.77,.55,.07,metal);
      for (const dx of [-.28,.28]) for (const dy of [-.19,.19]) {
        const bx=x+dx;
        shift = [0,0,.73];
        rod([bx,dy,.15],[bx,dy,.215],.063,steel,6);
        rod([bx,dy,.21],[bx,dy,.24],.034,dark);
        shift = [0,0,-.32];
        rod([bx,dy,-.07],[bx,dy,-.05],.055,steel);
        rod([bx,dy,-.072],[bx,dy,-.07],.023,dark,6);
        rod([bx,dy,-.05],[bx,dy,.16],.026,steel);
      }
      shift = [0,0,.73];
      const axle = x + side*.08;
      const pivot = x + side*.23;
      const pin = x - side*.17;
      rod([pivot,0,.14],[axle,0,.52],.115);
      rod([pin,0,.14],[pin,0,.45],.14,steel);
      rod([pin,0,.2],[pin,0,.35],.148,lime);
      rod([pin,0,.35],[axle,0,.525],.153,metal);
      rod([pin,0,.41],[pin,0,.51],.113,lime);
      rod([pin,0,.506],[pin,0,.534],.124,metal);
      rod([pin,0,.535],[pin,0,.602],.08,steel,6);
      rod([pin,0,.60],[pin,0,.623],.048,dark);
      lathe([axle,-.77,.51],[axle,.77,.51],[[0,.08],[.26,.098],[.4,.131],[.5,.156],[.6,.131],[.74,.098],[1,.08]],metal,36);
      for (const s of [-1,1]) {
        shift=[0,0,.73];
        const hub = d => [axle,d*s,.51];
        rod(hub(.68),hub(1.04),.043,steel);
        shift=[0,.61*s,1.04];
        lathe(hub(.705),hub(1.022),[[0,.111],[0,.19],[.03,.215],[.1,.245],[.18,.258],[.3,.266],[.7,.266],[.82,.258],[.91,.244],[.98,.22],[1,.19],[1,.111],[0,.111]],ivory,56);
        rod(hub(.716),hub(1.012),.114,dark,48);
        rod(hub(1.009),hub(1.022),.096,metal,48);
        rod(hub(1.022),hub(1.025),.078,dark,32);
        rod(hub(1.025),hub(1.03),.059,metal,32);
        shift=[0,.96*s,1.04];
        rod(hub(1.029),hub(1.104),.072,steel,6);
        rod(hub(1.104),hub(1.12),.043,metal,24);
        rod(hub(1.12),hub(1.121),.024,dark,6);
      }
    }
    return new Float32Array(data);
  }

  const vertex = `#version 300 es
  precision highp float;
  in vec3 pos, norm, shift;
  in float mat;
  uniform vec3 angle;
  uniform float expand, zoom, aspect, hop;
  out vec3 normal, point, local;
  flat out int material;
  mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  vec3 turn(vec3 p) {
    p.yz = rot(angle.x)*p.yz;
    p.xz = rot(-angle.y)*p.xz;
    p.xy = rot(angle.z)*p.xy;
    return p;
  }
  void main() {
    local=pos;
    material=int(mat);
    point=turn(pos+expand*(shift-vec3(0.,0.,.51)));
    point.y+=hop;
    normal=turn(norm);
    gl_Position=vec4(point.xy*zoom/vec2(aspect,1.),-point.z*.09,1.-point.z*.095);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  in vec3 normal,point,local;
  flat in int material;
  uniform sampler2D printMap;
  uniform float expand;
  out vec4 color;
  float noiseAt(vec3 p) {
    p = fract(p * vec3(.1031,.11369,.13787));
    p += dot(p,p.yzx + 19.19);
    return fract((p.x + p.y)*p.z);
  }
  float strip(float x,float w) {return 1.-smoothstep(w*.4,w,abs(x));}
  void main(){
    vec3 n=normalize(normal),v=normalize(vec3(0.,0.,10.53)-point);
    if(dot(n,v)<0.)n=-n;
    vec3 r=reflect(-v,n);
    vec3 key=normalize(vec3(.2,.8,1.));
    vec3 cyan=vec3(.03,.91,1.);
    float diff=max(0.,dot(n,key));
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    float grain=noiseAt(floor(local*590.))-.5;
    float patina=noiseAt(floor(local*85.))-.5;
    vec3 albedo=vec3(.45);
    float metal=0., spec=.08, ambient=1.;
    if (material==0) {
      albedo=texture(printMap,vec2(local.x/8.+.5,.5-local.y/2.09)).rgb;
      vec2 b=abs(local.xy)-vec2(1.83,0.);
      float ao=exp(-4.*length(max(abs(b)-vec2(.36,.28),vec2(0.))));
      ambient=1.-ao*.75*(1.-expand);
      spec=.12;
    } else if(material==1) {
      albedo=vec3(.105+grain*.11);
      if(abs(local.x-2.45)<.015 || abs(local.x-2.55)<.03) albedo=vec3(.75,.99,.08);
    } else if(material==2){
      float kick=max(0.,abs(local.x)-2.12);
      float ply=(local.z+.085*local.y*local.y+.24*kick*kick/(kick+.35)+.054)/.108;
      albedo=abs(ply-.45)<.1 ? vec3(.69,.94,.03) : vec3(.88,.64,.39)*(.74+.2*sin(44.*ply));
    } else if(material==3 || material==7) {
      metal=material==3?1.:.76;
      albedo=vec3(.26,.32,.37);
      spec=.55;
    } else if(material==4) albedo=vec3(.05,.065,.076);
    else if(material==5) albedo=vec3(.68,.96,.04);
    else {
      vec2 disk=vec2(abs(local.x)-1.91,local.z-.51);
      float radius=length(disk);
      float a=atan(disk.y,disk.x);
      albedo=vec3(.98,.9,.75)*(.93+patina*.08+grain*.08);
      if((radius<.183 && radius>.176) || (mod(6.*a+10.*radius,6.28)<2. && radius>.189 && radius<.237 && mod(a*17.,2.)<1.2))albedo*=.12;
      if(radius>.258)albedo*=.88+.055*sin(local.y*460.);
    }
    vec3 env=vec3(.12,.16,.21)+vec3(.39)*max(0.,r.y);
    env+=vec3(1.1)*strip(r.y-.69+.13*r.x,.21);
    env+=vec3(.83,.92,1.)*strip(r.x+.58,.08);
    env+=cyan*strip(r.y+.39,.13)+cyan*.47*strip(r.z+.17,.14);
    env+=vec3(.55,.69,.04)*strip(r.x-.89,.038);
    env*=.93+grain*.12+patina*.05;
    vec3 light=vec3(.61+.57*diff)+cyan*.31*max(0.,dot(n,normalize(vec3(-.5,-1.,.1))));
    vec3 c=mix(albedo*light*ambient,env,metal);
    c+=spec*(pow(max(0.,dot(key,r)),60.)+rim)*vec3(.68,1.,1.)+cyan*rim*.38;
    color=vec4(c,1.);
  }`;


  function createRenderer() {
    const gl = canvas.getContext('webgl2', { alpha:true, antialias:true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const geometry = model();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
    for (const [name, size, offset] of [['pos',3,0],['norm',3,3],['mat',1,6],['shift',3,7]]) {
      const attr = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,size,gl.FLOAT,false,40,offset*4);
    }
    const uniform = key => gl.getUniformLocation(program,key);
    const angle=uniform('angle'), expand=uniform('expand'), hop=uniform('hop');
    const zoom=uniform('zoom'), aspect=uniform('aspect');
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([33,46,50,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const art = new Image();
    art.onload = () => {
      try {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        canvas.dataset.texture = 'loaded';
        draw();
      } catch {
        $('gesture').textContent='Drag to rotate · Open via HTTPS for deck art';
      }
    };
    function updatePrint() {
      const press=$('deck-art').value === 'press';
      document.documentElement.dataset.print=press ? 'press' : 'circuit';
      document.querySelector('.cover-photo').src = press ? 'assets/press-cover.webp' : 'assets/circuit-cover.webp';
      art.src = $('deck-art').value === 'press' ? 'assets/press.webp' : 'assets/traces.webp';
    }
    $('deck-art').onchange=updatePrint;
    updatePrint();

    return (pitch,yaw,split,lift) => {
      const scale = Math.min(2,devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth*scale), h = Math.round(canvas.clientHeight*scale);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width=w; canvas.height=h;
        gl.viewport(0,0,w,h);
      }
      const portrait = w < h;
      const ratio = w/h;
      const roll = Math.min(.6, .68/Math.max(ratio,1/ratio));
      const size = Math.min(.208*Math.max(1,ratio),.475*Math.min(1,ratio));
      gl.uniform3f(angle,pitch,yaw,portrait ? Math.PI/2-roll : roll);
      gl.uniform1f(aspect,ratio);
      gl.uniform1f(zoom,size*(1-split*.16));
      gl.uniform1f(expand,split);
      gl.uniform1f(hop,lift);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES,0,geometry.length/10);
    };
  }

  let pitch=-.49, yaw=.51, split=0, lift=0, pointer, paint, raf, goal;
  const degrees = value => Math.round((value*360/tau)%360) + '°';
  function draw() {
    if (!lab.open || !paint) return;
    paint(pitch,yaw,split,lift);
    $('tilt').textContent=degrees(pitch);
    $('yaw').textContent=degrees(yaw);
  }

  function transition(x,y,duration,distance,flip=false) {
    cancelAnimationFrame(raf);
    goal = { pitch:x%tau, yaw:y%tau, split:distance };
    const a=pitch, b=yaw, c=split, start=performance.now();
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    function frame(time) {
      const t = reduced ? 1 : Math.max(0,Math.min(1,(time-start)/duration));
      const k = t*t*(3-2*t);
      split=c+(distance-c)*k;
      pitch=a+(x-a)*k;
      yaw=b+(y-b)*k;
      lift=flip ? 1.95*t*(1-t) : 0;
      draw();
      if(t<1) raf=requestAnimationFrame(frame);
      else {
        pitch%=tau; yaw%=tau;
        goal = null;
        $('flip').disabled=false;
      }
    }
    if(flip) $('flip').disabled=true;
    frame(start);
  }
  const parts=$('parts');
  function explode(on) {
    parts.textContent=on ? 'Assemble' : 'Explode';
    parts.setAttribute('aria-pressed',String(on));
    $('flip').disabled=false;
    transition(on ? -1.02 : -.49, on ? .32 : .51, 650, on ? 1 : 0);
  }
  parts.addEventListener('click',() => explode(parts.getAttribute('aria-pressed')!=='true'));
  $('reset-view').addEventListener('click',()=>explode(false));
  $('flip').addEventListener('click',() => {
    parts.setAttribute('aria-pressed','false');
    parts.textContent='Explode';
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) transition(pitch+Math.PI,yaw,0,0);
    else transition(pitch+tau,yaw,900,0,true);
  });
  function manual(finish = false) {
    cancelAnimationFrame(raf);
    // Closing or grabbing a moving board must leave the hardware in the
    // position promised by the Assemble/Explode button.
    if (goal) {
      split = goal.split;
      if (finish) { pitch = goal.pitch; yaw = goal.yaw; }
      goal = null;
    }
    $('flip').disabled=false;
    lift=0;
  }
  canvas.addEventListener('pointerdown', e => {
    if(pointer || e.button!==0) return;
    manual();
    draw();
    canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove', e => {
    if(!pointer || e.pointerId!==pointer.id) return;
    const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
    const vertical=canvas.clientHeight>canvas.clientWidth;
    const amount=4.6/Math.min(canvas.clientWidth,canvas.clientHeight);
    pitch+=(vertical ? dx : dy)*amount;
    yaw+=(vertical ? -dy : dx)*amount;
    pointer.x=e.clientX;
    pointer.y=e.clientY;
    draw();
  });
  canvas.addEventListener('lostpointercapture',()=>{ pointer=null; });
  canvas.addEventListener('keydown', e => {
    if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    manual();
    if(e.key==='ArrowLeft') yaw-=.15;
    if(e.key==='ArrowRight') yaw+=.15;
    if(e.key==='ArrowUp') pitch-=.15;
    if(e.key==='ArrowDown') pitch+=.15;
    draw();
  });
  new ResizeObserver(draw).observe(canvas);
  lab.addEventListener('close',()=>{ pointer=null; manual(true); });
  canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); manual(); });
  canvas.addEventListener('webglcontextrestored',()=>{ paint=createRenderer();draw(); });
  window.DeckLab = {
    show() {
      try { paint ||= createRenderer(); } catch (err) { console.error(err); }
      if (paint) {
        draw();
        canvas.focus({preventScroll:true});
      } else {
        canvas.hidden=true;
        document.querySelector('.lab-controls').hidden=true;
        document.querySelector('.readout').hidden=true;
        $('studio').classList.add('flat');
        $('gesture').textContent='Deck print · WebGL 2 needed for rotation';
      }
    }
  };
})();
