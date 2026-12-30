// ---------- the picture: one long list of quads, and a few passes over it ----------
// 1. lights into a small picture (colour, and beside it from which side it comes), 2. the ground, lit by them, 3. every quad in the order given, 4. what is very bright spreads, 5. all of it onto the screen.
// Phones without WebGL 2 get the plain drawing at the end of this file.
const cv=$('cv'),VW_={w:390,h:844,d:2,z:.85};let gl=null,GL=null,G2=null;
const KY=.77; // the ground is seen at 50 degrees: this much of its depth is left
const QF=20,MAXQ=2600,QB=new Float32Array(QF*MAXQ);let qn=0;const LF=12,MAXL=150,LB=new Float32Array(LF*MAXL);let ln=0;
// a quad: middle, half its width as a vector, half its height as a vector, where in which sheet, colour, how: 0 a lit figure, 1 its shadow, 2 light (added), 3 plain, 4 a curtain of light, 5 numbers
function quad(x,y,ax,ay,bx,by,u0,v0,u1,v1,lay,mode,r,g,b,a,fx,fy,fl,ex){if(qn>=MAXQ)return;const i=qn++*QF;QB[i]=x;QB[i+1]=y;QB[i+2]=ax;QB[i+3]=ay;QB[i+4]=bx;QB[i+5]=by;QB[i+6]=lay;QB[i+7]=mode;QB[i+8]=u0;QB[i+9]=v0;QB[i+10]=u1;QB[i+11]=v1;QB[i+12]=r;QB[i+13]=g;QB[i+14]=b;QB[i+15]=a;QB[i+16]=fx;QB[i+17]=fy;QB[i+18]=fl||0;QB[i+19]=ex||0}
function light(x,y,rx,ry,r,g,b,k){if(ln>=MAXL||k<=.01)return;const i=ln++*LF;LB[i]=x;LB[i+1]=y;LB[i+2]=rx;LB[i+3]=ry;LB[i+4]=r*k;LB[i+5]=g*k;LB[i+6]=b*k;LB[i+7]=0}
const HEX=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
// ---------- the small pictures for light, smoke and sparks, drawn here at the start: 8 x 4 cells of 128 ----------
const FXN=['glow','ring','spark','smoke','smoke2','shard','streak','disc','hex','warn','arrow','crack','puff','flare','thin','drop','cell','chev','star','wave'];const FXI={};FXN.forEach((n,i)=>FXI[n]=i);
const fxUV=n=>{const i=FXI[n],x=i%8,y=i>>3;return[(x*128+2)/1024,(y*128+2)/512,(x*128+126)/1024,(y*128+126)/512]};const FXU={};FXN.forEach(n=>FXU[n]=fxUV(n));
function fxSheet(){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');const cell=(n,fn)=>{const i=FXI[n];g.save();g.beginPath();g.rect(i%8*128,(i>>3)*128,128,128);g.clip();g.translate(i%8*128+64,(i>>3)*128+64);fn();g.restore()},rad=(st,r=62)=>{const q=g.createRadialGradient(0,0,0,0,0,r);for(const[p,a]of st)q.addColorStop(p,`rgba(255,255,255,${a})`);return q},R=rng(5);
  cell('glow',()=>{g.fillStyle=rad([[0,1],[.12,.72],[.3,.34],[.6,.09],[1,0]]);g.fillRect(-64,-64,128,128)});cell('disc',()=>{g.fillStyle=rad([[0,1],[.86,1],[.97,0]]);g.fillRect(-64,-64,128,128)});
  cell('ring',()=>{g.fillStyle=rad([[0,0],[.72,0],[.88,.5],[.93,1],[.965,.35],[1,0]]);g.fillRect(-64,-64,128,128)});cell('thin',()=>{g.fillStyle=rad([[0,.10],[.80,.16],[.945,.3],[.96,1],[.985,1],[1,0]]);g.fillRect(-64,-64,128,128)});cell('wave',()=>{g.fillStyle=rad([[0,0],[.3,0],[.8,.35],[.95,1],[1,0]]);g.fillRect(-64,-64,128,128)});
  cell('spark',()=>{g.scale(1,.16);g.fillStyle=rad([[0,1],[.25,.8],[.6,.25],[1,0]]);g.fillRect(-64,-400,128,800)});cell('streak',()=>{const q=g.createLinearGradient(-62,0,62,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.75,'rgba(255,255,255,.7)');q.addColorStop(1,'#fff');g.fillStyle=q;g.beginPath();g.moveTo(-62,0);g.quadraticCurveTo(20,-16,58,-9);g.arc(54,0,9,-1.5,1.5);g.quadraticCurveTo(20,16,-62,0);g.fill()});
  const blob=(n,k,s)=>{for(let i=0;i<n;i++){const a=R()*TAU,d=R()*30,r=14+R()*24;g.save();g.translate(cos(a)*d,sin(a)*d);g.fillStyle=rad([[0,k],[.5,k*.5],[1,0]],r*s);g.fillRect(-60,-60,120,120);g.restore()}};cell('smoke',()=>blob(26,.16,1));cell('smoke2',()=>blob(40,.13,.8));cell('puff',()=>blob(14,.3,.9));
  cell('shard',()=>{g.fillStyle='#fff';g.beginPath();g.moveTo(-26,10);g.lineTo(-6,-22);g.lineTo(28,-6);g.lineTo(8,20);g.closePath();g.fill()});cell('hex',()=>{g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();for(let i=0;i<7;i++){const a=i/6*TAU+TAU/12;g.lineTo(cos(a)*54,sin(a)*54)}g.stroke()});
  cell('warn',()=>{g.fillStyle=rad([[0,.10],[.90,.20],[.925,1],[.96,1],[.975,0]]);g.fillRect(-64,-64,128,128);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=5;for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(cos(a)*42,sin(a)*42);g.lineTo(cos(a)*52,sin(a)*52);g.stroke()}});
  cell('arrow',()=>{g.fillStyle='#fff';g.beginPath();g.moveTo(46,0);g.lineTo(-26,-34);g.lineTo(-10,0);g.lineTo(-26,34);g.closePath();g.fill()});cell('chev',()=>{g.strokeStyle='#fff';g.lineWidth=13;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(-18,-36);g.lineTo(20,0);g.lineTo(-18,36);g.stroke()});
  cell('crack',()=>{g.strokeStyle='#fff';g.lineCap='round';for(let i=0;i<9;i++){let a=i/9*TAU+R()*.5,x=0,y=0;g.lineWidth=6;for(let k=0;k<5;k++){g.beginPath();g.moveTo(x,y);a+=(R()-.5)*1.1;x+=cos(a)*(9+R()*6);y+=sin(a)*(9+R()*6);g.lineTo(x,y);g.stroke();g.lineWidth*=.66}}g.fillStyle=rad([[0,.9],[.3,.5],[.7,.12],[1,0]]);g.fillRect(-64,-64,128,128)});
  cell('flare',()=>{g.globalCompositeOperation='lighter';g.fillStyle=rad([[0,1],[.1,.6],[.35,.16],[1,0]]);g.fillRect(-64,-64,128,128);for(const s of[[1,.05],[.05,1]]){g.save();g.scale(s[0],s[1]);g.fillStyle=rad([[0,.9],[.4,.35],[1,0]]);g.fillRect(-1300,-1300,2600,2600);g.restore()}});cell('star',()=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,r=i%2?12:52;g.lineTo(cos(a)*r,sin(a)*r)}g.fill()});
  cell('drop',()=>{g.fillStyle=rad([[0,1],[.55,.95],[.8,.5],[1,0]]);g.scale(1,.8);g.fillRect(-64,-80,128,160)});cell('cell',()=>{g.fillStyle='#fff';g.fillRect(-60,-60,120,120)});
  // the last row: figures for the numbers of the field
  g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font="800 92px Saira,'Arial Narrow',sans-serif";for(let i=0;i<12;i++){g.save();g.translate(i*85.33+42.6,448);g.fillText('0123456789+!'[i],0,6);g.restore()}return c}
const numUV=i=>[(i*85.33+6)/1024,(384+10)/512,(i*85.33+79)/1024,(384+118)/512];
// ---------- the programs ----------
const VS=`#version 300 es
layout(location=0) in vec2 q;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;layout(location=5) in vec4 i4;
uniform vec2 V;out vec2 uv;out vec2 qq;flat out vec4 col;flat out vec4 m;flat out vec2 ex;
void main(){vec2 p=i0.xy+q.x*i0.zw+q.y*i1.xy;gl_Position=vec4(p.x*V.x-1.,1.-p.y*V.y,0.,1.);uv=mix(i2.xy,i2.zw,q*.5+.5);qq=q;col=i3;m=vec4(i1.zw,i4.x*V.x*.5,1.-i4.y*V.y*.5);ex=i4.zw;}`;
const FS=`#version 300 es
precision highp float;precision mediump sampler2DArray;in vec2 uv;in vec2 qq;flat in vec4 col;flat in vec4 m;flat in vec2 ex;uniform sampler2DArray A,N;uniform sampler2D X,L0,L1;uniform vec3 amb;uniform float T,lit;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){int k=int(m.y+.5);
 if(k==0){vec4 t=texture(A,vec3(uv,m.x));if(t.a<.012&&t.r+t.g+t.b<.02)discard;vec4 n=texture(N,vec3(uv,m.x));float gw=smoothstep(.12,.75,n.b);vec3 c=t.rgb;if(lit>.5){vec3 l=texture(L0,m.zw).rgb;vec4 d4=texture(L1,m.zw);vec2 d=d4.xz-d4.yw,s=n.xy*2.-1.;float I=max(max(l.r,l.g),l.b)+.02,z=sqrt(max(.05,1.-dot(s,s)));c*=amb+l*max(.12,.42+1.25*dot(s,vec2(d.x,-d.y))/I*.9+z*.25);}else c*=amb+.35;
   c=mix(c,t.rgb*1.18,gw);c=mix(c,vec3(t.a),ex.x);o=vec4(c*col.rgb,t.a)*col.a;}
 else if(k==1){float a=texture(A,vec3(uv,m.x)).a*col.a*(1.-smoothstep(-.6,1.,-qq.y*.9));o=vec4(col.rgb*a,a);}
 else if(k==2){float v=texture(X,uv).a;o=vec4(col.rgb*v*col.a,0.);}
 else if(k==3){float v=texture(X,uv).a*col.a;o=vec4(col.rgb*v,v);}
 else if(k==4){ // light between two posts: bright at the ground, thin above, with something running through it
   float x=abs(qq.x),y=(1.-qq.y)*.5,n=h(floor(vec2(qq.x*26.,y*9.-T*2.2)))*.5+h(floor(vec2(qq.x*61.,y*4.+T*1.3)))*.35;float e=1.-smoothstep(.86,1.,x);float v=((1.-y)*(.62+.55*n)+pow(1.-y,14.)*.8)*e+pow(x,26.)*.6*(1.-y);v*=.88+.12*sin(T*7.+qq.x*4.);o=vec4(col.rgb*v*col.a*.95+vec3(1.)*pow(1.-y,26.)*e*.5*col.a,min(.86,v*.86)*col.a);}
 else if(k==5){float v=texture(X,uv).a;o=vec4(col.rgb*v,v)*col.a;}
 else{ // a beam: white inside
   float y=abs(qq.y),v=exp(-y*y*5.),c=exp(-y*y*60.);float w=.85+.15*sin(qq.x*30.-T*40.);o=vec4((col.rgb*v*.95+vec3(1.)*c)*col.a*w,min(.8,v*.75)*col.a);}
}`;
const VQ=`#version 300 es
layout(location=0) in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
const FG=`#version 300 es
precision highp float;in vec2 u;uniform sampler2D C,H,L0,L1;uniform vec4 cam;uniform vec3 amb,tint;uniform float T,lit,wet;out vec4 o;
void main(){vec2 w=cam.xy+vec2(u.x-.5,.5-u.y)*cam.zw,p=w/540.;vec3 c=texture(C,p).rgb,far=texture(C,p*.213+.37).rgb;c*=.62+.95*dot(far,vec3(.5,.6,.5));vec3 h=texture(H,p).rgb;vec2 s=h.xy*2.-1.;float g=dot(s,normalize(vec2(-.62,-.62)))*.9;
 vec3 r;if(lit>.5){vec3 l=texture(L0,u).rgb;vec4 d4=texture(L1,u);vec2 d=d4.xz-d4.yw;float I=max(max(l.r,l.g),l.b)+.02;float k=max(.1,.55+1.7*dot(s,d)/I);r=c*(amb*(1.+g)+l*k*1.5);float sp=pow(max(0.,dot(s,d)/I*.8+.32),6.);r+=l*sp*wet;}else r=c*(amb*(1.+g)+.16);
 r+=vec3(1.,.36,.08)*h.z*h.z*(1.15+.35*sin(T*1.1+w.x*.013+w.y*.017))*step(.05,h.z)*tint.x;o=vec4(r,1.);}`;
const FL=`#version 300 es
precision mediump float;in vec2 qq;flat in vec3 c;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){float d=dot(qq,qq);if(d>=1.)discard;float f=(1.-d)*(1.-d);a=vec4(c*f,1.);float I=max(max(c.r,c.g),c.b)*f;vec2 n=-qq*min(1.,1./(.25+length(qq)));b=vec4(max(n.x,0.),max(-n.x,0.),max(n.y,0.),max(-n.y,0.))*I;}`;
const VL=`#version 300 es
layout(location=0) in vec2 q;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;uniform vec2 V;out vec2 qq;flat out vec3 c;void main(){vec2 p=i0.xy+q*i0.zw;gl_Position=vec4(p.x*V.x-1.,1.-p.y*V.y,0.,1.);qq=q;c=i1.rgb;}`;
const FB=`#version 300 es
precision mediump float;in vec2 u;uniform sampler2D S;uniform vec2 d;uniform float th;out vec4 o;void main(){vec3 c=vec3(0.);float w[5]=float[](.227,.194,.121,.054,.016);for(int i=-4;i<=4;i++){vec3 t=texture(S,u+d*float(i)).rgb;if(th>0.)t=max(vec3(0.),t-th)*1.5;c+=t*w[abs(i)];}o=vec4(c,1.);}`;
const FC=`#version 300 es
precision highp float;in vec2 u;uniform sampler2D S,B1,B2;uniform vec4 g;uniform vec3 vig,lift;uniform float T,ab,sat;out vec4 o;
void main(){vec2 q=u-.5;vec3 c;if(ab>.001)c=vec3(texture(S,u+q*ab).r,texture(S,u).g,texture(S,u-q*ab).b);else c=texture(S,u).rgb;c+=texture(B1,u).rgb*.5+texture(B2,u).rgb*.6;float v=dot(q*vec2(1.,.92),q*vec2(1.,.92));c*=1.-v*1.05;c=mix(c,vig,clamp(v*2.6-.12,0.,1.)*g.x);c+=lift*.03;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=c/(1.+max(0.,l-.72)*.55);c=pow(max(c,0.),vec3(.96));c+=(fract(sin(dot(u*913.7+T,vec2(12.98,78.23)))*43758.5)-.5)*.012;c=mix(c,vec3(1.),g.y);o=vec4(c*g.z,1.);}`;
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error('shader: '+gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('program: '+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}}
function tex2(w,h,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const c=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,c);return t}
function target(w,h,n=1){const f=gl.createFramebuffer(),t=[];gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(let i=0;i<n;i++){const x=tex2(w,h);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0);t.push(x)}if(n>1)gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);return{f,t,w,h}}
const dropT=t=>{if(t){gl.deleteFramebuffer(t.f);t.t.forEach(x=>gl.deleteTexture(x))}};
function glStart(){try{gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false})}catch(e){gl=null}
  if(!gl||SET.q==='plain'){gl=null;G2=cv.getContext('2d',{alpha:false});return}
  GL={main:prog(VS,FS),gnd:prog(VQ,FG),lit:prog(VL,FL),blur:prog(VQ,FB),comp:prog(VQ,FC)};
  const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const vao=(fl,max,at)=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);if(fl){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,fl*max*4,gl.DYNAMIC_DRAW);for(let i=0;i<at;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,fl*4,i*16);gl.vertexAttribDivisor(1+i,1)}}gl.bindVertexArray(null);return{v,b}};
  GL.q=vao(QF,MAXQ,5);GL.l=vao(LF,MAXL,2);GL.f=vao(0);GL.fx=tex2(0,0);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const arr=(s,lv)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,s,s,ATLAS.n);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
  GL.A=arr(2048,3);GL.N=arr(1024,2);GL.w={};GL.gen=(GL.gen||0)+1;fxUp();
  // what a sampler gets that isn't used without the light: a place left empty costs a warning a draw on Android
  GL.none=tex2(1,1)}
function fxUp(){if(!gl)return;gl.bindTexture(gl.TEXTURE_2D,GL.fx);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fxSheet())}
// ---------- pictures: fetched once, kept as pictures so that they can be handed over again when the phone has thrown the graphics away ----------
const PIC={};const gfxUrl=n=>'gr/'+n+'.webp';
function pic(n){if(PIC[n])return PIC[n];const p=PIC[n]={ok:0,im:null,want:[]};const im=new Image();im.decoding='async';im.onload=()=>{const done=()=>{p.im=im;p.ok=1;for(const f of p.want.splice(0))f(im)};im.decode?im.decode().then(done,done):done()};im.onerror=()=>{p.bad=(p.bad||0)+1;if(p.bad<4)setTimeout(()=>{im.src=gfxUrl(n)+'?'+p.bad},900*p.bad)};im.src=gfxUrl(n);return p}
const picThen=(n,f)=>{const p=pic(n);p.ok?f(p.im):p.want.push(f)};
const LOADED={a:[],g:{}};
function loadSheet(i){if(LOADED.a[i])return;LOADED.a[i]=1;const put=(n,t,m)=>picThen(n,im=>{if(!gl)return;gl.bindTexture(gl.TEXTURE_2D_ARRAY,GL[t]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t==='A');gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,im.naturalWidth,im.naturalHeight,1,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);if(t==='A')LOADED.a[i]=2});put('a'+i,'A');put('n'+i,'N')}
function loadGround(w){if(!gl||GL.w[w]){pic('g_'+w);return}const o=GL.w[w]={c:tex2(0,0,{rep:1,mip:1}),h:tex2(0,0,{rep:1,mip:1}),ok:0};for(const[k,n]of[['c','g_'],['h','h_']])picThen(n+w,im=>{if(!gl)return;gl.bindTexture(gl.TEXTURE_2D,o[k]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);o.ok++})}
function glSize(){const w=max(2,round(VW_.w*VW_.d)),h=max(2,round(VW_.h*VW_.d));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}if(!gl||GL.sw===w&&GL.sh===h&&GL.hq===HQ())return;GL.sw=w;GL.sh=h;GL.hq=HQ();for(const k of['S','L','B','C','D','E'])dropT(GL[k]);GL.S=GL.hq?target(w,h):null;GL.L=GL.hq?target(max(2,w>>3),max(2,h>>3),2):null;GL.B=GL.hq?target(w>>2,h>>2):null;GL.C=GL.hq?target(w>>2,h>>2):null;GL.D=GL.hq?target(w>>4,h>>4):null;GL.E=GL.hq?target(w>>4,h>>4):null}
const HQ=()=>SET.q==='high'||SET.q==='auto'&&!PERF.low;
const PERF={low:0,avg:16,n:0,slow:0};
const bindT=(u,t,k)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(k||gl.TEXTURE_2D,t)};
// F: what this picture looks like (amb, the light of the world; vig, the colour at the edges; hurt, flash, dim ...)
function glDraw(F){const W=VW_.w,H=VW_.h,hq=GL.hq;gl.disable(gl.DEPTH_TEST);
  if(hq){gl.bindFramebuffer(gl.FRAMEBUFFER,GL.L.f);gl.viewport(0,0,GL.L.w,GL.L.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(ln){gl.useProgram(GL.lit.p);gl.uniform2f(GL.lit.u.V,2/W,2/H);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(GL.l.v);gl.bindBuffer(gl.ARRAY_BUFFER,GL.l.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,LB,0,ln*LF);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,ln)}gl.bindFramebuffer(gl.FRAMEBUFFER,GL.S.f)}else gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,GL.sw,GL.sh);gl.disable(gl.BLEND);const wd=GL.w[F.world];
  if(wd&&wd.ok>1){const P=GL.gnd;gl.useProgram(P.p);bindT(0,wd.c);bindT(1,wd.h);bindT(2,hq?GL.L.t[0]:GL.none);bindT(3,hq?GL.L.t[1]:GL.none);gl.uniform1i(P.u.C,0);gl.uniform1i(P.u.H,1);gl.uniform1i(P.u.L0,2);gl.uniform1i(P.u.L1,3);gl.uniform4f(P.u.cam,F.x,F.y,W/F.z,H/F.z/KY);gl.uniform3fv(P.u.amb,F.amb);gl.uniform3f(P.u.tint,F.ember,0,0);gl.uniform1f(P.u.T,F.t);gl.uniform1f(P.u.lit,hq?1:0);gl.uniform1f(P.u.wet,F.wet);gl.bindVertexArray(GL.f.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}else{gl.clearColor(.03,.03,.045,1);gl.clear(gl.COLOR_BUFFER_BIT)}
  if(qn){const P=GL.main;gl.useProgram(P.p);gl.uniform2f(P.u.V,2/W,2/H);bindT(0,GL.A,gl.TEXTURE_2D_ARRAY);bindT(1,GL.N,gl.TEXTURE_2D_ARRAY);bindT(2,GL.fx);bindT(3,hq?GL.L.t[0]:GL.none);bindT(4,hq?GL.L.t[1]:GL.none);gl.uniform1i(P.u.A,0);gl.uniform1i(P.u.N,1);gl.uniform1i(P.u.X,2);gl.uniform1i(P.u.L0,3);gl.uniform1i(P.u.L1,4);gl.uniform3fv(P.u.amb,F.figs);gl.uniform1f(P.u.T,F.t%64);gl.uniform1f(P.u.lit,hq?1:0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(GL.q.v);gl.bindBuffer(gl.ARRAY_BUFFER,GL.q.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,QB,0,qn*QF);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,qn);gl.disable(gl.BLEND)}
  if(!hq)return;
  const bl=(src,dst,dx,dy,th)=>{const P=GL.blur;gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.useProgram(P.p);bindT(0,src);gl.uniform1i(P.u.S,0);gl.uniform2f(P.u.d,dx/dst.w,dy/dst.h);gl.uniform1f(P.u.th,th);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};gl.bindVertexArray(GL.f.v);
  bl(GL.S.t[0],GL.B,1.1,0,.62);bl(GL.B.t[0],GL.C,0,1.1,0);bl(GL.C.t[0],GL.D,1.2,0,0);bl(GL.D.t[0],GL.E,0,1.2,0);
  const P=GL.comp;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,GL.sw,GL.sh);gl.useProgram(P.p);bindT(0,GL.S.t[0]);bindT(1,GL.C.t[0]);bindT(2,GL.E.t[0]);gl.uniform1i(P.u.S,0);gl.uniform1i(P.u.B1,1);gl.uniform1i(P.u.B2,2);gl.uniform4f(P.u.g,F.edge,F.flash,F.dim,0);gl.uniform3fv(P.u.vig,F.vig);gl.uniform3fv(P.u.lift,F.lift);gl.uniform1f(P.u.T,F.t%7);gl.uniform1f(P.u.ab,F.ab);gl.uniform1f(P.u.sat,F.sat);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
if(DOM&&cv){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();GL&&(GL.lost=1)});cv.addEventListener('webglcontextrestored',()=>{const had=LOADED.a.map(v=>v);LOADED.a=[];glStart();glSize();had.forEach((v,i)=>v&&loadSheet(i));loadGround(S?S.world:META.world)})}
// ---------- the same list without the graphics chip: figures, round shadows, light ----------
const TINT={};let P2=null;
function drawPlain(F){const g=G2,W=VW_.w,H=VW_.h,d=VW_.d;g.setTransform(d,0,0,d,0,0);const im=PIC['g_'+F.world];if(im&&im.ok){const k=F.z*540/1024,s=1024*k,sy=s*KY,x0=-(((F.x*F.z-W/2)%s)+s)%s,y0=-(((F.y*F.z*KY-H/2)%sy)+sy)%sy;for(let y=y0;y<H;y+=sy)for(let x=x0;x<W;x+=s)g.drawImage(im.im,x,y,s+1,sy+1);g.fillStyle='rgba(6,6,12,.5)';g.fillRect(0,0,W,H)}else{g.fillStyle='#08080c';g.fillRect(0,0,W,H)}
  if(!P2)P2=fxSheet();for(let n=0;n<qn;n++){const i=n*QF,m=QB[i+7],a=min(1,QB[i+15]);if(a<=.02)continue;if(m===1)continue;const u0=QB[i+8],v0=QB[i+9],u1=QB[i+10],v1=QB[i+11];g.setTransform(QB[i+2]*d,QB[i+3]*d,QB[i+4]*d,QB[i+5]*d,QB[i]*d,QB[i+1]*d);
    if(m===0){const p=PIC['a'+QB[i+6]];if(!p||!p.ok)continue;g.globalAlpha=a;g.drawImage(p.im,u0*2048,v0*2048,(u1-u0)*2048,(v1-v0)*2048,-1,-1,2,2)}
    else{const c=`rgb(${QB[i+12]*255|0},${QB[i+13]*255|0},${QB[i+14]*255|0})`;if(m===2||m===3||m===5){const w=(u1-u0)*1024,h=(v1-v0)*512,k=(u0*1024|0)+'|'+(v0*512|0)+c;let t=TINT[k];if(!t){t=TINT[k]=document.createElement('canvas');t.width=t.height=48;const q=t.getContext('2d');q.drawImage(P2,u0*1024,v0*512,w,h,0,0,48,48);q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,48,48)}g.globalAlpha=a;if(m===2)g.globalCompositeOperation='lighter';g.drawImage(t,-1,-1,2,2)}else{const k=m+c;let t=TINT[k];if(!t){t=TINT[k]=document.createElement('canvas');t.width=4;t.height=48;const q=t.getContext('2d'),r=q.createLinearGradient(0,0,0,48),v=c.replace('rgb','rgba').slice(0,-1);for(const[o,l]of m===4?[[0,0],[.45,.18],[.9,.6],[1,1]]:[[0,0],[.35,.35],[.5,1],[.65,.35],[1,0]])r.addColorStop(o,v+','+l+')');q.fillStyle=r;q.fillRect(0,0,4,48)}g.globalAlpha=a;g.globalCompositeOperation='lighter';g.drawImage(t,-1,-1,2,2)}}
    g.globalCompositeOperation='source-over'}
  g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);if(Object.keys(TINT).length>300)for(const k in TINT)delete TINT[k]}
