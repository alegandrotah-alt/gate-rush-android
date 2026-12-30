// The forge: draws figures made of distance fields as black metal, char, bone, scales and raw muscle under hard light,
// with cracks and cores that glow. The same code runs in node (tools/bake.js) and on the phone (a worker), so a monster
// fused in a duel looks exactly like the ones that were made beforehand.
#include <math.h>
#include <stdint.h>
#ifdef NATIVE /* tools/forge_native.c: the same code for this machine, with two threads, for baking */
#define EX(n)
#define TL __thread
#else
#define EX(n) __attribute__((export_name(#n)))
#define TL
#endif
typedef float F;
#define MAXP 640
#define PS 28
#define MAXM 96
#define MS 28
#define GC 7
#define GF 4
#define G (GC*GF)
#define CL 64
#define ML 12
static F P[MAXP*PS], M[MAXM*MS], C[80], PR[24*34], LT[ML*8];
static int np,nl_;
static uint16_t cell[G*G*G][CL], coarse[GC*GC*GC][MAXP+1];
static F cellD[G*G*G];
static F bx0,by0,bz0,bx1,by1,bz1,cs[3],gi[3],cr;
static F NT[32*32*32];
static F *acc,*emi,*aux; static uint8_t *out; static int cap;
// the second picture, for the light on the table, 9 bytes a point: which way it faces (across, up), how smooth it is, how near, how much it glows by itself, how much light comes through it, and its bare colour
#define GB 9
static uint8_t *gb,*gq; static TL F GO[GB]; static F RT[3],UP[3],FW[3];
static F *bl0,*bl1,*bl2;
static uint32_t rs=1;
static F *zb;
static F *GL; static int glw,glh;
#ifdef NATIVE
#include <stdlib.h>
static void* grab(uint32_t n){ return calloc(1,n+64); }
#else
extern unsigned char __heap_base;
static uint8_t *heap;
static void* grab(uint32_t n){
  n=(n+15)&~15u; if(!heap) heap=&__heap_base;
  heap=(uint8_t*)(((uintptr_t)heap+15)&~(uintptr_t)15);
  uint8_t*r=heap; heap+=n;
  uint32_t need=((uintptr_t)heap+65535)>>16, have=__builtin_wasm_memory_size(0);
  if(need>have) __builtin_wasm_memory_grow(0,need-have);
  return r;
}
#endif
static inline F mn(F a,F b){return a<b?a:b;}
static inline F mx(F a,F b){return a>b?a:b;}
static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;}
static inline F ab(F x){return __builtin_fabsf(x);}
static inline F sq(F x){return __builtin_sqrtf(x);}
static inline F fl(F x){return __builtin_floorf(x);}
static inline F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static F rnd(void){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs&0xffffff)/16777216.f;}

static void finer(void); static void firmament(void);
EX(prims) F* prims(void){return P;}
EX(mats) F* mats(void){return M;}
EX(cam) F* camp(void){return C;}
EX(prof) F* prof(void){return PR;}
EX(lamps) F* lamps(void){return LT;}
EX(init) void init(int maxPixels){
  cap=maxPixels; acc=grab(maxPixels*16); out=grab(maxPixels*4); aux=grab(maxPixels*8); emi=grab(maxPixels*12);
  bl0=grab(maxPixels/4*12+4096); bl1=grab(maxPixels/4*12+4096); bl2=grab(maxPixels/4*12+4096); zb=grab(maxPixels*4/3+8192); gb=grab(maxPixels*GB); gq=grab(maxPixels);
  rs=77; for(int i=0;i<32*32*32;i++) NT[i]=rnd()*2-1;
  finer(); firmament();
}
EX(glyph) F* glyph(int w,int h){glw=w;glh=h;GL=grab(w*h*4);return GL;}

static inline F noise(F x,F y,F z){ // tileable value noise, -1..1
  F fx=fl(x),fy=fl(y),fz=fl(z); int ix=(int)fx,iy=(int)fy,iz=(int)fz;
  x-=fx;y-=fy;z-=fz; x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
  int x0=ix&31,x1=(ix+1)&31,y0=(iy&31)<<5,y1=((iy+1)&31)<<5,z0=(iz&31)<<10,z1=((iz+1)&31)<<10;
  F a=NT[x0|y0|z0]+(NT[x1|y0|z0]-NT[x0|y0|z0])*x, b=NT[x0|y1|z0]+(NT[x1|y1|z0]-NT[x0|y1|z0])*x;
  F c=NT[x0|y0|z1]+(NT[x1|y0|z1]-NT[x0|y0|z1])*x, d=NT[x0|y1|z1]+(NT[x1|y1|z1]-NT[x0|y1|z1])*x;
  a+=(b-a)*y; c+=(d-c)*y; return a+(c-a)*z;
}
// gradient noise with its slope: finer and less blotchy, for everything small on a surface
static F GV[64*3]; static uint8_t GI[32*32*32];
static void norm(F*v);
static void finer(void){ for(int i=0;i<64;i++){ F*g=GV+i*3; do{ g[0]=rnd()*2-1;g[1]=rnd()*2-1;g[2]=rnd()*2-1; }while(g[0]*g[0]+g[1]*g[1]+g[2]*g[2]>1); norm(g); } for(int i=0;i<32*32*32;i++) GI[i]=(uint8_t)(rnd()*64); }
static F gnoise(F x,F y,F z,F*o){
  F fx=fl(x),fy=fl(y),fz=fl(z); int ix=(int)fx,iy=(int)fy,iz=(int)fz; x-=fx;y-=fy;z-=fz;
  F u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10); int X[2]={ix&31,(ix+1)&31},Y[2]={(iy&31)<<5,((iy+1)&31)<<5},Z[2]={(iz&31)<<10,((iz+1)&31)<<10};
  F K[8]; const F*g[8]; for(int k=0;k<8;k++){ const F*q=g[k]=GV+GI[X[k&1]|Y[k>>1&1]|Z[k>>2]]*3; K[k]=q[0]*(x-(k&1))+q[1]*(y-(k>>1&1))+q[2]*(z-(k>>2)); }
  F a=K[0]+(K[1]-K[0])*u,b=K[2]+(K[3]-K[2])*u,c=K[4]+(K[5]-K[4])*u,d=K[6]+(K[7]-K[6])*u,e=a+(b-a)*v,f=c+(d-c)*v;
  if(o){ F du=30*x*x*(x*(x-2)+1),dv=30*y*y*(y*(y-2)+1),dw=30*z*z*(z*(z-2)+1); for(int j=0;j<3;j++){ F p=g[0][j]+(g[1][j]-g[0][j])*u,q=g[2][j]+(g[3][j]-g[2][j])*u,r=g[4][j]+(g[5][j]-g[4][j])*u,t=g[6][j]+(g[7][j]-g[6][j])*u; p+=(q-p)*v; r+=(t-r)*v; o[j]=(p+(r-p)*w)*1.7f; }
    F m0=(K[1]-K[0])+((K[3]-K[2])-(K[1]-K[0]))*v,m1=(K[5]-K[4])+((K[7]-K[6])-(K[5]-K[4]))*v; o[0]+=du*(m0+(m1-m0)*w)*1.7f; o[1]+=dv*((b-a)+((d-c)-(b-a))*w)*1.7f; o[2]+=dw*(f-e)*1.7f; }
  return (e+(f-e)*w)*1.7f;
}
// cells: distance to the nearest point and to the border between the two nearest ones
static F cells(F x,F y,F z,F*edge){
  F fx=fl(x-.5f),fy=fl(y-.5f),fz=fl(z-.5f); F d1=9,d2=9;
  for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++){
    F cx=fx+i,cy=fy+j,cz=fz+k; uint32_t h=((uint32_t)(int)cx*73856093u)^((uint32_t)(int)cy*19349663u)^((uint32_t)(int)cz*83492791u); h=(h^(h>>13))*1274126177u;h^=h>>16;
    F a=cx+.5f+((h&255)/255.f-.5f)*.8f-x,b=cy+.5f+((h>>8&255)/255.f-.5f)*.8f-y,c=cz+.5f+((h>>16&255)/255.f-.5f)*.8f-z; F d=a*a+b*b+c*c;
    if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; }
  d1=sq(d1);d2=sq(d2);*edge=d2-d1;return d1;
}
// the same, and a slope of its own for every cell: scales and splinters don't lie quite flat
static F tilted(F x,F y,F z,F*edge,F*tl,F k){
  F fx=fl(x-.5f),fy=fl(y-.5f),fz=fl(z-.5f); F d1=9,d2=9; uint32_t id=0;
  for(int q=0;q<8;q++){ F cx=fx+(q&1),cy=fy+(q>>1&1),cz=fz+(q>>2); uint32_t h=((uint32_t)(int)cx*73856093u)^((uint32_t)(int)cy*19349663u)^((uint32_t)(int)cz*83492791u); h=(h^(h>>13))*1274126177u;h^=h>>16;
    F a=cx+.5f+((h&255)/255.f-.5f)*.8f-x,b=cy+.5f+((h>>8&255)/255.f-.5f)*.8f-y,c=cz+.5f+((h>>16&255)/255.f-.5f)*.8f-z; F d=a*a+b*b+c*c;
    if(d<d1){d2=d1;d1=d;id=h;} else if(d<d2) d2=d; }
  d1=__builtin_sqrtf(d1);d2=__builtin_sqrtf(d2);*edge=d2-d1; id=id*2654435761u; tl[0]=((id&255)/255.f-.5f)*k;tl[1]=((id>>8&255)/255.f-.5f)*k;tl[2]=((id>>16&255)/255.f-.5f)*k; return d1;
}
static inline F len2(F a,F b){return sq(a*a+b*b);}
static inline F len3(F a,F b,F c){return sq(a*a+b*b+c*c);}
static F poly(const F*v,int n,F x,F y){
  F d=1e9; int s=1;
  for(int i=0,j=n-1;i<n;j=i,i++){
    F ex=v[j*2]-v[i*2],ey=v[j*2+1]-v[i*2+1],wx=x-v[i*2],wy=y-v[i*2+1];
    F h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9f),0,1),qx=wx-ex*h,qy=wy-ey*h; d=mn(d,qx*qx+qy*qy);
    int c1=y>=v[i*2+1],c2=y<v[j*2+1],c3=ex*wy>ey*wx; if((c1&&c2&&c3)||(!c1&&!c2&&!c3)) s=-s;
  }
  return s*sq(d);
}
static const F BOLT[14]={.10f,1.f, .52f,1.f, .30f,.58f, .58f,.58f, -.02f,0.f, .10f,.42f, -.18f,.42f};
static F ell(F x,F y,F z,F a,F b,F c){
  F ux=x/a,uy=y/b,uz=z/c,k0=len3(ux,uy,uz); ux/=a;uy/=b;uz/=c; F k1=len3(ux,uy,uz);
  return k1>1e-5f? k0*(k0-1)/k1 : -mn(a,mn(b,c));
}
static inline F ext(F d,F z,F h,F r){
  F a=d+r,b=ab(z)-h+r; return mn(mx(a,b),0)+len2(mx(a,0),mx(b,0))-r;
}
static inline F edged(F r,F z,F w,F h){ // a flat shape ground to an edge: thickness 0 at its rim, h where it is w deep
  F k=len2(w,h); return mx((r*h+ab(z)*w)/k,ab(z)-h);
}
static F prim(const F*q,F wx,F wy,F wz){
  F px=wx-q[4],py=wy-q[5],pz=wz-q[6];
  F x=q[7]*px+q[8]*py+q[9]*pz,y=q[10]*px+q[11]*py+q[12]*pz,z=q[13]*px+q[14]*py+q[15]*pz;
  F a=q[16],b=q[17],c=q[18],d=q[19];
  switch((int)q[0]){
    case 0: return ell(x,y,z,a,b,c);
    case 1:{ F f=1; if(d<.999f){z/=d;f=d;} F qx=len2(x,z),h=c,m=(a-b)/h,n=sq(mx(1-m*m,0)),k=-m*qx+n*y,r;
      if(k<0) r=len2(qx,y)-a; else if(k>n*h) r=len2(qx,y-h)-b; else r=qx*n+y*m-a;
      return r*f; }
    case 2:{ F X=ab(x)-a+d,Y=ab(y)-b+d,Z=ab(z)-c+d; return len3(mx(X,0),mx(Y,0),mx(Z,0))+mn(mx(X,mx(Y,Z)),0)-d; }
    case 3:{ F X=ab(x),k=(d*X>c*y)?(X*c+y*d):len2(X,y); return sq(mx(x*x+y*y+z*z+a*a-2*a*k,0))-b; }
    case 4:{ F X=len2(x,z)-a+c,Y=ab(y)-b+c; return mn(mx(X,Y),0)+len2(mx(X,0),mx(Y,0))-c; }
    case 5:{ F e=ell(x,y,z,a,b,c),f=d-y,k=.02f,h=k-ab(e-f); return mx(e,f)+(h>0?h*h/(4*k):0); }
    case 6:{ F yy=y-a*.5f; z+=d*yy*yy; F h=a*.5f,w=b,D=(h*h-w*w)/(2*w),R=w+D,X=ab(x),Y=ab(yy);
      F e=((Y-h)*D>X*h)?len2(X,Y-h):len2(X+D,Y)-R; return edged(e,z,w*.9f,c)*.85f; }
    case 7:{ F X=ab(x),Y=y; const F k1x=.809017f,k1y=-.587785f; F t=2*mx(k1x*X+k1y*Y,0);X-=t*k1x;Y-=t*k1y;
      t=2*mx(-k1x*X+k1y*Y,0);X+=t*k1x;Y-=t*k1y; X=ab(X);Y-=a; F bx=b*-k1y,by=b*k1x-1; F h=cl((X*bx+Y*by)/(bx*bx+by*by),0,a);
      F r=len2(X-bx*h,Y-by*h)*((Y*bx-X*by)<0?-1:1); return edged(r,z,a*.3f,c); }
    case 8:{ // machined block: a box with every edge cut off by d
      F X=ab(x)-a,Y=ab(y)-b,Z=ab(z)-c; F r=mx(X,mx(Y,Z)); r=mx(r,mx(mx(X+Y,Y+Z),X+Z)*.7071f+d*.7071f); return r; }
    case 9:{ F r=poly(BOLT,7,x/a,y/a)*a; return edged(r-.01f,z,a*.12f,c); }
    case 10:{ const F*v=PR+(int)a*34; int n=(int)v[0]; F r=poly(v+2,n,len2(x,z)/b,y/b)*b-c; return r; }
    case 11:{ if(!GL) return 1e3f; F s=a/glh,u=x/s+glw*.5f-.5f,v=glh*.5f-y/s-.5f; F U=cl(u,0,glw-1.01f),V=cl(v,0,glh-1.01f); int i=(int)U,j=(int)V; F fu=U-i,fv=V-j;
      const F*t=GL+j*glw+i; F e=(t[0]*(1-fu)+t[1]*fu)*(1-fv)+(t[glw]*(1-fu)+t[glw+1]*fu)*fv; e=e*s+len2(u-U,v-V)*s; return d>0?edged(e,z,d,b):ext(e,z,b,c); }
    case 12:{ F X=ab(x),Z=ab(z); F r=mx(X*.866f+Z*.5f,Z); F e; if(y>b){F sl=a/(c-b);e=mx((r-a+(y-b)*sl)/sq(1+sl*sl),y-c);} else e=mx(r-a,-y); return e-.004f; }
    case 13:{ // blade: from the origin up, length a, half width b, half thickness c, bent sideways by d; ground to an edge
      F t=cl(y/a,0,1); x-=d*y*y; F w=b*(1-t*t*(.35f+.65f*t))+.002f; F r=mx(ab(x)-w,mx(y-a,-y)); F h=c*w/b; F k=len2(w,h); return mx((ab(x)*h+ab(z)*w-w*h)/k,mx(y-a,-y))*(d!=0?.8f:.95f)+0*r; }
    case 14:{ // hook: the part of a disc of radius a that a second disc of radius b, moved over by c, leaves; half thickness d
      F Y=ab(y),e=(a*a-b*b+c*c)/(2*c),f=sq(mx(a*a-e*e,0)); F r; if(c*(x*f-Y*e)>c*c*mx(f-Y,0)) r=len2(x-e,Y-f); else r=mx(len2(x,Y)-a,-(len2(x-c,Y)-b));
      return edged(r,z,mx(a-(b-c),.02f)*.42f,d); }
    case 15:{ // sheet: a flat outline (profile a, scale b), half thickness c, curved by d
      const F*v=PR+(int)a*34; int n=(int)v[0]; z-=d*x*x; F r=poly(v+2,n,x/b,y/b)*b; return ext(r,z,c,mn(c*.8f,.02f))*.8f; }
    case 16:{ // a bow: from the origin over the point (a,b) to (0,c), radius e at the start, f at the end, power g; squeezed across by d
      F ax=2*a,ay=2*b,cx=-2*a,cy=c-2*b,sz=d<.999f?z/d:z; F zz=sz*sz,bt=0,bd=1e9f; for(int i=0;i<=4;i++){ F t=i*.25f,X=(ax+cx*t)*t-x,Y=(ay+cy*t)*t-y,D=X*X+Y*Y; if(D<bd){bd=D;bt=t;} }
      F t=bt; for(int i=0;i<3;i++){ F X=(ax+cx*t)*t-x,Y=(ay+cy*t)*t-y,dx=ax+2*cx*t,dy=ay+2*cy*t; F n=X*dx+Y*dy,m=dx*dx+dy*dy+2*(X*cx+Y*cy); m=mx(m,.25f*(dx*dx+dy*dy)+1e-6f); t=cl(t-n/m,0,1); }
      F X=(ax+cx*t)*t-x,Y=(ay+cy*t)*t-y; F u=q[26]==1?t:q[26]==2?t*t:q[26]<1?1-(1-t)*(1-t):t; F r=q[24]+(q[25]-q[24])*u; return (sq(X*X+Y*Y+zz)-r)*(d<.999f?d:1)*.92f; }
  }
  return 1e3f;
}
static inline int NI(F v){return (int)v;}
static inline F lumps(F x,F y,F z){
  F A=C[26]; if(A<=0) return 0; F b=C[27];
  return A*(noise(x*2.7f+3,y*2.7f+7,z*2.7f)+.45f*noise(x*7.3f+b,y*7.3f,z*7.3f+b));
}
static F mapL(const uint16_t*l,int n,F x,F y,F z){
  F d=1e3f;
  for(int i=0;i<n;i++){
    const F*q=P+l[i]*PS; int op=NI(q[1]); F ax=x-q[4],ay=y-q[5],az=z-q[6],D2=ax*ax+ay*ay+az*az; // too far away to matter? its ball tells
    F far=op==0?d+q[3]:op==1?q[3]-d:op==2?.03f:q[22]; far+=q[20]; if(far<=0||D2>far*far) continue;
    F e=prim(q,x,y,z);
    if(op==0){ F k=q[3]; if(k>0){F h=k-ab(d-e); d=mn(d,e)-(h>0?h*h/(4*k):0);} else d=mn(d,e); }
    else if(op==1){ e=-e; F k=q[3]; if(k>0){F h=k-ab(d-e); d=mx(d,e)+(h>0?h*h/(4*k):0);} else d=mx(d,e); }
    else if(op==2){ if(q[21]!=0&&e<.03f&&d<.1f) d-=q[21]*ss(.012f,-.012f,e); }
    else if(op==3){ F w=q[22],v=ab(e); if(v<w&&d<.1f) d+=q[21]*ss(w,w*.35f,v); } // a groove where this shape meets the surface
  }
  return d;
}
static inline int listOf(int ix,int iy,int iz,const uint16_t**l){
  const uint16_t*c=cell[(iz*G+iy)*G+ix]; if(c[0]!=0xffff){*l=c+1;return c[0];}
  c=coarse[((iz/GF)*GC+iy/GF)*GC+ix/GF]; *l=c+1; return c[0];
}
static F LM; // how far the lumps can reach out of the plain shape
static F FAR; // from this distance on the grid alone tells how far it is
static F map(F x,F y,F z){
  F ux=(x-bx0)*gi[0]-.5f,uy=(y-by0)*gi[1]-.5f,uz=(z-bz0)*gi[2]-.5f,o2=0;
  if(ux<0||uy<0||uz<0||ux>=G-1||uy>=G-1||uz>=G-1){ F ox=mx(mx(-ux,ux-G+1),0)*cs[0],oy=mx(mx(-uy,uy-G+1),0)*cs[1],oz=mx(mx(-uz,uz-G+1),0)*cs[2]; o2=ox*ox+oy*oy+oz*oz;
    ux=cl(ux,0,G-1.01f);uy=cl(uy,0,G-1.01f);uz=cl(uz,0,G-1.01f); }
  int ix=(int)ux,iy=(int)uy,iz=(int)uz; F vx=ux-ix,vy=uy-iy,vz=uz-iz; const F*c=cellD+(iz*G+iy)*G+ix;
  F a=c[0]+(c[1]-c[0])*vx,b=c[G]+(c[G+1]-c[G])*vx; a+=(b-a)*vy; c+=G*G; F e=c[0]+(c[1]-c[0])*vx,f=c[G]+(c[G+1]-c[G])*vx; e+=(f-e)*vy; a+=(e-a)*vz;
  if(a>FAR||o2>.02f){ a=mx(a-LM-.5f*cr,.02f); return o2>0?sq(a*a+o2):a; } // outside the box: at least as far as from the nearest point of the box
  const uint16_t*l; int n=listOf((int)(ux+.5f),(int)(uy+.5f),(int)(uz+.5f),&l); if(!n) return mx(a-LM-.5f*cr,.02f);

  F d=mapL(l,n,x,y,z);
  return d>LM+.02f?d-LM:d-lumps(x,y,z);
}
static F near(F x,F y,F z,int fine){
  F ux=(x-bx0)*gi[0]-.5f,uy=(y-by0)*gi[1]-.5f,uz=(z-bz0)*gi[2]-.5f;
  F out_=0; if(ux<0||uy<0||uz<0||ux>=G-1||uy>=G-1||uz>=G-1){ F ox=mx(mx(-ux,ux-G+1),0)*cs[0],oy=mx(mx(-uy,uy-G+1),0)*cs[1],oz=mx(mx(-uz,uz-G+1),0)*cs[2]; out_=len3(ox,oy,oz);
    ux=cl(ux,0,G-1.01f);uy=cl(uy,0,G-1.01f);uz=cl(uz,0,G-1.01f); }
  int ix=(int)ux,iy=(int)uy,iz=(int)uz; F vx=ux-ix,vy=uy-iy,vz=uz-iz; const F*c=cellD+(iz*G+iy)*G+ix;
  F a=c[0]+(c[1]-c[0])*vx,b=c[G]+(c[G+1]-c[G])*vx; a+=(b-a)*vy; c+=G*G; F e=c[0]+(c[1]-c[0])*vx,f=c[G]+(c[G+1]-c[G])*vx; e+=(f-e)*vy; a+=(e-a)*vz+out_;
  if(!fine||a>.13f) return a;
  const uint16_t*l; int n=listOf((int)(ux+.5f),(int)(uy+.5f),(int)(uz+.5f),&l); if(!n) return a;
  e=mapL(l,n,x,y,z); return a<.06f?e:e+(a-e)*ss(.06f,.13f,a);
}
static int cull(const uint16_t*from,int nf,F x,F y,F z,F r,uint16_t*to,int max,F*D){
  static F e[MAXP]; F U=1e3f,d=1e3f; const F S=1.12f;
  for(int i=0;i<nf;i++){ const F*q=P+(from?from[i]:i)*PS; int op=NI(q[1]); F ax=x-q[4],ay=y-q[5],az=z-q[6],far=(op==0?mx(U,0)+2*r*S+q[3]*2:r*S+q[3]+q[22]+.06f+(op==1?mx(-d,0):0))+q[20]; if(ax*ax+ay*ay+az*az>far*far){e[i]=1e3f;continue;} F v=e[i]=prim(q,x,y,z);
    if(op==0){ F k=q[3]; if(k>0){F h=k-ab(U-v); U=mn(U,v)-(h>0?h*h/(4*k):0); h=k-ab(d-v); d=mn(d,v)-(h>0?h*h/(4*k):0);} else {U=mn(U,v);d=mn(d,v);} } else if(op==1) d=mx(d,-v); }
  *D=d; int n=0;
  for(int i=0;i<nf;i++){ const F*q=P+(from?from[i]:i)*PS; int op=NI(q[1]),keep;
    if(op==0) keep=e[i]<=U+2*r*S+q[3]; else if(op==1) keep=e[i]<=r*S+q[3]+.02f; else if(op==2) keep=e[i]<=r*S+.04f; else keep=ab(e[i])<=r*S+q[22]+.02f;
    if(keep){ if(n>=max) return -1; to[n++]=from?from[i]:i; } }
  return n;
}
static void build(void){
  bx0=by0=bz0=1e9f;bx1=by1=bz1=-1e9f;
  for(int i=0;i<np;i++){ const F*q=P+i*PS; if(NI(q[1])!=0) continue; F r=q[20];
    bx0=mn(bx0,q[4]-r);by0=mn(by0,q[5]-r);bz0=mn(bz0,q[6]-r);bx1=mx(bx1,q[4]+r);by1=mx(by1,q[5]+r);bz1=mx(bz1,q[6]+r); }
  F m=.06f; bx0-=m;by0-=m;bz0-=m;bx1+=m;by1+=m;bz1+=m;
  cs[0]=(bx1-bx0)/G;cs[1]=(by1-by0)/G;cs[2]=(bz1-bz0)/G; for(int i=0;i<3;i++)gi[i]=1/cs[i]; cr=.5f*len3(cs[0],cs[1],cs[2]); FAR=cr*1.3f;
  for(int cz=0;cz<GC;cz++)for(int cy=0;cy<GC;cy++)for(int cx=0;cx<GC;cx++){
    uint16_t*o=coarse[(cz*GC+cy)*GC+cx]; F D,CX=bx0+(cx+.5f)*GF*cs[0],CY=by0+(cy+.5f)*GF*cs[1],CZ=bz0+(cz+.5f)*GF*cs[2]; int n=cull(0,np,CX,CY,CZ,cr*GF,o+1,MAXP,&D); o[0]=n; int far=D>cr*GF*1.2f+.16f;
    for(int iz=cz*GF;iz<cz*GF+GF;iz++)for(int iy=cy*GF;iy<cy*GF+GF;iy++)for(int ix=cx*GF;ix<cx*GF+GF;ix++){
      int c=(iz*G+iy)*G+ix; uint16_t*l=cell[c]; F d; if(far){ l[0]=0; cellD[c]=D-1.05f*len3(bx0+(ix+.5f)*cs[0]-CX,by0+(iy+.5f)*cs[1]-CY,bz0+(iz+.5f)*cs[2]-CZ); continue; } int k=cull(o+1,n,bx0+(ix+.5f)*cs[0],by0+(iy+.5f)*cs[1],bz0+(iz+.5f)*cs[2],cr,l+1,CL-1,&d);
      cellD[c]=d; l[0]=d>cr*1.15f+.09f?0:k<0?0xffff:k; } }
}
// what a material is made of. 0-2 colour, 3 roughness, 4 metal, 5 glow, 6-8 colour of the glow, 9 kind of grain, 10 its strength, 11 its size,
// 12 cracks (0-1), 13 their size, 14 how deep light sinks in, 15 worn edges, 16-18 graft colour, 19 its share, 20 seed, 21 size, 22 dirt, 23 light from behind,
// 24 oil sheen (a film so thin that it splits light into colours), 25 clear coat, 26 brushed (highlights drawn out across the strokes)
#define NM 28
static void matcol(int m,F*o){ const F*q=M+m*MS; for(int i=0;i<NM;i++)o[i]=q[i]; }
static void mapc(F x,F y,F z,F*o){
  F d=1e3f,t[NM]; for(int i=0;i<NM;i++)o[i]=0;
  F ux=(x-bx0)*gi[0],uy=(y-by0)*gi[1],uz=(z-bz0)*gi[2]; int ix=(int)cl(ux,0,G-1),iy=(int)cl(uy,0,G-1),iz=(int)cl(uz,0,G-1);
  const uint16_t*li; int n=listOf(ix,iy,iz,&li); if(!n){ const uint16_t*c=coarse[((iz/GF)*GC+iy/GF)*GC+ix/GF]; li=c+1; n=c[0]; }
#define BLEND(w) { F W=(w); if(W>0){ matcol(NI(q[2]),t); F kd=o[9],ks=o[11]; for(int j=0;j<NM;j++)o[j]+=(t[j]-o[j])*W; o[9]=W>.5f?t[9]:kd; o[11]=W>.5f?t[11]:ks; } }
  for(int i=0;i<n;i++){
    const F*q=P+li[i]*PS; F e=prim(q,x,y,z); int op=NI(q[1]);
    if(op==0){ F kc=cl(q[3]*.5f,.004f,.08f); if(q[22]>0) kc=q[22]; BLEND(cl(.5f+.5f*(d-e)/kc,0,1));
      F k=q[3]; if(k>0){F h=k-ab(d-e); d=mn(d,e)-(h>0?h*h/(4*k):0);} else d=mn(d,e); }
    else if(op==1){ F v=-e; if(q[2]>=0&&v>d-.012f) BLEND(ss(-.010f,.003f,v-d)); F k=q[3]; if(k>0){F h=k-ab(d-v); d=mx(d,v)+(h>0?h*h/(4*k):0);} else d=mx(d,v); }
    else if(op==2){ F s=q[23]>0?q[23]:1; BLEND(ss(.006f,-.006f,e)*s); if(q[21]!=0&&e<.03f) d-=q[21]*ss(.012f,-.012f,e); }
    else if(op==3){ F w=q[22],v=ab(e); if(v<w){ if(q[2]>=0) BLEND(ss(w*.75f,w*.35f,v)); d+=q[21]*ss(w,w*.35f,v); } }
  }
}
static F grain(int kind,F s,F x,F y,F z){ // the height of a surface's own structure, about -1..1
  switch(kind){
    case 1:{ F e,d=cells(x*s*1.3f,y*s*1.3f,z*s*1.3f,&e); F a=noise(x*s*1.2f,y*s*1.2f,z*s*1.2f),b=noise(x*s*3.4f+5,y*s*3.4f,z*s*3.4f); return .55f-d*.9f+ss(.0f,.14f,e)*.35f-.35f+a*.35f+(1-2*ab(b))*.32f; } // char, broken rock
    case 2:{ F w=noise(x*3,y*3,z*3)*.4f,e,d=cells(x*s*1.7f+w,y*s*2.1f,z*s*1.7f-w,&e); return .85f-1.5f*d-.45f*ss(.20f,0,e); } // scales
    case 3:{ F w=noise(x*3.1f,y*2.3f,z*3.1f)*.9f; F a=noise(x*s*2.1f+w*3,y*s*.42f+w,z*s*2.1f-w*2),b=noise(x*s*4.6f-w*2,y*s*1.1f+w*2,z*s*4.6f); return (1-2.6f*ab(a))*.75f+(1-2*ab(b))*.28f; } // muscle, along the body
    case 4: return noise(x*s*1.6f,y*s*1.6f,z*s*1.6f)*.5f+noise(x*s*7,y*s*.9f,z*s*7)*.22f+noise(x*s*4,y*s*4+3,z*s*4)*.25f; // beaten metal
    case 5:{ F a=noise(x*s*2.4f,y*s*.55f,z*s*2.4f),b=noise(x*s*6.3f,y*s*1.9f,z*s*6.3f); return (1-2.2f*ab(a))*.55f+b*.4f; } // bone, horn
    case 6:{ F w=noise(x*2,y*1.1f,z*2)*.8f; F a=noise(x*s*1.5f+w*2,y*s*.22f,z*s*1.5f-w*2),b=noise(x*s*3.7f-w*3,y*s*.5f+w,z*s*3.7f+w*3); return (1-2.4f*ab(a))*.85f+(1-2*ab(b))*.30f+noise(x*s*17,y*s*17,z*s*17)*.05f; } // cloth in folds
    case 7:{ F a=noise(x*s*1.4f,y*s*1.4f,z*s*1.4f),b=noise(x*s*4,y*s*4,z*s*4); return ab(a)*-1.3f+.45f+b*.22f; } // chitin
    case 8:{ F v=y*s*3.1f,r=fl(v),u=(x+z)*s*1.45f+.5f*(((int)r)&1)+.13f*noise(r*3.3f,1.7f,0),i=fl(u); F fu=u-i,fv=v-r; uint32_t h=((uint32_t)(int)i*374761393u)^((uint32_t)(int)r*668265263u); h=(h^(h>>13))*1274126177u;h^=h>>16; // laid stones, for walls
      F e=mn(mn(fu,1-fu)/1.45f,mn(fv,1-fv)/3.1f); return ss(0,.040f,e)*1.0f-.62f+((h&255)/255.f-.5f)*.55f+noise(x*s*5,y*s*5,z*s*5)*.22f; }
  }
  return 0;
}
static void norm(F*v){F l=len3(v[0],v[1],v[2]);l=l>1e-8f?1/l:0;v[0]*=l;v[1]*=l;v[2]*=l;}
static inline F powi(F x,int n){F r=1;while(n){if(n&1)r*=x;x*=x;n>>=1;}return r;}
static inline F dt(const F*a,const F*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
// light coming back from a polished surface for one lamp
static F spec(const F*n,const F*v,const F*l,F rough,F f0,F*fres){
  F h[3]={l[0]+v[0],l[1]+v[1],l[2]+v[2]}; norm(h); F nl=mx(dt(n,l),0),nv=mx(dt(n,v),.05f),nh=mx(dt(n,h),0),vh=mx(dt(v,h),0);
  F a=rough*rough,a2=a*a+1e-4f,D=nh*nh*(a2-1)+1; D=a2/(3.14159f*D*D); F k=(rough+1)*(rough+1)*.125f; F g=1/((nl*(1-k)+k)*(nv*(1-k)+k)*4);
  *fres=f0+(1-f0)*powi(1-vh,5); return mn(D*g*nl,8); }
// the same on brushed metal: the highlight is drawn out along T, across the strokes
static F specT(const F*n,const F*v,const F*l,F rough,const F*T,F k,F*fres){
  F h[3]={l[0]+v[0],l[1]+v[1],l[2]+v[2]}; norm(h); F vh=mx(dt(v,h),0),a=dt(h,T)*k; for(int j=0;j<3;j++) h[j]-=T[j]*a; norm(h); F nl=mx(dt(n,l),0),nv=mx(dt(n,v),.05f),nh=mx(dt(n,h),0);
  F r=rough*rough,a2=r*r+1e-4f,D=nh*nh*(a2-1)+1; D=a2/(3.14159f*D*D); F q=(rough+1)*(rough+1)*.125f; F g=1/((nl*(1-q)+q)*(nv*(1-q)+q)*4); *fres=1; (void)vh; return mn(D*g*nl,8)*(1-.45f*k); }
// ---- the sky the figures stand under: a picture with far more range than a screen has, made once, sharp for polished surfaces and ever softer for rough ones.
// Five lights are kept apart, so that every view can give them its own colours: 0 the key panel, 1 and 2 the tall lamps, 3 the horizon and the clouds, 4 the burning ring of the dead sun.
// It turns with the camera. Laid out as an octahedron: +y in the middle, straight down in the corners
#define EL 5
#define EC 5
static F *EV[EL]; static const int EN[EL]={64,40,24,16,16}; static const F ER[EL]={.10f,.28f,.46f,.68f,1.f},EP[EL]={0,90,12,3.2f,1};
static inline F ex(F x){return __builtin_expf(x);}
static void facet(F u,F v,F*d){ F a=ab(u),b=ab(v),y=1-a-b; if(y<0){ F U=(1-b)*(u<0?-1:1),V=(1-a)*(v<0?-1:1); u=U;v=V; } F l=1/len3(u,y,v); d[0]=u*l;d[1]=y*l;d[2]=v*l; }
static void heaven(const F*d,F*o){
  { F K[3]={-.62f,.88f,.42f}; norm(K); F R[3]={K[2],0,-K[0]}; norm(R); F Q[3]={K[1]*R[2]-K[2]*R[1],K[2]*R[0]-K[0]*R[2],K[0]*R[1]-K[1]*R[0]}; F c=dt(d,K); o[0]=0; // a broad window with two bars across
    if(c>.25f){ F x=dt(d,R)/c,y=dt(d,Q)/c; F m=ss(.07f,-.03f,ab(x)-.62f)*ss(.07f,-.03f,ab(y)-.46f); m*=.30f+.70f*ss(.018f,.045f,ab(x+.14f)); m*=.30f+.70f*ss(.018f,.045f,ab(y-.05f)); o[0]=m*(1.15f+.5f*y); } }
  F hz=len2(d[0],d[2])+1e-4f,X=d[0]/hz,Z=d[2]/hz,y=d[1];
  for(int i=0;i<2;i++){ F rx=i?-.811f:.858f,rz=i?-.585f:-.513f,s=X*rx+Z*rz; F e=ss(.945f,.985f,s)*ss(-.50f,-.12f,y)*ss(.97f,.72f,y); o[1+i]=e*(1.35f+.5f*noise(y*9+i*7,X*3,Z*3)); }
  { F az=X*2.3f+3,bz=Z*2.3f+5,sk=.035f+.16f*mx(0,noise(az*1.7f,bz*1.7f,.5f))+.05f*ab(noise(az*6,bz*6,2.5f)); F b=ex(-(y-.05f)*(y-.05f)*34)*1.15f; b*=ss(sk-.025f,sk+.025f,y)*.85f+.15f; if(y<0) b*=.55f; // towers cut into the light over the horizon
    F S=0; if(y>.02f){ F k=1/(y+.34f),cx=d[0]*k*1.5f,cz=d[2]*k*1.5f; S=noise(cx+9,cz,3.3f)*.62f+noise(cx*2.3f,cz*2.3f+4,7.7f)*.36f+noise(cx*5.1f,cz*5.1f,1.1f)*.18f; S=ss(-.10f,.62f,S)*ex(-y*.9f)*.62f; } o[3]=b+S; }
  { F q[3]={0,.30f,-1}; norm(q); F a=sq(mx(2-2*dt(d,q),0)),r=.27f; F g=ex(-(a-r)*(a-r)*2600)*9; if(a>r) g+=ex(-(a-r)*7)*1.25f; else g*=ss(r-.05f,r,a); if(y<0) g*=ss(-.10f,0,y); o[4]=g; }
}
static void firmament(void){
  static F D[64*64*3],WA[64*64]; for(int l=0;l<EL;l++) EV[l]=grab(EN[l]*EN[l]*EC*4);
  int N=EN[0]; for(int j=0;j<N;j++)for(int i=0;i<N;i++){ F*o=EV[0]+(j*N+i)*EC,t[EC]; for(int k=0;k<EC;k++)o[k]=0; for(int q=0;q<4;q++){ F d[3]; facet((i+.25f+.5f*(q&1))/N*2-1,(j+.25f+.5f*(q>>1))/N*2-1,d); heaven(d,t); for(int k=0;k<EC;k++)o[k]+=t[k]*.25f; }
    F u=(i+.5f)/N*2-1,v=(j+.5f)/N*2-1,*d=D+(j*N+i)*3; facet(u,v,d); F m=ab(d[0])+ab(d[1])+ab(d[2]); WA[j*N+i]=m*m*m; }
  for(int l=1;l<EL;l++){ int n=EN[l],p=(int)EP[l]; F lim=l==1?.90f:l==2?.52f:.02f,fr=EP[l]-p; for(int j=0;j<n;j++)for(int i=0;i<n;i++){ F d[3],s[EC]={0},ws=0; facet((i+.5f)/n*2-1,(j+.5f)/n*2-1,d);
      for(int q=0;q<N*N;q++){ F c=dt(d,D+q*3); if(c<lim) continue; F w=1; { F b=c; int e=p; while(e){ if(e&1)w*=b; b*=b; e>>=1; } } w*=1-fr+fr*c; w*=WA[q]; const F*t=EV[0]+q*EC; ws+=w; for(int k=0;k<EC;k++) s[k]+=mn(t[k],12)*w; }
      F*o=EV[l]+(j*n+i)*EC; for(int k=0;k<EC;k++) o[k]=s[k]/ws; } }
}
static void peek(int l,const F*d,F*o){ F m=1/(ab(d[0])+ab(d[1])+ab(d[2])+1e-6f),a=d[0]*m,b=d[2]*m; if(d[1]<0){ F A=(1-ab(b))*(a<0?-1:1),B=(1-ab(a))*(b<0?-1:1); a=A;b=B; }
  int n=EN[l]; F u=cl((a*.5f+.5f)*n-.5f,0,n-1.001f),v=cl((b*.5f+.5f)*n-.5f,0,n-1.001f); int i=(int)u,j=(int)v; u-=i;v-=j; const F*p=EV[l]+(j*n+i)*EC,*q=p+n*EC; for(int k=0;k<EC;k++){ F x=p[k]+(p[k+EC]-p[k])*u,y=q[k]+(q[k+EC]-q[k])*u; o[k]=x+(y-x)*v; } }
// what a surface of that roughness sees in the direction r
static void around(const F*r,F ro,F*o){
  F d[3]={r[0]*C[33]-r[2]*C[32],r[1],r[0]*C[32]+r[2]*C[33]},a[EC],b[EC]; int l=0; while(l<EL-2&&ro>ER[l+1]) l++; F t=cl((ro-ER[l])/(ER[l+1]-ER[l]),0,1); peek(l,d,a); peek(l+1,d,b); for(int k=0;k<EC;k++) a[k]+=(b[k]-a[k])*t;
  F up=ss(-.35f-ro*.5f,.9f+ro*.3f,d[1]); for(int j=0;j<3;j++) o[j]=C[16+j]*(1-up)*.5f+C[13+j]*up*.8f+C[10+j]*a[0]*1.05f+C[22+j]*a[1]*1.25f+C[43+j]*a[2]*1.25f+C[46+j]*a[3]*1.9f+C[55+j]*a[4];
}
// light without a direction, on something that looks towards n
static void ambient(const F*n,F*o){ F d[3]={n[0]*C[33]-n[2]*C[32],n[1],n[0]*C[32]+n[2]*C[33]},a[EC]; peek(EL-1,d,a); F up=n[1]*.5f+.5f; for(int j=0;j<3;j++) o[j]=C[16+j]*(1-up)+C[13+j]*up+C[46+j]*a[3]*.75f+C[55+j]*a[4]*.35f+C[10+j]*a[0]*.05f; }
static TL F tst; // where the rays of a block may start; -1: nothing there
// where a ray meets the figure
static int trace(F rx,F ry,F rz,F ox,F oy,F oz,F*T){
  F t0=0,t1=1e3f; F o[3]={ox,oy,oz},r[3]={rx,ry,rz},lo[3]={bx0,by0,bz0},hi[3]={bx1,by1,bz1};
  for(int i=0;i<3;i++){ F iv=1/(ab(r[i])<1e-6f?1e-6f:r[i]); F a=(lo[i]-o[i])*iv,b=(hi[i]-o[i])*iv; if(a>b){F s=a;a=b;b=s;} t0=mx(t0,a);t1=mn(t1,b); }
  if(t0>=t1) return 0;
  if(tst>t0) t0=tst;
  F t=t0,d=1; int i; F eps=C[30];
  F om=1.45f,pd=0,st=0; for(i=0;i<120;i++){ d=map(ox+rx*t,oy+ry*t,oz+rz*t); if(om>1&&d+pd<st){ t+=pd*.84f-st; om=1; st=0; pd=0; continue; } if(d<eps) break; pd=d; st=d*.84f*om; t+=st; if(t>t1) return 0; }
  if(d>eps*6||oy+ry*t<C[39]) return 0;
  *T=t; return 1;
}
// what is small on a surface, by its kind: how often, how stretched along the body and how deep, twice; how much the polish changes; how wet it is
typedef struct{F f1,s1,a1,f2,s2,a2,rv,wet;}Fine;
static const Fine FN_[9]={
 {13,1,.030f, 40,1,.0f,  .10f,0},      // 0 poured: glass, paint
 {17,1,.13f,  35,1,.15f, .18f,0},      // 1 char, broken rock
 {15,1,.05f,  35,1,.07f, .12f,.70f},   // 2 scales
 {22,.16f,.20f,44,.24f,.11f,.16f,.80f},// 3 muscle
 {7,1,.020f,  44,.05f,.040f,.20f,0},   // 4 metal: smudges, and scratches along it
 {19,.13f,.15f,40,.6f,.09f,.14f,.12f}, // 5 bone
 {25,.30f,.085f,84,1.f,.030f,.06f,0},  // 6 cloth: folds, and a weave so fine that you only see it close up
 {17,1,.05f,  37,1,.07f, .10f,.55f},   // 7 chitin
 {15,1,.10f,  44,1,.10f, .14f,.10f}};  // 8 walls
// shadow of a lamp that has a size: the nearer the thing that throws it, the sharper its edge
static F soft(F x,F y,F z,const F*n,const F*L,F k,int steps,F far,F fine){ F u=.045f,sh=1,ph=1e9f,gz=dt(n,L); if(gz>0) k=mx(k,gz<.07f?k+(17.f-k)*gz/.07f:1.2f/gz); /* a flat surface throws no shadow on itself, however low the lamp */ for(int j=0;j<steps;j++){ F w=near(x+L[0]*u+n[0]*.022f,y+L[1]*u+n[1]*.022f,z+L[2]*u+n[2]*.022f,u<fine); if(w<-.012f) return 0; w=mx(w,1e-4f); F q=w*w/(2*ph); if(q<w*.9f) sh=mn(sh,k*sq(w*w-q*q)/mx(u-q,1e-3f)); else sh=mn(sh,k*w/u); /* a distance that has doubled says nothing about what lies between */ ph=w; u+=cl(w,.03f,.22f); if(sh<.01f||u>far) break; } sh=cl(sh,0,1); return sh*sh*(3-2*sh); }
// how open a point is, looked at with six cones, and which way it is most open
static F open_(F x,F y,F z,const F*n,F*bn){ F t[3]={ab(n[1])<.9f?-n[2]:0,ab(n[1])<.9f?0:n[2],ab(n[1])<.9f?n[0]:-n[1]}; norm(t); F b[3]={n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]}; F all=0; bn[0]=bn[1]=bn[2]=0;
  static const F Q[6][3]={{0,1,0},{.866f,.5f,0},{.2676f,.5f,.8236f},{-.7006f,.5f,.509f},{-.7006f,.5f,-.509f},{.2676f,.5f,-.8236f}};
  for(int i=0;i<6;i++){ F d[3]; for(int j=0;j<3;j++) d[j]=t[j]*Q[i][0]+n[j]*Q[i][1]+b[j]*Q[i][2]; F o=1,k=i?.60f:.85f; for(int q=1;q<3;q++){ F u=q==1?.13f:.33f; F v=near(x+d[0]*u+n[0]*.006f,y+d[1]*u+n[1]*.006f,z+d[2]*u+n[2]*.006f,0); o=mn(o,1-(1-cl(v/(u*k),0,1))*(q==2?.85f:1)); } F w=i?.15f:.25f; all+=o*w; for(int j=0;j<3;j++) bn[j]+=d[j]*(o*w+.02f); }
  norm(bn); all*=.42f+.58f*ss(.004f,.042f,near(x+n[0]*.048f,y+n[1]*.048f,z+n[2]*.048f,1)); return all*sq(all)*(.6f+.4f*all); } // the narrow hollows: one exact look straight out is enough
static int shade(F rx,F ry,F rz,F ox,F oy,F oz,F*res){
  F t; if(!trace(rx,ry,rz,ox,oy,oz,&t)) return 0;
  F x=ox+rx*t,y=oy+ry*t,z=oz+rz*t,h=.0032f;
  F a=map(x+h,y-h,z-h),b=map(x-h,y-h,z+h),c=map(x-h,y+h,z-h),e=map(x+h,y+h,z+h);
  F n[3]={a-b-c+e,-a-b+c+e,-a+b-c+e}; norm(n); F ng[3]={n[0],n[1],n[2]};
  F q[NM]; mapc(x,y,z,q); const F lite=C[38]>0?.55f:1;
  F ro=q[3],me=q[4]; F col[3]={q[0],q[1],q[2]},gl[3]={q[6]*q[5],q[7]*q[5],q[8]*q[5]}; int kind=NI(q[9]); if(kind<0||kind>8||q[10]<=0) kind=0; if(q[23]>0&&kind>0) kind=7; /* the skin of a wing has veins and no fibres */ const Fine*fn=FN_+kind;
  F v[3]={-rx,-ry,-rz};
  // a second body growing into the first: patches with a burning seam, and a scar along it
  if(q[19]>0){ F s=q[20],th=(1-2*q[19])*.62f,g=.006f; 
#define PATCH(X,Y,Z) (noise((X)*q[21]+s,(Y)*q[21],(Z)*q[21])+.5f*noise((X)*q[21]*2.3f,(Y)*q[21]*2.3f+s,(Z)*q[21]*2.3f)+.18f*noise((X)*q[21]*6,(Y)*q[21]*6,(Z)*q[21]*6+s))
    F f=PATCH(x,y,z); F w=ss(th-.03f,th+.03f,f); for(int j=0;j<3;j++)col[j]+=(q[16+j]-col[j])*w; F sm=ss(.040f,0,ab(f-th)); for(int j=0;j<3;j++)gl[j]+=q[6+j]*(sm*1.05f+ss(.012f,0,ab(f-th))*1.6f);
    F lip=ss(.15f,.05f,ab(f-th))*(1-sm); if(lip>.01f){ F Gr[3]={PATCH(x+g,y,z)-f,PATCH(x,y+g,z)-f,PATCH(x,y,z+g)-f}; F k=(f>th?1:-1)*lip*.055f/g; F d=dt(Gr,n); for(int j=0;j<3;j++) n[j]+=k*(Gr[j]-d*n[j]); norm(n); for(int j=0;j<3;j++) col[j]*=1-.35f*lip; } }
  // no surface has one colour: large stains, small ones, and a polish that comes and goes
  F g1_[3],g2_[3],lo=gnoise(x*2.6f+11,y*2.6f,z*2.6f+5,0),mi=gnoise(x*7.1f,y*7.1f+9,z*7.1f,0); { F k=1+lo*.13f+mi*.11f; for(int j=0;j<3;j++) col[j]*=k; }
  F hgt=0,cav=1;
  if(kind>0){ F s=q[11],k=q[10]*(kind==4?.06f:q[23]>0?.045f:.13f)*C[28]/(1+.45f*s),g=.0032f; hgt=grain(kind,s,x,y,z); F Gr[3]={grain(kind,s,x+g,y,z)-hgt,grain(kind,s,x,y+g,z)-hgt,grain(kind,s,x,y,z+g)-hgt}; F dn=dt(Gr,n); k/=g;
    F T[3]={0,0,0},ed=1; if(kind==2) tilted(x*s*1.7f+noise(x*3,y*3,z*3)*.4f,y*s*2.1f,z*s*1.7f-noise(x*3,y*3,z*3)*.4f,&ed,T,.34f*q[10]); else if(kind==1) tilted(x*s*1.3f,y*s*1.3f,z*s*1.3f,&ed,T,.42f*q[10]); else if(kind==4) tilted(x*s*.9f,y*s*.9f,z*s*.9f,&ed,T,.014f*sq(cl((q[10]-.05f)*3.2f,0,1)));
    for(int j=0;j<3;j++) n[j]+=-k*(Gr[j]-dn*n[j])+T[j]*C[28]; norm(n); cav=ss(-.75f,.55f,hgt); if(kind<3) cav*=.55f+.45f*ss(0,.12f,ed); if(q[23]>0) cav=.72f+.28f*cav; }
  // the finest relief: pores, fibres, scratches
  F m1=gnoise(x*fn->f1,y*fn->f1*fn->s1,z*fn->f1,g1_),m2=0; { F k=fn->a1*C[28]*(.65f+.35f*lite)*(kind?1:ss(.06f,.40f,ro)),k2=fn->a2*C[28]*lite; g1_[1]*=fn->s1; if(k2>0){ m2=gnoise(x*fn->f2+3,y*fn->f2*fn->s2,z*fn->f2+7,g2_); g2_[1]*=fn->s2; } else g2_[0]=g2_[1]=g2_[2]=0;
    F Gr[3]; for(int j=0;j<3;j++) Gr[j]=g1_[j]*k+g2_[j]*k2; F d=dt(Gr,n); for(int j=0;j<3;j++) n[j]-=Gr[j]-d*n[j]; norm(n); F p=ss(-.55f,.35f,m1*.7f+m2*.5f); if(kind>0){ for(int j=0;j<3;j++) col[j]*=.80f+.24f*p; } }
  if(kind>0){ F lum=.3f*col[0]+.59f*col[1]+.11f*col[2]; for(int j=0;j<3;j++){ F deep=mx(0,col[j]+(col[j]-lum)*.5f); col[j]=deep*.30f+(col[j]*1.12f-deep*.30f)*cav; } }
  ro=cl(ro+(mi*.6f+lo*.5f+m1*.35f)*fn->rv+(1-cav)*.22f,.05f,1);
  // cracks with fire in them: white where it is hottest, and grooves with an edge
  if(q[12]>0){ F s=q[13],w=noise(x*2.1f+7,y*2.1f,z*2.1f)*.5f,w2=noise(x*9,y*9,z*9)*.10f+noise(x*21,y*21+3,z*21)*.035f,ed; F X=x*s+w+w2,Y=y*s+w*1.3f-w2,Z=z*s-w+w2*.7f; cells(X,Y,Z,&ed); F pat=ss(-.55f,.75f,noise(x*1.9f+3,y*1.9f+1,z*1.9f)+(q[12]-.5f)*1.7f); F wd=(.012f+.085f*q[12]*pat)*(.75f+.6f*noise(x*5+1,y*5,z*5)); F k=ss(wd,wd*.2f,ed)*ss(.02f,.3f,pat),k2=ss(wd*3.4f+.02f,0,ed)*pat,k3=ss(wd*.55f,0,ed)*k;
    if(k2>.02f&&k<.9f){ F g=.02f,E1,E2,E3; cells(X+g,Y,Z,&E1); cells(X,Y+g,Z,&E2); cells(X,Y,Z+g,&E3); F Gr[3]={(E1-ed)/g,(E2-ed)/g,(E3-ed)/g},d=dt(Gr,n),kk=.55f*k2*(1-k); for(int j=0;j<3;j++) n[j]-=kk*(Gr[j]-d*n[j]); norm(n); }
    F hot=mx(q[6],mx(q[7],q[8])); for(int j=0;j<3;j++){ gl[j]+=q[6+j]*(k*2.3f+k2*.24f)+(hot*.85f+.15f)*k3*1.5f; col[j]*=1-.78f*k2; } ro=mx(ro,k2*.7f); }
  F bn[3],ao=open_(x,y,z,ng,bn);
  // worn edges: bright metal where the surface turns sharply
  if(q[15]>0){ F u=.022f; F vv=near(x-ng[0]*u,y-ng[1]*u,z-ng[2]*u,1); F ed=ss(-.021f,-.007f,vv)*ss(.45f,.9f,ao); ed*=.35f+.65f*ss(-.25f,.35f,mi+m1*.6f); ed*=q[15]; for(int j=0;j<3;j++) col[j]+=(mx(col[j]*2.8f,.34f)-col[j])*ed*.75f; ro=mx(.16f,ro-ed*.28f); }
  if(q[22]>0){ F g=ss(.82f,.25f,ao)*.75f+ss(.0f,.5f,lo+mi*.5f)*.45f; g*=q[22]; for(int j=0;j<3;j++) col[j]*=1-.62f*g; ro=cl(ro+g*.32f,0,1); me*=1-.5f*g; }
  const F*L=C+7,*R1=C+19,*R2=C+40; F nl=dt(n,L),nv=mx(dt(n,v),.02f);
  F sh=dt(ng,L)>-.2f||q[14]>0?soft(x,y,z,ng,L,5.f,NI(C[31]),2.8f,.13f):1,s1=soft(x,y,z,ng,R1,5,7,1.5f,.05f),s2=soft(x,y,z,ng,R2,5,7,1.5f,.05f);
  F so=q[14],f0=.04f,fr; F alb[3],sc[3],aoc[3]; for(int j=0;j<3;j++){ alb[j]=col[j]*(1-me); sc[j]=f0+(mx(col[j],.02f)-f0)*me; F A=2.04f*alb[j]-.332f,B=-4.795f*alb[j]+.642f,D=2.755f*alb[j]+.690f; aoc[j]=mx(ao,((ao*A+B)*ao+D)*ao); } // light bounces about in a hollow and takes on its colour
  // a film thinner than light is long: which colours it swallows depends on how thick it is there and from where you look
  if(q[24]>0){ F th=1.05f+.62f*lo+.34f*mi+.10f*m1,ct=sq(1-(1-nv*nv)*.56f),ph=6.2832f*th*ct*1.30f,fi=q[24]*(1-.7f*q[22]*ss(.5f,1.f,1-ao)); F fc[3]={.5f+.5f*__builtin_cosf(ph),.5f+.5f*__builtin_cosf(ph*1.17f+.35f),.5f+.5f*__builtin_cosf(ph*1.40f+.75f)};
    for(int j=0;j<3;j++){ F m=me>.4f?sc[j]*(.35f+1.35f*fc[j]):.05f+.42f*fc[j]*fc[j]; sc[j]+=(m-sc[j])*fi*(.45f+.55f*(1-nv)); alb[j]*=1+(fc[j]*1.5f-.70f)*fi*.55f; } ro=mx(.10f,ro-.16f*fi); }
  F fk=powi(1-nv,5),l1=mx(dt(n,R1),0),l2=mx(dt(n,R2),0); F rs1=ro<.24f?.24f:ro; F sp=spec(n,v,L,ro,1,&fr),e1=spec(n,v,R1,rs1,1,&fr),e2=spec(n,v,R2,rs1,1,&fr);
  F br=q[26]*(me>.3f?1:.4f),BT[3]={n[2],0,-n[0]}; if(br>0){ F l=len2(BT[0],BT[2]); if(l<.12f) br=0; else { BT[0]/=l; BT[2]/=l; br*=ss(.12f,.4f,l); F z; sp+=(specT(n,v,L,mx(ro*.8f,.16f),BT,.80f*br,&z)-sp)*br*.8f; e1+=(specT(n,v,R1,mx(rs1*.8f,.2f),BT,.80f*br,&z)-e1)*br*.8f; e2+=(specT(n,v,R2,mx(rs1*.8f,.2f),BT,.80f*br,&z)-e2)*br*.8f; } }
  F hv[3]={L[0]+v[0],L[1]+v[1],L[2]+v[2]}; norm(hv); F vh=powi(1-mx(dt(v,hv),0),5);
  F rf[3]={rx+2*nv*n[0],ry+2*nv*n[1],rz+2*nv*n[2]},en[3],am[3]; around(rf,ro,en);
  if(br>0){ static const F KW[4]={.22f,.13f,.22f,.13f},KD[4]={-.13f,-.28f,.13f,.28f}; int N=lite==1?4:2; F ws=.30f,z[3]; for(int j=0;j<3;j++) en[j]*=.30f; for(int i=0;i<4;i+=N==4?1:2){ F m[3]={n[0]+BT[0]*KD[i]*br,n[1],n[2]+BT[2]*KD[i]*br}; norm(m); F mv=mx(dt(m,v),.02f); F r2[3]={rx+2*mv*m[0],ry+2*mv*m[1],rz+2*mv*m[2]}; around(r2,ro*.8f,z); ws+=KW[i]; for(int j=0;j<3;j++) en[j]+=z[j]*KW[i]; } for(int j=0;j<3;j++) en[j]/=ws; }
  { F m[3]={n[0]+bn[0],n[1]+bn[1],n[2]+bn[2]}; norm(m); ambient(m,am); }
  F oc=cl(.5f+dt(rf,bn)*.9f,0,1); oc=ao*(1-ro*.6f)+ao*ro*.6f; { F u=.16f,g=near(x+rf[0]*u+ng[0]*.02f,y+rf[1]*u+ng[1]*.02f,z+rf[2]*u+ng[2]*.02f,ro<.42f); oc*=ro<.6f?.22f+.78f*ss(0,.14f,g):1; oc*=.55f+.45f*cl(.6f+dt(rf,bn),0,1); }
  // light that goes in and comes out somewhere else: how much stands in its way, for the key and for the lamps behind
  F thru[3]={0,0,0}; if(q[23]>0||(so>0&&near(x-ng[0]*.13f,y-ng[1]*.13f,z-ng[2]*.13f,0)>-.115f)){ /* never through the thick of a body */ const F*Ls[3]={L,R1,R2}; const F*Lc[3]={C+10,C+22,C+43}; for(int i=0;i<3;i++){ F th=0; if(q[23]<=0){ static const F U[5]={.03f,.08f,.15f,.25f,.40f},DU[5]={.05f,.06f,.085f,.125f,.18f}; for(int k=0;k<5;k++){ F w=near(x-ng[0]*.02f+Ls[i][0]*U[k],y-ng[1]*.02f+Ls[i][1]*U[k],z-ng[2]*.02f+Ls[i][2]*U[k],1); if(w<0) th+=DU[k]; } if(th>.44f) continue; }
      F nb=dt(n,Ls[i]),back=ss(.45f,-.55f,nb)*(.45f+.55f*powi(cl(-dt(v,Ls[i])*.5f+.6f,0,1),2)); if(q[23]>0){ F vein=ss(.0f,.55f,ab(noise(x*6.5f,y*6.5f,z*6.5f)+.35f*noise(x*15,y*15,z*15)))*.65f+.35f; back=mx(-nb,0)*vein*(.7f+.6f*(m1*.5f+.5f)); } if(back<=0) continue;
      for(int j=0;j<3;j++){ F A=mx(col[j],.015f),sg=5+13*(1-sq(sq(A))),T=q[23]>0?q[23]*(.004f+A*10.f)*.80f:so*so*ex(-th*sg)*sq(A)*.80f; thru[j]+=Lc[i][j]*back*T; } } }
  F mxa=mx(alb[0],mx(alb[1],alb[2]))+1e-3f;
  // a film of water or slime over it: a second, smoother mirror
  F wet=fn->wet*cl(.62f+lo*.9f+mi*.5f,0,1)*(1-.6f*q[22])*(q[23]>0?.5f:1),wf=0,ws=0,we[3]={0,0,0},wr=.16f; if(q[25]>0){ wet=mx(wet,q[25]*(1-.6f*q[22]*ss(.35f,.9f,1-ao))); wr=.16f-.09f*q[25]; } if(wet>.02f){ F m[3]={n[0]*.55f+ng[0]*.6f,n[1]*.55f+ng[1]*.6f,n[2]*.55f+ng[2]*.6f}; norm(m); F mv=mx(dt(m,v),.02f); wf=(.04f+.96f*powi(1-mv,5))*wet; ws=spec(m,v,L,wr+.04f,1,&fr)*sh*(.05f+.05f*q[25])*wet; F r2[3]={rx+2*mv*m[0],ry+2*mv*m[1],rz+2*mv*m[2]}; around(r2,wr,we); }
  for(int j=0;j<3;j++){
    F w=so*.42f*(.35f+.65f*alb[j]/mxa),df=cl((nl+w)/((1+w)*(1+w)),0,1)*(.04f+.96f*(sh+(1-sh)*w*.25f));
    F li=C[10+j]*df+am[j]*aoc[j]; li+=(C[22+j]*l1*(.12f*ao+.88f*s1)+C[43+j]*l2*(.12f*ao+.88f*s2))*.95f*(q[23]>0?.35f:1);
    F vv=alb[j]*li+thru[j]*(.35f+.65f*ao);
    F SS=C[10+j]*sp*sh*(sc[j]+(1-sc[j])*vh)*(1-.65f*me*ss(.34f,.12f,ro)); // on polished metal the window in the sky does this
    if(q[23]>0) SS*=.45f;
    SS+=(C[22+j]*e1*s1+C[43+j]*e2*s2)*(sc[j]+(1-sc[j])*.22f)*.9f+(C[22+j]*l1*s1+C[43+j]*l2*s2)*powi(1-nv,3)*(.10f+.40f*me+.14f*(1-ro))*(q[23]>0?.3f:1);
    SS+=en[j]*(sc[j]+(mx(1-ro,sc[j])-sc[j])*fk)*oc*C[49]*(q[23]>0?.35f:1);
    vv=(vv+SS)*(1-wf)+C[10+j]*ws+we[j]*wf*oc*C[49];
    res[j]=vv; }
  { F B[3]={C[58]*C[33]-.80f*C[32],.60f,-C[58]*C[32]-.80f*C[33]}; norm(B); F nb=dt(n,B),g=1-mx(dt(n,v),0),s3=soft(x,y,z,ng,B,4,6,1.2f,.05f)*(.35f+.65f*ao); F e=ss(.38f,.92f,g)*ss(-.55f,.45f,nb)*s3,w_=ss(.62f,.97f,g)*ss(-.35f,.3f,nb)*s3; // a broad one that carries the colour of the skin, and a thin white one
    for(int j=0;j<3;j++) res[j]+=C[55+j]*C[59]*(e*(alb[j]*1.5f+sc[j]*me*.9f+.012f)+w_*(.10f+.30f*(1-ro)+.25f*me)); }
  // fires near by: eyes, throats, cores
  for(int k=0;k<nl_;k++){ const F*l=LT+k*8; F dx=l[0]-x,dy=l[1]-y,dz=l[2]-z,D=len3(dx,dy,dz)+1e-4f; if(D>l[6]) continue; F ld[3]={dx/D,dy/D,dz/D}; F f=1-D/l[6]; f=f*f*(.25f+.75f*ao); F nd=cl((dt(n,ld)+.25f+so*.3f)/(1.25f+so*.3f),0,1); F z0,ks=spec(n,v,ld,mx(ro,.26f),1,&z0)*.6f; F kc=wet>.02f?spec(ng,v,ld,.24f,1,&z0)*.05f*wet:0;
    for(int j=0;j<3;j++) res[j]+=l[3+j]*f*(nd*(alb[j]+.045f+me*sc[j]*.5f)+ks*(sc[j]+.06f)+kc); }
  F fade=C[53]>C[52]?ss(C[52],C[53],y):1; F fd=C[54]+(1-C[54])*fade; for(int j=0;j<3;j++){ res[j]*=fd; res[j]+=gl[j]*2.2f; }
  if(C[60]>0){ int dbg=NI(C[60]); F k=dbg==1?ao:dbg==2?ro:dbg==3?sh:dbg==4?wet:0; for(int j=0;j<3;j++) res[j]=dbg==5?(n[j]*.5f+.5f)*.6f:dbg==6?en[j]:dbg==7?thru[j]:k*.6f; gl[0]=gl[1]=gl[2]=0; }
  GO[0]=.5f+.5f*dt(n,RT); GO[1]=.5f+.5f*dt(n,UP); GO[2]=cl(mx(1-ro,wet*.84f),0,1); { F z=t*(rx*FW[0]+ry*FW[1]+rz*FW[2])-C[2]; GO[3]=cl(.52f-z/3.4f,.20f,1); } GO[4]=sq(cl(mx(gl[0],mx(gl[1],gl[2]))*.42f,0,1)); GO[5]=q[23]>0?.55f+.45f*cl(q[23],0,1):so*.42f; for(int j=0;j<3;j++) GO[6+j]=sq(cl(alb[j]+sc[j]*me*.6f,0,1));
  res[3]=t; res[4]=n[0]*.5f+n[1]*.9f+n[2]*.2f; for(int j=0;j<3;j++) res[5+j]=gl[j];
  return 1;
}
static F tone(F v){ v*=C[25]; v=v*(2.51f*v+.03f)/(v*(2.43f*v+.59f)+.14f); return cl(v,0,1); }
static F gam(F v){ F s1=sq(v),s2=sq(s1),s3=sq(s2); return cl(.585122381f*s1+.783140355f*s2-.368262736f*s3,0,1); }
static void film(F*c){ // very bright light goes white
  F m=mx(c[0],mx(c[1],c[2])),k=ss(1.2f,7.f,m)*.55f; F lu=.3f*c[0]+.59f*c[1]+.11f*c[2]; for(int j=0;j<3;j++) c[j]=tone(mx(lu+(c[j]-lu)*C[57+4],0)*(1-k)+(m*k+c[j]*0)); }
static F bas[9],eye[3];
static void rays(F u,F v,F*r){ for(int i=0;i<3;i++) r[i]=bas[6+i]+bas[i]*u+bas[3+i]*v; norm(r); }
static int W,H;
// how far a cone of rays round (u,v) can go before it may touch something. k: how much it widens per unit of length
static F cone(F u,F v,F t0,F k){ F r[3]; rays(u,v,r); F t1=C[2]+4.5f,t=mx(t0,C[2]-4.5f); for(int i=0;i<90;i++){ F w=t*k,d=map(eye[0]+r[0]*t,eye[1]+r[1]*t,eye[2]+r[2]*t)-w; if(d<.004f) return t; t+=mx(d*.90f,.004f); if(t>t1) return -1; } return t; }
static F *zl; static int zw; // the finest blocks: two by two pixels
static void cones(void){ static const int B[3]={16,4,2}; F asp=(F)H/W,s=C[3]/C[2]; F*z=zb,*up=0; int uw=0,ub=0;
  for(int l=0;l<3;l++){ int b=B[l],w=(W+b-1)/b,h=(H+b-1)/b; F k=s*(b+1.f)/W*1.4143f*1.03f;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){ F t=0; if(up){ t=up[(y*b/ub)*uw+x*b/ub]; if(t<0){ z[y*w+x]=-1; continue; } } z[y*w+x]=cone((x+.5f)*b/W*2-1,(1-(y+.5f)*b/H*2)*asp-C[36],t,k); }
    up=z;uw=w;ub=b;zl=z;zw=w;z+=w*h; } }
static inline F startOf(int x,int y){ return zl[(y>>1)*zw+(x>>1)]; }
EX(prep) void prep(int n,int w,int h,int lamps){
  np=n; nl_=lamps; W=w;H=h; LM=C[26]*1.48f+.001f; build();
  F sy=C[32],cy=C[33],sp=C[34],cp=C[35],D=C[2],hw=C[3];
  F f[3]={-sy*cp,-sp,-cy*cp}; eye[0]=C[4]-f[0]*D;eye[1]=C[5]-f[1]*D;eye[2]=C[6]-f[2]*D;
  F rt[3]={cy,0,-sy},up[3]={-sy*sp,cp,-cy*sp}; F s=hw/D;
  for(int i=0;i<3;i++){bas[i]=rt[i]*s;bas[3+i]=up[i]*s;bas[6+i]=f[i];RT[i]=rt[i];UP[i]=up[i];FW[i]=f[i];}
  cones();
}
EX(rows) void rows(int y0,int y1){
  F asp=(F)H/W; F r[3],c[8];
  for(int y=y0;y<y1&&y<H;y++)for(int x=0;x<W;x++){
    F u=(x+.5f)/W*2-1,v=(1-(y+.5f)/H*2)*asp-C[36]; rays(u,v,r); int p=y*W+x; F*a=acc+p*4,*q=aux+p*2,*e=emi+p*3; uint8_t*gp=gb+p*GB;
    tst=startOf(x,y); if(tst>=0&&shade(r[0],r[1],r[2],eye[0],eye[1],eye[2],c)){ film(c); for(int j=0;j<3;j++){a[j]=c[j];e[j]=c[5+j];} a[3]=1; q[0]=c[3];q[1]=c[4]; for(int j=0;j<GB;j++) gp[j]=(uint8_t)(GO[j]*255+.5f); }
    else { a[0]=a[1]=a[2]=a[3]=0; e[0]=e[1]=e[2]=0; q[0]=1e3f;q[1]=0; gp[3]=0; }
  }
}
static int differ(int p,int q){ F*a=acc+p*4,*b=acc+q*4; if(a[3]!=b[3]) return 1; if(a[3]==0) return 0;
  return ab(aux[p*2]-aux[q*2])>.05f||ab(a[0]-b[0])+ab(a[1]-b[1])+ab(a[2]-b[2])>C[37]; }
static void blur(F*a,F*b,int w,int h,int r){ // three passes of a running mean, across and down
  for(int pass=0;pass<3;pass++){
    for(int y=0;y<h;y++)for(int j=0;j<3;j++){ F s=0; for(int x=-r;x<=r;x++) s+=(x<0||x>=w)?0:a[(y*w+x)*3+j]; for(int x=0;x<w;x++){ b[(y*w+x)*3+j]=s/(2*r+1); int i=x+r+1,o=x-r; s+=(i<w?a[(y*w+i)*3+j]:0)-(o>=0?a[(y*w+o)*3+j]:0); } }
    for(int x=0;x<w;x++)for(int j=0;j<3;j++){ F s=0; for(int y=-r;y<=r;y++) s+=(y<0||y>=h)?0:b[(y*w+x)*3+j]; for(int y=0;y<h;y++){ a[(y*w+x)*3+j]=s/(2*r+1); int i=y+r+1,o=y-r; s+=(i<h?b[(i*w+x)*3+j]:0)-(o>=0?b[(o*w+x)*3+j]:0); } }
  }
}
// the smallest frame round the figure, in pixels: x0 x1 y0 y1 (x1 below x0 when there is nothing)
EX(box) F* box(void){ static F b[4]; b[0]=b[2]=1e9f; b[1]=b[3]=-1; F asp=(F)H/W,r[3],T;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){ tst=startOf(x,y); if(tst<0) continue; rays((x+.5f)/W*2-1,(1-(y+.5f)/H*2)*asp-C[36],r); if(trace(r[0],r[1],r[2],eye[0],eye[1],eye[2],&T)){ b[0]=mn(b[0],x);b[1]=mx(b[1],x);b[2]=mn(b[2],y);b[3]=mx(b[3],y); } }
  return b; }
static void glowOver(void);
EX(finish) uint8_t* finish(int y0,int y1,int all){
  static const F O[4][2]={{-.125f,-.375f},{.375f,-.125f},{.125f,.375f},{-.375f,.125f}}; F asp=(F)H/W; F r[3],c[8];
  static F row[4]; (void)row;
  for(int y=y0;y<y1&&y<H;y++)for(int x=0;x<W;x++){ int p=y*W+x; int e=all&1;
    if(!e&&x>0) e=differ(p,p-1); if(!e&&x<W-1) e=differ(p,p+1); if(!e&&y>0) e=differ(p,p-W); if(!e&&y<H-1) e=differ(p,p+W);
    F s[4]={0,0,0,0};
    if(e&&C[38]>0){ // the quick way: only the outline is looked at again, inside it the neighbours are mixed in
      F*a=acc+p*4; int al=a[3]>0,ed=0; F c0[3]={0,0,0},wn=0; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ if((!i&&!j)||x+i<0||y+j<0||x+i>=W||y+j>=H) continue; F*b=a+(j*W+i)*4; int f=i&&j; if((b[3]>0)!=al&&!f) ed=1; if(b[3]>0){ F w=f?.5f:1; for(int q=0;q<3;q++) c0[q]+=b[q]*w; wn+=w; } }
      F k=al?(ed?6.f:5.f):0; for(int q=0;q<3;q++) s[q]=(a[q]*k+c0[q])/(k+wn+1e-6f); s[3]=al;
      if(ed){ int n=0; tst=startOf(x,y); if(tst>=0) for(int k=0;k<4;k++){ F u=(x+.5f+O[k][0])/W*2-1,v=(1-(y+.5f+O[k][1])/H*2)*asp-C[36],T; rays(u,v,r); n+=trace(r[0],r[1],r[2],eye[0],eye[1],eye[2],&T); } s[3]=n*.25f; }
      goto put; }
    if(e) tst=startOf(x,y); if(e&&tst>=0){ for(int k=0;k<4;k++){ F u=(x+.5f+O[k][0])/W*2-1,v=(1-(y+.5f+O[k][1])/H*2)*asp-C[36]; rays(u,v,r); if(shade(r[0],r[1],r[2],eye[0],eye[1],eye[2],c)){ film(c); for(int j=0;j<3;j++)s[j]+=c[j]; s[3]+=1; } }
      if(s[3]>0){ for(int j=0;j<3;j++)s[j]/=s[3]; s[3]*=.25f; } }
    else { F*a=acc+p*4; for(int j=0;j<4;j++)s[j]=a[j]; }
    put:; uint8_t*o=out+p*4; for(int j=0;j<3;j++)o[j]=(uint8_t)(gam(s[j])*255+.5f); o[3]=(uint8_t)(s[3]*255+.5f);
  }
  if(y1>=H&&!(all&2)) glowOver();
  return out;
}
// light that spills over: around eyes, cracks and fire, also past the outline
static void glowOver(void){
  F B=C[50]; if(B<=0) return;
  const int K=4; int w=(W+K-1)/K,h=(H+K-1)/K; for(int i=0;i<w*h*3;i++) bl0[i]=0;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){ F*e=emi+(y*W+x)*3; F*d=bl0+((y/K)*w+x/K)*3; for(int j=0;j<3;j++) d[j]+=mn(e[j],3.f)/(K*K); }
  // a tight halo and a wide, faint one
  F*wide=bl2; int r1=(int)(W*C[51]/K+.5f),r2=(int)(W*C[51]*3.4f/K+.5f); if(r1<1)r1=1; if(r2<2)r2=2; blur(bl0,bl1,w,h,r1); for(int i=0;i<w*h*3;i++) wide[i]=bl0[i]; blur(wide,bl1,w,h,r2); for(int i=0;i<w*h*3;i++) bl0[i]=bl0[i]*.75f+wide[i]*.85f;
  for(int y=0;y<H;y++){ F fy=(y+.5f)/K-.5f; int j0=(int)cl(fl(fy),0,h-1),j1=j0+1<h?j0+1:j0; F ty=cl(fy-j0,0,1); F ey=mn(1,mn(y+1,H-y)*12.f/H);
    for(int x=0;x<W;x++){ F fx=(x+.5f)/K-.5f; int i0=(int)cl(fl(fx),0,w-1),i1=i0+1<w?i0+1:i0; F tx=cl(fx-i0,0,1); F g[3],m=0; F ex_=mn(ey,mn(1,mn(x+1,W-x)*12.f/W));
      for(int j=0;j<3;j++){ F a=bl0[(j0*w+i0)*3+j]*(1-tx)+bl0[(j0*w+i1)*3+j]*tx,b=bl0[(j1*w+i0)*3+j]*(1-tx)+bl0[(j1*w+i1)*3+j]*tx; g[j]=(a*(1-ty)+b*ty)*B*ex_; m=mx(m,g[j]); }
      if(m<.0008f) continue; F raw[3]={g[0],g[1],g[2]}; F t=m/(1+m*1.1f); F sh=t<.12f?t*(2.6f-5.f*t):sq(t)*.70f; sh*=ss(.0008f,.012f,m); F k=sh/m; for(int j=0;j<3;j++) g[j]*=k*(1+.25f*(1-g[j]/m)*t); m=sh;
      uint8_t*o=out+(y*W+x)*4; F A=o[3]/255.f; const uint8_t*gp=gb+(y*W+x)*GB; F gi=gp[3]?C[62]:0,hz=gp[3]?C[63]:1; // light is added; where there is nothing behind, it carries its own cover. On the body it takes the colour of what it falls on
      F ga=cl(m*1.02f,0,1); F oa=A+ga*(1-A); if(oa<=0) continue; for(int j=0;j<3;j++){ F base=o[j]/255.f*A; F al=gi>0?gp[6+j]*gp[6+j]*(1/65025.f):0; F v=(base+g[j]*(1-base*.75f)*hz+(gi>0?sq(mx(raw[j]*al,0))*gi*(1-base)*sq(1-base*.98f):0))/oa; o[j]=(uint8_t)(cl(v,0,1)*255+.5f); } o[3]=(uint8_t)(oa*255+.5f); } }
}
// the picture at half its size, four points to a pixel, with the finest contrast brought back a little (only used when baking)
EX(halve) uint8_t* halve(int sharp){ int w=W/2,h=H/2; F*t=acc; for(int y=0;y<h;y++)for(int x=0;x<w;x++){ F s[4]={0,0,0,0}; for(int k=0;k<4;k++){ const uint8_t*o=out+((y*2+(k>>1))*W+x*2+(k&1))*4; F al=o[3]/255.f; for(int j=0;j<3;j++){ F v=o[j]/255.f; s[j]+=v*v*al; } s[3]+=al; } F*d=t+(y*w+x)*4; for(int j=0;j<3;j++) d[j]=s[3]>0?sq(s[j]/s[3]):0; d[3]=s[3]*.25f; }
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){ const F*d=t+(y*w+x)*4; uint8_t*o=out+(y*w+x)*4; F c[3]={d[0],d[1],d[2]}; if(sharp>0&&x>0&&y>0&&x<w-1&&y<h-1){ F m[3]={0,0,0},k=0; static const int Q[4][2]={{1,0},{-1,0},{0,1},{0,-1}}; for(int i=0;i<4;i++){ const F*e=d+(Q[i][1]*w+Q[i][0])*4; for(int j=0;j<3;j++) m[j]+=e[j]*e[3]; k+=e[3]; } if(k>3.9f) for(int j=0;j<3;j++){ F q=(d[j]-m[j]/k)*sharp*.01f; c[j]=cl(c[j]+cl(q,-.09f,.09f),0,1); } }
    for(int j=0;j<3;j++) o[j]=(uint8_t)(c[j]*255+.5f); o[3]=(uint8_t)(cl(d[3],0,1)*255+.5f); }
  return out; }
// the second picture made small: n wide, 3n high. On top which way a spot faces, across and then up; in the last third four small ones: smooth, near (0: nothing there), glow, light that comes through.
// Everything is drawn out a little past the outline, so that nothing bleeds in from outside when it is stretched
static void spread(F*a,uint8_t*k,int w,int h,int ch,int times){ for(int t=0;t<times;t++){ for(int y=0;y<h;y++)for(int x=0;x<w;x++){ int p=y*w+x; if(k[p]) continue; F s[4]={0,0,0,0},c=0; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ int X=x+i,Y=y+j; if(X<0||Y<0||X>=w||Y>=h) continue; int q=Y*w+X; if(k[q]!=1) continue; c+=1; for(int z=0;z<ch;z++) s[z]+=a[q*ch+z]; } if(c>0){ for(int z=0;z<ch;z++) a[p*ch+z]=s[z]/c; k[p]=2; } } for(int p=0;p<w*h;p++) if(k[p]==2) k[p]=1; } }
EX(relief) uint8_t* relief(int n){ int m=n/2; F*A=acc,*Q=acc+(size_t)n*n*3; uint8_t*k=(uint8_t*)(aux),*k2=k+n*n; for(int i=0;i<n*n*3;i++) A[i]=0; for(int i=0;i<m*m*5;i++) Q[i]=0;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){ const uint8_t*g=gb+(y*W+x)*GB; if(!g[3]) continue; F*a=A+((y*n/H)*n+x*n/W)*3,*q=Q+((y*m/H)*m+x*m/W)*5; a[0]+=g[0];a[1]+=g[1];a[2]+=1; q[0]+=g[2];q[1]+=g[3];q[2]+=g[4];q[3]+=g[5];q[4]+=1; }
  for(int i=0;i<n*n;i++){ F c=A[i*3+2]; k[i]=c>0; A[i*2]=c>0?A[i*3]/c:128; A[i*2+1]=c>0?A[i*3+1]/c:128; }
  for(int i=0;i<m*m;i++){ F c=Q[i*5+4]; k2[i]=c>0; for(int j=0;j<4;j++) Q[i*4+j]=c>0?Q[i*5+j]/c:0; }
  spread(A,k,n,n,2,3); spread(Q,k2,m,m,4,2); uint8_t*o=gq; for(int i=0;i<n*n;i++){ o[i]=(uint8_t)(A[i*2]+.5f); o[n*n+i]=(uint8_t)(A[i*2+1]+.5f); }
  for(int y=0;y<m;y++)for(int x=0;x<m;x++){ const F*q=Q+(y*m+x)*4; uint8_t*d=o+2*n*n+y*n+x; d[0]=(uint8_t)(q[0]+.5f); d[m]=(uint8_t)(q[1]+.5f); d[m*n]=(uint8_t)(q[2]+.5f); d[m*n+m]=(uint8_t)(q[3]+.5f); }
  return o; }
EX(probe) F probe(F x,F y,F z){return map(x,y,z);}
