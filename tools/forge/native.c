// The forge for this machine: the same code as in the browser, but with two threads and everything the processor has. Only tools/bake.js uses it (the same forge as in Dreadgraft).
//   gcc -O3 -march=native -ffast-math -o /tmp/forge_native tools/forge/native.c -lm -lpthread
// in: ints n (shapes) nm (materials) nq (outlines) nl (lamps) w h sharp glw glh gn, then their floats and the 80 of the camera; out: w x h x 4 bytes, and the second picture (gn x 3gn bytes) when gn isn't 0. Reads picture after picture until the pipe ends.
#define NATIVE
#include "forge.c"
#include <stdio.h>
#include <pthread.h>
static int hh,step; static void*rw(void*a){ for(int y=(int)(intptr_t)a*8;y<hh;y+=16) step?(void)finish(y,y+8<hh?y+8:hh,2):rows(y,y+8<hh?y+8:hh); return 0; }
static void both(void){ pthread_t t[2]; for(long i=0;i<2;i++) pthread_create(t+i,0,rw,(void*)(intptr_t)i); for(int i=0;i<2;i++) pthread_join(t[i],0); }
static int rd(void*p,size_t n){ return n==0||fread(p,1,n,stdin)==n; }
int main(int c,char**v){ int q[10]; init(c>1?atoi(v[1]):4000000); while(rd(q,40)){ if(!rd(P,q[0]*PS*4)||!rd(M,q[1]*MS*4)||!rd(PR,q[2]*34*4)||!rd(LT,q[3]*32)||!rd(C,320)) return 1; if(q[7]>0){ F*g=glyph(q[7],q[8]); if(!rd(g,(size_t)q[7]*q[8]*4)) return 1; }
    hh=q[5]; prep(q[0],q[4],q[5],q[3]); step=0; both(); step=1; both(); glowOver(); uint8_t*o=halve(q[6]); fwrite(o,1,(size_t)(q[4]/2)*(q[5]/2)*4,stdout); if(q[9]>0) fwrite(relief(q[9]),1,(size_t)q[9]*q[9]*3,stdout); fflush(stdout); } return 0; }
