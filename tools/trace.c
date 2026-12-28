// Diffuse light baker. in: tris(12f each) samples(6f) lights(7f). out: 3f per sample. mode 0 sky, 1 lamps
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef float f;typedef struct{f x,y,z;}V;static inline V v3(f a,f b,f c){V r={a,b,c};return r;}static inline V ad(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sb(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mu(V a,f s){return v3(a.x*s,a.y*s,a.z*s);}static inline V mm(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}static inline f dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cr(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}static inline V nz(V a){return mu(a,1/sqrtf(dt(a,a)+1e-20f));}
typedef struct{V a,e1,e2,n,c;}Tri;typedef struct{f lo[3];int l;f hi[3];int n;}Node;
static Tri*T;static int nT;static Node*N;static int nN;static f*S,*R,*L;static int nS,nL,spp,mode;static f gy;
static f*cb;static int*ix;
static int build(int s,int e){int id=nN++;Node*n=N+id;f cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int k=0;k<3;k++)n->lo[k]=1e9,n->hi[k]=-1e9;
 for(int i=s;i<e;i++){f*b=cb+ix[i]*9;for(int k=0;k<3;k++){n->lo[k]=fminf(n->lo[k],b[k]);n->hi[k]=fmaxf(n->hi[k],b[3+k]);cl[k]=fminf(cl[k],b[6+k]);ch[k]=fmaxf(ch[k],b[6+k]);}}
 if(e-s<=4){n->l=s;n->n=e-s;return id;}
 f best=1e30;int bx=-1,bb=0;enum{B=16};for(int k=0;k<3;k++){f w=ch[k]-cl[k];if(w<1e-6)continue;int c[B]={0};f lo[B][3],hi[B][3];for(int i=0;i<B;i++)for(int q=0;q<3;q++)lo[i][q]=1e9,hi[i][q]=-1e9;
  for(int i=s;i<e;i++){f*b=cb+ix[i]*9;int j=(b[6+k]-cl[k])/w*B;if(j>=B)j=B-1;c[j]++;for(int q=0;q<3;q++){lo[j][q]=fminf(lo[j][q],b[q]);hi[j][q]=fmaxf(hi[j][q],b[3+q]);}}
  f ra[B];int rc[B];f l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};int cn=0;for(int i=B-1;i>0;i--){cn+=c[i];for(int q=0;q<3;q++){l[q]=fminf(l[q],lo[i][q]);h[q]=fmaxf(h[q],hi[i][q]);}f x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];ra[i]=cn?x*y+y*z+z*x:0;rc[i]=cn;}
  for(int q=0;q<3;q++)l[q]=1e9,h[q]=-1e9;cn=0;for(int i=0;i<B-1;i++){cn+=c[i];for(int q=0;q<3;q++){l[q]=fminf(l[q],lo[i][q]);h[q]=fmaxf(h[q],hi[i][q]);}if(!cn||!rc[i+1])continue;f x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2],co=(x*y+y*z+z*x)*cn+ra[i+1]*rc[i+1];if(co<best)best=co,bx=k,bb=i;}}
 int m;if(bx<0)m=(s+e)/2;else{f w=ch[bx]-cl[bx];int i=s,j=e-1;while(i<=j){int b=(cb[ix[i]*9+6+bx]-cl[bx])/w*B;if(b>=B)b=B-1;if(b<=bb)i++;else{int t=ix[i];ix[i]=ix[j];ix[j--]=t;}}m=i;}
 build(s,m);int r=build(m,e);N[id].l=r;N[id].n=0;return id;}
static int hit(V o,V d,f*tm,int any){f iv[3]={1/(d.x==0?1e-9f:d.x),1/(d.y==0?1e-9f:d.y),1/(d.z==0?1e-9f:d.z)},O[3]={o.x,o.y,o.z};int st[64],sp=0,h=-1;st[sp++]=0;f t=*tm;
 while(sp){int id=st[--sp];Node*n=N+id;f a=0,b=t;for(int k=0;k<3;k++){f p=(n->lo[k]-O[k])*iv[k],q=(n->hi[k]-O[k])*iv[k];a=fmaxf(a,fminf(p,q));b=fminf(b,fmaxf(p,q));}if(a>b)continue;
  if(n->n){for(int i=n->l;i<n->l+n->n;i++){Tri*q=T+i;V p=cr(d,q->e2);f de=dt(q->e1,p);if(fabsf(de)<1e-10f)continue;f id2=1/de;V s=sb(o,q->a);f u=dt(s,p)*id2;if(u<0||u>1)continue;V r=cr(s,q->e1);f v=dt(d,r)*id2;if(v<0||u+v>1)continue;f x=dt(q->e2,r)*id2;if(x>1e-4f&&x<t){t=x;h=i;if(any)return i;}}}
  else{int l=id+1,r=n->l;f*ax=N[l].lo;(void)ax;V cl=v3(N[l].lo[0]+N[l].hi[0],N[l].lo[1]+N[l].hi[1],N[l].lo[2]+N[l].hi[2]),c2=v3(N[r].lo[0]+N[r].hi[0],N[r].lo[1]+N[r].hi[1],N[r].lo[2]+N[r].hi[2]);if(dt(sb(cl,c2),d)<0){st[sp++]=r;st[sp++]=l;}else{st[sp++]=l;st[sp++]=r;}}}
 *tm=t;return h;}
static inline unsigned rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return*s;}static inline f rf(unsigned*s){return(rn(s)>>8)*(1.f/16777216);}
static V cosd(V n,f a,f b){f r=sqrtf(a),p=6.2831853f*b;V t=fabsf(n.x)>.6f?v3(0,1,0):v3(1,0,0),x=nz(cr(t,n)),y=cr(n,x);return nz(ad(ad(mu(x,r*cosf(p)),mu(y,r*sinf(p))),mu(n,sqrtf(1-a))));}
static V SUN,SC;
static V sky(V d){if(d.y<0)return v3(.27,.25,.22);f k=powf(1-d.y,3);return v3(.80+.28*k,.92+.16*k,1.10-.02*k);}
static V direct(V p,V n,unsigned*s,int pri){V o=v3(0,0,0);if(mode==0){f c=dt(n,SUN);if(c>0){f t=1e9;if(hit(p,SUN,&t,1)<0)o=mu(SC,c);}return o;}
 f w[256],W=0;for(int i=0;i<nL;i++){f*l=L+i*7;V d=sb(v3(l[0],l[1],l[2]),p);f r2=dt(d,d);w[i]=0;if(r2>30)continue;f c=dt(d,n);if(c<=0)continue;f q=l[3]*c/sqrtf(r2)/(r2+.06f);w[i]=q;W+=q;if(pri&&q>.004f){V tg=ad(v3(l[0],l[1],l[2]),mu(nz(v3(rf(s)-.5f,(rf(s)-.5f)*.3f,rf(s)-.5f)),.07f));V e=sb(tg,p);f t=.985f;if(hit(p,e,&t,1)<0)o=ad(o,mu(v3(l[4],l[5],l[6]),q));}}
 if(pri||W<=0)return o;f x=rf(s)*W;int i=0;for(;i<nL-1;i++){x-=w[i];if(x<=0)break;}f*l=L+i*7;V e=sb(v3(l[0],l[1],l[2]),p);f t=.985f;if(hit(p,e,&t,1)<0)o=mu(v3(l[4],l[5],l[6]),W);return o;}
static int nxt;static pthread_mutex_t mx=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*a){(void)a;for(;;){pthread_mutex_lock(&mx);int s0=nxt;nxt+=2048;pthread_mutex_unlock(&mx);if(s0>=nS)return 0;int s1=s0+2048>nS?nS:s0+2048;for(int i=s0;i<s1;i++){f*q=S+i*6;V P=v3(q[0],q[1],q[2]),Nn=v3(q[3],q[4],q[5]),A=v3(0,0,0);unsigned s=i*2654435761u+977;if(!s)s=1;rn(&s);rn(&s);int g=(int)sqrtf(spp),back=0,cnt=0;
  if(mode==1)for(int k=0;k<6;k++)A=ad(A,mu(direct(P,Nn,&s,1),(f)(g*g)/6));
  for(int u=0;u<g;u++)for(int v=0;v<g;v++){V p=P,n=Nn,th=v3(1,1,1);cnt++;for(int b=0;b<4;b++){V d=b?cosd(n,rf(&s),rf(&s)):cosd(n,(u+rf(&s))/g,(v+rf(&s))/g);f t=1e9;int h=hit(p,d,&t,0);if(h<0){if(mode==0)A=ad(A,mm(th,sky(d)));break;}Tri*z=T+h;V zn=z->n;if(dt(zn,d)>0){zn=mu(zn,-1);if(!b&&t<.12f)back++;}
    th=mm(th,z->c);p=ad(ad(p,mu(d,t)),mu(zn,.002f));n=zn;A=ad(A,mm(th,direct(p,n,&s,0)));}}
  A=mu(A,1.f/(g*g));f*o=R+i*4;o[0]=A.x;o[1]=A.y;o[2]=A.z;o[3]=(f)back/cnt;}}}
int main(int c,char**v){(void)c;mode=atoi(v[2]);spp=atoi(v[3]);FILE*F=fopen(v[1],"rb");int h[3];fread(h,4,3,F);nT=h[0];nS=h[1];nL=h[2];f*b=malloc(nT*48L);fread(b,48,nT,F);S=malloc(nS*24L);fread(S,24,nS,F);L=malloc(nL*28L+4);fread(L,28,nL,F);fclose(F);
 SUN=nz(v3(.35,.8,.62));SC=v3(1.75,1.55,1.25);Tri*U=malloc(nT*sizeof(Tri));cb=malloc(nT*36L);ix=malloc(nT*4L);for(int i=0;i<nT;i++){f*q=b+i*12;V a=v3(q[0],q[1],q[2]),d=v3(q[3],q[4],q[5]),e=v3(q[6],q[7],q[8]);U[i].a=a;U[i].e1=sb(d,a);U[i].e2=sb(e,a);U[i].n=nz(cr(U[i].e1,U[i].e2));U[i].c=v3(q[9],q[10],q[11]);f*k=cb+i*9;for(int j=0;j<3;j++){k[j]=fminf(q[j],fminf(q[3+j],q[6+j]));k[3+j]=fmaxf(q[j],fmaxf(q[3+j],q[6+j]));k[6+j]=(k[j]+k[3+j])/2;}ix[i]=i;}
 N=malloc(nT*2L*sizeof(Node));build(0,nT);T=malloc(nT*sizeof(Tri));for(int i=0;i<nT;i++)T[i]=U[ix[i]];R=calloc(nS,16);pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);F=fopen(v[4],"wb");fwrite(R,16,nS,F);fclose(F);return 0;}
