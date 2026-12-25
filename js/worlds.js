// Six living scenes in flat shapes. K follows the verse being read, pulse is a wave of light that fades.
const Worlds = (() => {
  const HEAD = `#version 300 es
precision highp float;out vec4 o;uniform vec3 uMap;uniform float uT,uPulse,uA;uniform vec4 uK,uRect;uniform float uRad;uniform vec2 uPar;
float px;
float cov(float d){return clamp(.5-d/px,0.,1.);}
void put(inout vec3 c,vec3 k,float d){c=mix(c,k,cov(d));}
void puta(inout vec3 c,vec3 k,float d,float a){c=mix(c,k,cov(d)*a);}
vec3 hx(int v){return vec3(float((v>>16)&255),float((v>>8)&255),float(v&255))/255.;}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float bx(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float el(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
float tri(vec2 p,float w,float h){p.x=abs(p.x);return max(dot(p-vec2(0.,h),normalize(vec2(h,w))),-p.y);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// four-pointed star with long rays
float star4(vec2 p,float R,float r){p=abs(p);if(p.x>p.y)p=p.yx;return dot(p-vec2(0.,R),normalize(vec2(R-r,r)));}
float dots(vec2 p,float g,float th,float r){p*=g;vec2 i=floor(p),f=fract(p)-.5;float a=h2(i);if(a<th)return 1.;vec2 q=f-(vec2(h2(i+3.1),h2(i+7.7))-.5)*.6;return (length(q)-r*(.6+.8*h2(i+1.3))*(.8+.2*sin(uT*1.4+a*50.)))/g;}
float man(vec2 p){return min(bx(p-vec2(0.,.33),vec2(.17,.33),.17),length(p-vec2(0.,.85))-.15);}
void sheep(inout vec3 c,vec2 p,vec3 w,vec3 k){for(int i=0;i<2;i++)put(c,k,bx(p-vec2(-.18+.36*float(i),.12),vec2(.045,.14),.03));float d=length(p-vec2(0.,.46))-.28;for(int i=0;i<5;i++){float a=float(i)*1.2566+.3;d=min(d,length(p-vec2(cos(a)*.26,.46+sin(a)*.17))-.17);}put(c,w,d);put(c,k,el(p-vec2(.42,.50),vec2(.13,.16)));}
void cloud(inout vec3 c,vec2 p,float s,vec3 k,float a){p/=s;float d=bx(p-vec2(0.,.12),vec2(.62,.12),.12);d=min(d,length(p-vec2(-.22,.22))-.22);d=min(d,length(p-vec2(.14,.28))-.28);d=min(d,length(p-vec2(.42,.16))-.16);puta(c,k,d*s,a);}
// a layer of land or water below the line y; its edge throws a soft shade on what lies behind
void layer(inout vec3 c,vec2 p,float y,vec3 k){float d=(p.y-y)*.86;c*=1.-.13*exp(-max(d,0.)*26.);put(c,k,d);}
vec3 scene(vec2 p);
void main(){vec2 f=gl_FragCoord.xy;px=1.25/uMap.z;vec2 p=(f-uMap.xy)/uMap.z;vec3 c=scene(p);c+=(h2(f)-.5)/200.;float a=uA;if(uRect.z>0.){vec2 d=abs(f-uRect.xy)-uRect.zw+uRad;a*=clamp(.5-(length(max(d,0.))+min(max(d.x,d.y),0.)-uRad),0.,1.);}o=vec4(c,a);}
`;
  const SRC = {
    GEN1: `vec3 day(vec2 p,vec2 s){float E=uK.z;vec3 c=mix(mix(hx(0xffe9c4),hx(0xffb48f),E),mix(hx(0x9fd8f5),hx(0x6a54c8),E),smoothstep(-.12,.62,p.y));float d=length(p-s);
 puta(c,hx(0xffffff),d-.34-.008*sin(uT*.7),.22);puta(c,hx(0xffffff),d-.24-.006*sin(uT*.7+1.),.28);put(c,mix(hx(0xffc23d),hx(0xff6f59),E),d-.145);
 cloud(c,p-vec2(-.34+.05*sin(uT*.05)+uPar.x*.02,.34),.26,hx(0xffffff),.9);cloud(c,p-vec2(.30+.06*sin(uT*.04+2.),.47),.20,hx(0xffffff),.75);cloud(c,p-vec2(.62-.05*sin(uT*.05),.24),.30,hx(0xffffff),.8);cloud(c,p-vec2(-.85,.55),.34,hx(0xffffff),.7);cloud(c,p-vec2(.05+.03*sin(uT*.06),.80),.26,hx(0xffffff),.6);
 if(E>.01)puta(c,hx(0xfff3cf),dots(p,16.,.82,.07),E*smoothstep(.05,.3,p.y));return c;}
vec3 scene(vec2 p){float L=uK.x,W=uK.w,E=uK.z;float Y=-.10;vec2 s=vec2(0.,Y+.02+.24*uK.y);
 vec3 n=mix(hx(0x1b1f3b),hx(0x2b2f5e),smoothstep(-.5,.9,p.y));puta(n,hx(0x8f96d6),dots(p+vec2(uT*.002,0.),13.,.86,.06),.6*step(Y,p.y));
 vec3 c=day(p,s);float R=L*L*2.6;float ed=length(p-vec2(0.,Y+.05))-R;
 // water, light above and dark below the wave of light
 vec3 wd[4];wd[0]=mix(hx(0x58b7ea),hx(0x7a63d0),E);wd[1]=mix(hx(0x3f8fe0),hx(0x5c49b5),E);wd[2]=mix(hx(0x2f6fd0),hx(0x453897),E);wd[3]=mix(hx(0x2555b0),hx(0x33297a),E);
 for(int i=0;i<4;i++){float f=float(i);float y=Y-f*(.105+.02*f)+.010*sin(p.x*(17.-f*2.)+uT*(.5+f*.13)+f*2.)+uPar.y*.004*f;vec3 k=wd[i];layer(c,p,y,k);vec3 dk=mix(hx(0x2a2f66),hx(0x14172f),f/3.);layer(n,p,y,dk);}
 for(int i=0;i<9;i++){float f=float(i);float y=Y-.035-f*.046;float w=(.150-f*.012)*(1.+.12*sin(uT*.8+f*1.9));float x=.018*sin(uT*.6+f*1.3);puta(c,mix(hx(0xffe08a),hx(0xffa08a),E),cap(p,vec2(x-w,y),vec2(x+w,y),.0085),.95-f*.06);}
 c=mix(n,c,L>.001?cov(ed):0.);puta(c,hx(0xffffff),abs(ed)-.012*step(.001,L),(1.-smoothstep(.6,1.,L))*step(.001,L));
 for(int i=0;i<4;i++){float f=float(i);float y=Y+.07+f*.032+.030*sin(p.x*(6.+f)+uT*(.55+f*.1)+f*1.6);float m=smoothstep(.62,.1,abs(p.x-.10*sin(uT*.3)));float k=(.0016+.0055*m);puta(c,mix(hx(0xffffff),hx(0xffd98a),f/3.),(abs(p.y-y)-k)*.85,W*m*(.95-.12*f));}
 float rr=(1.-uPulse)*1.6;puta(c,hx(0xffffff),abs(length(p-s)-rr)-.03*uPulse,uPulse*.7*step(.01,L));return c;}`,
    EXO14: `float edge(float y,float s,float o){return (.018+.014*o)*sin(y*(21.-o*5.)+uT*(.8+o*.3)*1.2+s*1.7+o*2.);}
vec3 scene(vec2 p){float A=uK.x,ST=uK.y,N=uK.z,F=uK.w;float Y=.10;vec3 c=mix(mix(hx(0xffe3bd),hx(0xb9c4dd),ST),mix(hx(0xff9a76),hx(0x4a5786),ST),smoothstep(0.,.85,p.y-Y));
 vec2 s=vec2(0.,Y+.20);puta(c,hx(0xffffff),length(p-s)-.30,.16*F);puta(c,hx(0xffffff),length(p-s)-.21,.22*F);
 for(int i=0;i<4;i++){float f=float(i);cloud(c,p-vec2(mix(-.55,.6,f/3.)+.05*sin(uT*.06+f*2.),.44+.13*sin(f*2.4)+uPar.y*.01),.34-.04*f,mix(hx(0xffffff),hx(0x7c89b3),ST),.85);}
 // pillar of fire
 {vec2 q=p-vec2(0.,Y);float w=.034*F*(1.+.22*sin(q.y*18.-uT*3.));float d=cap(q,vec2(.010*sin(uT*1.7),0.),vec2(.010*sin(uT*1.3+1.),.25),w);if(F>.01){put(c,hx(0xf2553d),d);put(c,hx(0xffa92e),d+.011*F);put(c,hx(0xffe9a8),d+.022*F);}}
 // closed sea
 vec3 sea=c;for(int i=0;i<6;i++){float f=float(i);float y=Y+.01-f*(.075+.016*f)+(.008+.010*ST)*sin(p.x*(15.-f*1.5)+uT*(.9+f*.12)+f*2.3);vec3 k=mix(mix(hx(0x69c2ee),hx(0x5a86c9),ST),mix(hx(0x1f4aa6),hx(0x1c2f6e),ST),f/5.);layer(sea,p,y,k);puta(sea,hx(0xffffff),abs((p.y-y)*.86+.012)-.0022,.55);}
 if(A<.004)return sea;
 // the dry path
 float dn=Y-p.y;vec3 r=c;layer(r,p,Y,mix(hx(0xffd9a0),hx(0xe9b98a),ST));if(dn>0.){float st=sin(p.x/(dn+.10)*6.)*.5;puta(r,hx(0xf3bf83),abs(fract(log(dn+.06)*3.2+st*.06)-.5)*.10-.012,.6*(1.-ST*.4));}
 // people in small groups
 if(N>.01)for(int i=0;i<16;i++){float f=float(i);float t=fract(h1(f*3.7)+uT*.006);float z=mix(.44,.012,pow(t,.55));float x=(h1(f*1.3)-.5)*(.03+z*.80);float sc=(.030+z*.27)*N;vec2 q=(p-vec2(x,Y-z+.006*abs(sin(uT*2.2+f*1.7))*z*3.))/sc;int m=i%5;vec3 k=m==0?hx(0xffffff):m==1?hx(0xef6a4e):m==2?hx(0x2349ad):m==3?hx(0xffc23d):hx(0x7b3f98);puta(r,hx(0xb98352),el(q-vec2(.10,.0),vec2(.30,.07))*sc,.45*smoothstep(0.,.05,t)*N);if(length(q-vec2(0.,.5))<1.)c=c;float a=smoothstep(0.,.08,t)*N;puta(r,k,bx(q-vec2(0.,.33),vec2(.17,.33),.17)*sc,a);puta(r,hx(0xf0c19a),(length(q-vec2(0.,.83))-.14)*sc,a);}
 // paper-cut walls of water
 float s_=sign(p.x),ax=abs(p.x);float ds=.5*(dn+sqrt(dn*dn+.006));float w=A*(.040+ds*.62)-(1.-A)*.03;float top=Y+A*(.015+.52*pow(max(ax-.03,0.),.62));float lim=max(p.y-top,-9.);
 for(int i=0;i<5;i++){float f=float(i);float dx=w+f*(.020+.052*f*.6)*(.5+ds*1.3)+edge(p.y,s_,f)*(.4+ds*1.8);float tp=top-f*.030+.010*sin(ax*22.+uT*1.1+f*2.);float d=max(dx-ax,(p.y-tp)*.8);vec3 k=i==0?hx(0xffffff):i==1?hx(0x8fd6f4):i==2?hx(0x4a9fe6):i==3?hx(0x2f6fd0):hx(0x2350ac);if(i>0)k=mix(k,k*vec3(.78,.80,.92),ST*.5);r*=1.-.12*exp(-max(d,0.)*34.);put(r,k,d);}
 for(int i=0;i<3;i++){float f=float(i);float sd=i==1?-1.:1.;float yy=-.02-.17*f+.012*sin(uT*.8+f*2.);vec2 q=p-vec2(sd*(.30+.10*f+.03*sin(uT*.25+f)),yy);q.x*=-sd;float d=el(q,vec2(.050,.024));d=min(d,tri((q-vec2(.075,0.))*rot(1.5708),.026,.040));puta(r,hx(0xffc23d),d,A*.95*step(w+.05,ax));puta(r,hx(0x1f3f8f),length(q-vec2(-.026,.005))-.0042,A);}
 float op=smoothstep(0.,.55,A);float cut=mix(ax-(A*2.2)*(.30+max(dn,-.2)*1.),-1.,smoothstep(.35,.7,A));return mix(sea,r,cov(cut));}`,
    PSA23: `float hl(float x,float f){return .02-f*.095+(.050-.004*f)*sin(x*(3.1+f*.55)+f*2.1+.4)+.018*sin(x*(7.3-f*.6)+f*1.3);}
vec3 land(vec2 p,float E){vec3 c=mix(mix(hx(0xfff0cf),hx(0xffc3a6),E),mix(hx(0xa9def5),hx(0x9b86e6),E),smoothstep(-.05,.70,p.y));vec2 s=vec2(.15,.21-.10*E)-uPar*.006;float d=length(p-s);puta(c,hx(0xffffff),d-.27-.006*sin(uT*.6),.25);puta(c,hx(0xffffff),d-.19-.005*sin(uT*.6+1.),.35);put(c,mix(hx(0xffc83f),hx(0xff7d62),E),d-.115);
 cloud(c,p-vec2(-.25+.05*sin(uT*.05),.30),.24,hx(0xffffff),.92);cloud(c,p-vec2(.52+.05*sin(uT*.04),.36),.28,hx(0xffffff),.85);cloud(c,p-vec2(-.72,.42),.32,hx(0xffffff),.8);cloud(c,p-vec2(.12-.04*sin(uT*.05),.66),.22,hx(0xffffff),.7);
 for(int i=0;i<6;i++){float f=float(i);float x=p.x+uPar.x*(.004+.006*f);float y=hl(x,f);vec3 k=i==0?hx(0xc9ecd3):i==1?hx(0x9adfb4):i==2?hx(0x63c999):i==3?hx(0x35b085):i==4?hx(0x1a9272):hx(0x0c6c57);k=mix(k,k*vec3(.96,.72,.92)+vec3(.05,.0,.06),E);layer(c,p,y,k);
  if(i==2){for(int j=0;j<5;j++){float jf=float(j);float tx=-.62+jf*.31+.05*sin(jf*5.);vec2 q=p-vec2(tx-uPar.x*.016,hl(tx,f)-.012);float z=.052+.012*sin(jf*3.);put(c,hx(0x0c6c57),bx(q-vec2(0.,z*.5),vec2(.0045,z*.6),.003));put(c,j%2==0?hx(0x1a9272):hx(0x2aa37f),length(q-vec2(0.,z*1.5))-z*.72);}}
  if(i==3){float dn=y-p.y;float xr=.10*sin(dn*17.+.6)+.02;float w=.006+dn*.30;puta(c,hx(0xffffff),max(abs(p.x-xr)-w-.007,-dn),1.);put(c,hx(0x59b9ec),max(abs(p.x-xr)-w,-dn));float l=abs(fract(dn*16.-uT*.12)-.5)*.0625;puta(c,hx(0xd8f1ff),max(l-.0022,abs(p.x-xr+.25*w*sin(floor(dn*16.-uT*.12)*2.4))-w*.42),.9);}
  if(i==3||i==4){for(int j=0;j<5;j++){float jf=float(j);float tx=-.56+jf*.27+.06*h1(jf+f)+.006*sin(uT*.3+jf);if(i==3&&abs(tx-.02)<.13)tx+=.2;vec2 q=(p-vec2(tx,hl(tx,f)-.030-.035*h1(jf*2.+f)))/(.056+.014*(f-3.));if(h1(jf*7.+f)>.5)q.x=-q.x;sheep(c,q+vec2(0.,.03*sin(uT*1.1+jf)),hx(0xffffff),hx(0x24304a));}}
  if(i==4){vec2 q=(p-vec2(-.13-uPar.x*.03,hl(-.13,4.)-.030))/.150;put(c,hx(0x7a4a24),cap(q,vec2(.27,0.),vec2(.27,.98),.018));put(c,hx(0x7a4a24),max(abs(length(q-vec2(.20,.98))-.07)-.018,-(q.y-.98)));put(c,hx(0xef6a4e),bx(q-vec2(0.,.33),vec2(.17,.35),.15));put(c,hx(0xb93a2b),cap(q,vec2(.03,.48),vec2(.25,.52),.045));put(c,hx(0xf0c19a),length(q-vec2(0.,.84))-.14);put(c,hx(0xffffff),max(length(q-vec2(0.,.86))-.155,-(q.y-.86+.25*abs(q.x))));}}
 return c;}
vec3 scene(vec2 p){float D=uK.y;vec3 c=land(p,uK.z);if(D>.003){float g=dot(c,vec3(.3,.5,.2));vec3 n=mix(hx(0x171b3a),hx(0x4d5596),g*g*1.1);vec2 q=p-vec2(-.125,-.31);float R=mix(2.4,.255+.008*sin(uT*1.1),smoothstep(0.,1.,D));float d=length(q)-R;puta(n,hx(0x8f9be0),d-.07,.16);puta(n,hx(0x8f9be0),d-.035,.20);puta(n,hx(0xe4e8ff),dots(p,15.,.86,.06),.7*step(.10,p.y));c=mix(n,c,cov(d));}
 return c;}`,
    JON2: `vec3 scene(vec2 p){float A=uK.x,D=uK.y,PR=uK.z;p.y+=0.;float sh=D*.34;vec3 c=hx(0xffe3b8);float y0=.50+sh;puta(c,hx(0xffffff),length(p-vec2(.22,y0+.16))-.16,.35);put(c,hx(0xffb63d),length(p-vec2(.22,y0+.16))-.10);
 for(int i=0;i<8;i++){float f=float(i);float y=y0-f*.150+(.014-.001*f)*sin(p.x*(13.-f)+uT*(.7-.05*f)+f*2.2);vec3 k=i==0?hx(0xa8e3f7):i==1?hx(0x74cbf0):i==2?hx(0x4badE6):i==3?hx(0x3a8add):i==4?hx(0x2f6ccb):i==5?hx(0x2852ae):i==6?hx(0x213f8f):hx(0x1a2f72);k=mix(k,k*vec3(.62,.70,.86),D*.75);layer(c,p,y,k);}
 for(int i=0;i<4;i++){float f=float(i);float x=(p.x-(-.42+f*.27)+.03*sin(uT*.25+f))-(p.y-y0)*(-.16);float w=.035+.018*sin(f*2.)+(y0-p.y)*.075;puta(c,hx(0xffffff),max(abs(x)-w,p.y-y0),.085*(1.-D*.6)*smoothstep(-.55,.35,p.y-sh));}
 // the great fish
 {vec2 w=vec2(mix(1.25,.155,A),mix(-.30,-.165,A)+.012*sin(uT*.5));vec2 q=(p-w-uPar*vec2(.012,.006))*rot(mix(-.20,-.06,A)+.02*sin(uT*.5));q.y-=.030*sin(q.x*5.-uT*1.1)*smoothstep(-.05,.40,q.x);
  float u=(q.x+.30)/.72;float b=.150*sqrt(max(u*(2.-u*1.0),0.))*mix(1.,0.,smoothstep(.22,1.05,u))*1.28;float body=max(abs(q.y-.022*smoothstep(.4,1.,u))-b-.004,max(-u,u-1.)*.72);body=min(body,length((q-vec2(-.13,0.))*vec2(1.,1.12))-.168);
  vec2 t=q-vec2(.41,.024);float fl=min(el((t-vec2(.045,.050))*rot(-.85),vec2(.085,.030)),el((t-vec2(.045,-.040))*rot(.85),vec2(.085,.030)));float W=min(body,fl);
  puta(c,hx(0x12204f),(W-.0)*1.,0.);c*=1.-.16*exp(-max(W,0.)*22.);put(c,hx(0x1c2b66),W);float be=max(W,q.y+.030-.055*smoothstep(-.32,.25,q.x)*1.0+.0);put(c,hx(0xc5daff),max(be,q.x-.20));for(int i=0;i<5;i++){float f=float(i);puta(c,hx(0x7f9fe0),max(max(abs(q.y+.055+f*.022-.05*smoothstep(-.32,.25,q.x))-.0022,q.x-.13+f*.02),max(be,-.27-q.x)),1.);}
  put(c,hx(0xffffff),length(q-vec2(-.205,.030))-.0165);put(c,hx(0x12183a),length(q-vec2(-.209,.030))-.0095);put(c,hx(0x32479a),el((q-vec2(-.02,-.105))*rot(.55+.12*sin(uT*.9)),vec2(.085,.030)));}
 // the man
 {vec2 b=vec2(-.225,.090-.045*D+.012*sin(uT*.6));for(int i=0;i<3;i++){float f=float(i);float r=.085+f*.050+.006*sin(uT*.9-f);puta(c,hx(0xffd166),length(p-b)-r,PR*(.34-.09*f));}vec2 q=(p-b)*rot(.35+.10*sin(uT*.5))/.088;float leg=.12*sin(uT*1.6);vec3 sk=hx(0xf0c19a);put(c,sk,cap(q,vec2(.12,.30),vec2(.42,.66),.055));put(c,sk,cap(q,vec2(-.12,.30),vec2(-.40,.58),.055));put(c,sk,cap(q,vec2(.07,-.20),vec2(.14+leg,-.62),.055));put(c,sk,cap(q,vec2(-.07,-.20),vec2(-.16-leg,-.60),.055));put(c,hx(0xef6a4e),bx(q-vec2(0.,.06),vec2(.17,.32),.13));put(c,sk,length(q-vec2(0.,.55))-.15);put(c,hx(0x3a241c),max(length(q-vec2(0.,.58))-.165,-(q.y-.58)));}
 for(int i=0;i<14;i++){float f=float(i);float t=fract(uT*.055+h1(f));vec2 bp=vec2((h1(f*2.3)-.5)*1.1+.02*sin(uT*.7+f*3.),-.75+t*(1.15+sh));if(i<5)bp=vec2(-.21+.03*sin(f*2.+uT*.6),.16+t*.36);float r=(.006+.013*h1(f*5.))*(i<5?.7:1.);float a=(1.-smoothstep(.85,1.,t))*step(bp.y,y0-.02);puta(c,hx(0xffffff),abs(length(p-bp)-r)-.0016,.85*a);puta(c,hx(0xffffff),length(p-bp-r*vec2(-.3,.3))-r*.22,.9*a);}
 return c;}`,
    LUK2: `float hl(float x,float f){return -.055-f*.088+(.030+.006*f)*sin(x*(3.4+f*.5)+f*1.9+1.)+.012*sin(x*(8.-f)+f*2.);}
void angel(inout vec3 c,vec2 p,float s,float a,float t){p/=s;float fl=.10*sin(uT*2.+t);for(int k=-1;k<=1;k+=2){vec2 q=p;q.x*=float(k);q-=vec2(.08,.16);q=q*rot(.62+fl);float d=max(length(q-vec2(.30,-.02))-.34,-(q.y+.02));puta(c,hx(0xfff1c9),d*s,a);}puta(c,hx(0xffffff),tri(p-vec2(0.,-.62),.30,1.02)*s,a);puta(c,hx(0xf0c19a),(length(p-vec2(0.,.50))-.15)*s,a);puta(c,hx(0xffd166),(abs(length((p-vec2(0.,.74))*vec2(1.,2.4))-.17)-.045)*s*.7,a);}
void man2(inout vec3 c,vec2 q,vec3 k,float st){if(st>.5)put(c,hx(0xe0a766),cap(q,vec2(.27,0.),vec2(.27,1.0),.020));put(c,k,bx(q-vec2(0.,.33),vec2(.18,.35),.15));put(c,hx(0xf0c19a),length(q-vec2(0.,.83))-.14);put(c,hx(0xffffff),max(length(q-vec2(0.,.85))-.155,-(q.y-.86+.2*abs(q.x))));}
vec3 scene(vec2 p){float G=uK.x,H=uK.y;vec2 s=vec2(.03,.24)-uPar*.004;vec3 c=mix(hx(0x6d62c4),hx(0x1f2457),smoothstep(-.10,.62,p.y));c=mix(c,mix(hx(0xffc58f),hx(0x5a48b0),smoothstep(-.05,.75,p.y)),G*.55);
 puta(c,hx(0xffffff),dots(p,12.,.70,.062),.95);puta(c,hx(0xbfc4ff),dots(p+.37,19.,.76,.07),.7);float d=length(p-s);
 for(int i=0;i<4;i++){float f=float(i);float R=(.10+f*.105)*(1.+G*.9)+.008*sin(uT*.8-f*.9);puta(c,hx(0xffe3a0),d-R,(.10+.16*G)*(1.-f*.16));}
 {vec2 q=p-s;float w=.012+max(-q.y,0.)*.115;puta(c,hx(0xffefc2),max(abs(q.x)-w,q.y),.20+.14*G);}
 for(int i=0;i<11;i++){float f=float(i);bool in_=i<5;float n=in_?5.:6.;float k=in_?f:f-5.;float an=((k+.5)/n-.5)*(in_?2.75:2.5);float R=in_?.200:.310;float on=smoothstep(0.,1.,H*2.4-(in_?0.:.7)-h1(f)*.6);vec2 ap=s+vec2(sin(an)*R*1.12,cos(an)*R*.80-.045+.008*sin(uT*.9+f));if(on>.01)angel(c,p-ap,(in_?.062:.056)*on,on,f);}
 float tw=1.+.05*sin(uT*1.7);put(c,hx(0xffc23d),star4(p-s,.165*tw,.024));{vec2 q=(p-s)*rot(.7854);put(c,hx(0xffd97a),star4(q,.085*tw,.022));}put(c,hx(0xffffff),d-.026);
 float rr=(1.-uPulse)*1.5;puta(c,hx(0xffffff),abs(d-rr)-.035*uPulse,uPulse*.65*step(.01,G));
 for(int i=0;i<6;i++){float f=float(i);float x=p.x+uPar.x*(.003+.005*f);float y=hl(x,f);vec3 k=i==0?hx(0x5a55b8):i==1?hx(0x46459f):i==2?hx(0x353886):i==3?hx(0x282e6e):i==4?hx(0x1f2559):hx(0x171c45);k=mix(k,k*1.25+hx(0x2a1a08),G*.55);
  if(i==1){for(int j=0;j<15;j++){float jf=float(j);float tx=(jf-7.)*.058+.012*h1(jf);float hh=.030+.050*h1(jf*3.1)*smoothstep(.55,.1,abs(tx-.03));float w=.019+.010*h1(jf*1.7);if(abs(tx-.03)<.055)hh=.0;if(hh<.005)continue;vec2 q=p-vec2(tx,hl(tx,1.)-.012);vec3 b=j%3==0?hx(0xf6d9b6):j%3==1?hx(0xe2b38f):hx(0xfbeed8);b=mix(b*vec3(.62,.60,.86),b,G*.7+.15);if(h1(jf*9.)>.62)put(c,b*.93,max(length(q-vec2(0.,hh))-w*.82,-(q.y-hh)));put(c,b,bx(q-vec2(0.,hh*.5),vec2(w,hh*.5+.004),.002));for(int m=0;m<2;m++){vec2 v=q-vec2(-.008+.016*float(m),hh*.62);if(h1(jf*5.+float(m))>.35&&hh>.04)put(c,hx(0xffc23d),bx(v,vec2(.0034,.0062),.0032));}}
   vec2 q=p-vec2(.03,hl(.03,1.)-.012);puta(c,hx(0xffe3a0),length(q-vec2(0.,.03))-.085,.30*uK.z);put(c,hx(0xb5703c),max(tri(q-vec2(0.,.050),.062,.045),-(q.y-.050)));put(c,hx(0x8a4f27),bx(q-vec2(0.,.026),vec2(.044,.028),.002));put(c,hx(0xffe08a),bx(q-vec2(0.,.020),vec2(.027,.022),.004));put(c,hx(0x3f72e8),bx(q-vec2(-.015,.011),vec2(.0055,.012),.005));put(c,hx(0xf0c19a),length(q-vec2(-.015,.027))-.0045);put(c,hx(0x7b3f98),bx(q-vec2(.015,.012),vec2(.0055,.013),.005));put(c,hx(0xf0c19a),length(q-vec2(.015,.029))-.0045);put(c,hx(0xffffff),el(q-vec2(0.,.007),vec2(.0075,.0042)));}
  layer(c,p,y,k);
  if(i==3||i==4){for(int j=0;j<6;j++){float jf=float(j);float tx=-.66+jf*.25+.06*h1(jf*3.+f);if(i==4&&tx>-.27&&tx<.20)continue;vec2 q=(p-vec2(tx,hl(tx,f)-.030-.030*h1(jf+f)))/(.050+.012*(f-3.));if(h1(jf*4.+f)>.5)q.x=-q.x;sheep(c,q,mix(hx(0xc9cdf5),hx(0xffffff),.35+.65*G),hx(0x12163a));}}
  if(i==4){float w=uK.w;vec2 fp=vec2(-.045,hl(-.045,4.)-.030);puta(c,hx(0xffb63d),length(p-fp-vec2(0.,.02))-.100-.004*sin(uT*5.),.16*w);puta(c,hx(0xffb63d),length(p-fp-vec2(0.,.02))-.062-.004*sin(uT*6.),.22*w);
   man2(c,(p-vec2(-.175,hl(-.175,4.)-.034))/.118,hx(0xef6a4e),1.);man2(c,(p-vec2(-.112,hl(-.112,4.)-.044))/.090,hx(0x1fa583),0.);man2(c,(p-vec2(.055,hl(.055,4.)-.042))*vec2(-1.,1.)/.112,hx(0xf79ab4),0.);man2(c,(p-vec2(.130,hl(.130,4.)-.030))/.124,hx(0x3f72e8),1.);
   if(w>.01){vec2 q=(p-fp)/vec2(1.+.08*sin(uT*7.),1.+.12*sin(uT*5.3))/w;put(c,hx(0x7a4a24),cap(q,vec2(-.026,-.004),vec2(.026,.004),.0055));put(c,hx(0x8f5a2e),cap(q,vec2(-.026,.004),vec2(.026,-.004),.0055));float dd=min(length(q-vec2(0.,.017))-.017,tri(q-vec2(0.,.022),.0155,.044));put(c,hx(0xf2553d),dd);put(c,hx(0xffc23d),min(length(q-vec2(0.,.013))-.0095,tri(q-vec2(0.,.015),.0088,.024)));}}}
 return c;}`,
    JHN1: `vec3 scene(vec2 p){float L=uK.x;vec2 s=vec2(0.,.13)-uPar*.006;float d=length(p-s);float a=atan(p.y-s.y,p.x-s.x);vec3 c=mix(hx(0x1b1f3b),hx(0x101327),smoothstep(0.,1.1,d));puta(c,hx(0xaeb4ff),dots(p,13.,.80,.06),.8);
 vec3 k[8];k[0]=hx(0x3a3f8f);k[1]=hx(0x6a54c8);k[2]=hx(0xb163c9);k[3]=hx(0xef6a86);k[4]=hx(0xff8f63);k[5]=hx(0xffb63d);k[6]=hx(0xffdf8a);k[7]=hx(0xffffff);
 float R=mix(.055,1.75,L*L);for(int i=0;i<8;i++){float f=float(i);float r=R*(1.-f*.118)*(1.+.012*sin(uT*.8+f*.8))+.009*(1.-f*.12)*sin(a*(3.+mod(f,3.))+uT*(.35+.06*f)*(mod(f,2.)*2.-1.))*min(1.,R*4.);c*=1.-.06*exp(-max(d-r,0.)*20.);put(c,k[i],d-r);}
 float rr=(1.-uPulse)*1.7;puta(c,hx(0xffffff),abs(d-rr)-.035*uPulse,uPulse*.7);
 float y1=-.235+.020*sin(p.x*3.4+.5),y2=-.315+.028*sin(p.x*2.7+2.4);layer(c,p,y1,mix(hx(0x262b57),hx(0x5a55b8),L));layer(c,p,y2,mix(hx(0x181c3c),hx(0x353886),L));
 vec2 b=vec2(0.,-.300);{vec2 q=p-b;float sl=max(-q.y,0.);puta(c,hx(0x0c0f26),max(abs(q.x)-.016-sl*.12,max(q.y,-q.y-.75)),.35*smoothstep(.05,.5,L));}
 {vec2 q=(p-b)/.150;put(c,mix(hx(0x4d5596),hx(0xffffff),smoothstep(.05,.5,L)),bx(q-vec2(0.,.33),vec2(.17,.36),.15));put(c,hx(0xf0c19a),length(q-vec2(0.,.86))-.145);put(c,hx(0x3a241c),length(q-vec2(0.,.87))-.155);}
 for(int i=0;i<12;i++){float f=float(i);float t=fract(uT*.035+h1(f*2.));vec2 e=vec2((h1(f*3.3)-.5)*1.1+.03*sin(uT*.5+f*2.),-.34+t*.95);puta(c,hx(0xffe9a8),length(p-e)-(.0035+.0045*h1(f)),sin(t*3.14)*(.35+.65*L));}
 return c;}`
  };
  const LIST = [
    { id: 'GEN1', b: 0, ch: 1, name: { de: 'Es werde Licht', en: 'Let there be light' }, de: [[1, 1, 5]], en: [[1, 1, 5]], rest: [1, .55, 0, .0], k: [[0, 0, 0, .0], [0, 0, 0, 1], [1, .35, 0, .25], [1, .75, 0, 0], [1, .10, 1, 0]], flash: 2, sound: { hz: 420, q: .5, g: .20, lfo: .11, chord: [55, 110, 164.8, 220, 277.2] } },
    { id: 'EXO14', b: 1, ch: 14, name: { de: 'Der Weg durchs Meer', en: 'The way through the sea' }, de: [[14, 19, 22]], en: [[14, 19, 22]], rest: [1, .5, 1, 1], k: [[0, .4, 0, .35], [0, 1, 0, .8], [.22, 1, 0, .9], [1, .6, 1, 1]], last: { 2: [1, 1, 0, 1] }, flash: 2, sound: { hz: 260, q: .4, g: .34, lfo: .17, chord: [49, 98, 146.8, 196, 233.1] } },
    { id: 'PSA23', b: 18, ch: 23, name: { de: 'Der gute Hirte', en: 'The good shepherd' }, de: [[23, 1, 6]], en: [[23, 1, 6]], rest: [1, 0, 0, 0], k: [[1, 0, 0, 0], [1, 0, 0, 0], [1, 0, .1, 0], [1, 1, 0, 0], [1, 0, .35, 0], [1, 0, .85, 0]], sound: { hz: 900, q: .5, g: .07, lfo: .07, chord: [65.4, 130.8, 196, 261.6, 329.6] } },
    { id: 'JON2', b: 31, ch: 2, name: { de: 'In der Tiefe', en: 'In the deep' }, de: [[2, 1, 6]], en: [[1, 17, 17], [2, 1, 5]], rest: [.9, .25, .5, 0], k: [[.55, .1, 0, 0], [1, .2, .35, 0], [1, .3, .8, 0], [.95, .6, .5, 0], [.9, .8, .4, 0], [.95, 1, 1, 0]], sound: { hz: 130, q: .3, g: .5, lfo: .06, chord: [41.2, 82.4, 123.5, 164.8, 196] } },
    { id: 'LUK2', b: 41, ch: 2, name: { de: 'Die Nacht von Bethlehem', en: 'The night of Bethlehem' }, de: [[2, 7, 14]], en: [[2, 7, 14]], rest: [.04, 0, 1, 1], k: [[0, 0, 1, .6], [0, 0, .7, 1], [1, 0, .7, .8], [.85, 0, .8, .8], [.7, 0, 1.3, .8], [.55, 0, 1.5, .8], [.34, 1, 1, .7], [.46, 1, 1.3, .6]], flash: 2, flash2: 6, sound: { hz: 520, q: .5, g: .06, lfo: .05, chord: [58.3, 116.5, 174.6, 233.1, 293.7, 349.2] } },
    { id: 'JHN1', b: 42, ch: 1, name: { de: 'Das Licht in der Finsternis', en: 'Light in the darkness' }, de: [[1, 1, 5]], en: [[1, 1, 5]], rest: [.62, 1, 1, 0], k: [[.10, 1, 0, 0], [.24, 1, 0, 0], [.5, 1, 0, 0], [.62, 1, 1, 0], [.80, 1, 1, 1]], flash: 4, sound: { hz: 300, q: .4, g: .06, lfo: .04, chord: [51.9, 103.8, 155.6, 207.7, 261.6, 311.1] } }];
  const ink = { EXO14: '#4a2a10' };
  return { LIST, ink, src: id => HEAD + SRC[id], by: id => LIST.find(m => m.id === id), at: (code, ch) => LIST.find(m => CODES[m.b] === code && m.ch === ch) };
})();
