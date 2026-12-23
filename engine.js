function SnowEngine(canvas,options){


const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec4 pos;
layout(location=1) in vec4 col;
layout(location=2) in vec4 seed;
uniform float t,scale,drag,aspect;
uniform int kind;
uniform vec4 cam,shot;
out vec3 energy;
out float style;
const float tau=6.28318531, topY=.266, hit=.38, hit2=1.24, arrival=4.59;
float cut(float v){return clamp(v,0.,1.);}
float sq(float x){return x*x;}
float ease(float a,float b,float x){return smoothstep(a,b,x);}
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float zoom(){return 1.+.08*exp(-.43*max(0.,t-4.6))+.016*sin((t-6.3)*.62);}
float magnify(float depth){return (1./.215)/max(.29,cam.z-depth);}
vec3 position30;
vec2 project(vec3 p){position30=p;
  if(cam.w>0.)return vec2(0.,.88888889)+(p.xy-cam.xy+vec2(0.,p.z*.036))*magnify(p.z);
  return vec2(0.,.833)+(p.xy-vec2(0.,.833)+vec2(0.,p.z*.036))*zoom()/(1.-p.z*.215);}
vec3 spiral(float u,float offset){
  float b=1.-u;
  float a=1.04+tau*(3.28*u+1.97*u*u)+offset;
  float d=(.422*pow(b,1.235)+.009)*ease(0.,.066,b);
  return vec3(d*cos(a),mix(1.162,topY,u)+.098*d*sin(a),d*sin(a));
}
vec3 fly(float ts){
  if(ts<hit){
    float u=(ts+.566)/.946;
    return vec3(-.607+.497*u+.024*sin(3.141593*u),1.043-.463*4.*u*(1.-u),.18*(1.-u));
  }
  if(ts<hit2){
    float f=(ts-hit)/(hit2-hit);
    vec3 s=mix(vec3(-.11,1.043,0.),spiral(0.,0.),f);
    s.y-=.412*4.*f*(1.-f);
    s.x+=.037*sin(f*3.14159265);
    return s;
  }
  float u=cut((ts-hit2)/(arrival-hit2));
  return spiral(u*(.56+.44*u),0.);
}
// World space is measured in pixels in the neutral plane. +z is toward the starting eye.
vec2 turnP(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
float ramp30(float a,float b){float u=clamp((t-a)/(b-a),0.,1.);return u*u*(3.-2.*u);}
const float lens30=1410.;
const vec2 pivot30=vec2(960.,502.);
// One continuous orbit with ease-in and no return or side-to-side pan.
float azimuth(){
  return drag;
}
float altitude(){
  return radians(3.55*ramp30(4.98,7.41)-6.1*ramp30(7.41,13.68));
}
float bank30(){
  return radians(2.1*ramp30(5.11,8.8)-2.1*ramp30(8.8,13.98));
}
float cameraRadius(){
  return lens30*(1.-.039*ramp30(5.36,7.93)+.066*ramp30(7.93,10.49)-.049*ramp30(10.49,14.2));
}
vec2 opticalCenter(){
  return pivot30+vec2(-318.*ramp30(5.26,8.83),13.*ramp30(5.37,7.77)+4.*sin(.74*t)*ramp30(8.,11.));
}
vec3 cameraFrame(vec3 world){
    vec3 rel=world-vec3(pivot30,0.);
    rel.xz=turnP(rel.xz,azimuth());
    rel.yz=turnP(rel.yz,altitude());
    rel.xy=turnP(rel.xy,bank30());
    return rel;
}
vec3 toScreen(vec3 world){
    vec3 v=cameraFrame(world);
    float f=lens30/max(370.,cameraRadius()-v.z);
    return vec3(opticalCenter()+f*v.xy,f);
}
// Inverse ray direction for the distant environment, independent of the tree's own spin.
vec2 horizon30(vec2 position){
    vec3 ray=vec3(turnP(position-opticalCenter(),-bank30()),-lens30);
    ray.yz=turnP(ray.yz,-altitude());
    ray.xz=turnP(ray.xz,-azimuth());
    float longitude=atan(ray.x,-ray.z);
    longitude-=6.2831853*floor((longitude+azimuth()+3.14159265)/6.2831853);
    float latitude=atan(ray.y,length(ray.xz));
    vec2 neutral=position-pivot30;
    vec2 offset=vec2(longitude-atan(neutral.x,lens30),latitude-atan(neutral.y,length(vec2(neutral.x,lens30))));
    return position+vec2(1030.,1090.)*offset;
}
float treeTurn(){
    float u=max(t-5.9,0.);
    return .094*sin(.79*u)-.018*sin(.35*u);
}

// Four staggered levels. Coordinates of each eyelet are relative to the trunk.
// Each nominal tilt is specified in the tree's local frame, never in camera space.
const float arrangement=-.804;
int slot31(int j,float k){return 2*j+(k>0.?1:0);}
vec3 branchRoot(int n){
  if(n==0)return vec3(-72.,183.,46.);
  if(n==1)return vec3(82.,241.,36.);
  if(n==2)return vec3(-133.,335.,95.);
  if(n==3)return vec3(157.,387.,109.);
  if(n==4)return vec3(-189.,495.,134.);
  if(n==5)return vec3(229.,593.,86.);
  return vec3(-3.,621.,233.);
}
float beat(int j,float k){
  int n=slot31(j,k);
  const float birth[7]=float[7](5.17,5.63,6.04,6.47,6.84,7.13,7.48);
  return birth[n];
}
bool globe(int j,float k){return (j==1&&k<0.)||(j==0&&k>0.);}
float radiusScale(int j,float k){
  const float rad[7]=float[7](.300,.298,.36,.421,.386,.383,.332);
  return rad[slot31(j,k)];
}
float halfH(int j,float k){return (globe(j,k)?173.:164.)*radiusScale(j,k);}
float hang(int j,float k){
  const float lengths[7]=float[7](40.,30.,39.,52.,46.,40.,48.);
  return lengths[slot31(j,k)];
}
float phase(int j,float k){return float(j)*1.72+k*1.04;}
float swing(int j,float k){
  float u=max(t-beat(j,k)-.42,0.);
  float ph=phase(j,k);
  return k*.198*sin((4.98-.31*float(j))*u)*exp(-1.1*u)+.073*sin(t*(2.46-.285*float(j))+ph)+.023*cos(4.*t+ph);
}
float yaw30(int j,float k){
  const float angles[7]=float[7](12.,-11.,2.,-26.,4.,-39.,2.);
  float worldAngle=arrangement+azimuth()+treeTurn();
  float limit=globe(j,k)?.24:.62;
  return -azimuth()+limit*sin(worldAngle+radians(angles[slot31(j,k)])*1.47)+.141*sin(1.71*t+phase(j,k));
}
float tilt31(int j,float k){
  return .12*sin(1.39*t+phase(j,k))-.071*k;
}
vec3 hook30(int j,float k){
  vec3 anchor=branchRoot(slot31(j,k));
  float ph=phase(j,k),u=max(0.,t-beat(j,k)-.48);
  float load=smoothstep(.0,.55,u)*(7.+3.*sin(5.*u)*exp(-1.2*u));
  vec2 arm=turnP(anchor.xz,arrangement+treeTurn());
  return vec3(960.+arm.x+2.1*sin(1.28*t+ph),anchor.y+2.*cos(t*1.67+ph)+load,arm.y);
}
vec3 localToWorld(vec3 p,float twist,float tilt,float roll){
  p.yz=turnP(p.yz,tilt);
  p.xz=turnP(p.xz,twist);
  p.xy=turnP(p.xy,roll);
  return p;
}
vec3 charm30(int j,float k){
  float swingAngle=swing(j,k);
  vec3 suspension=vec3(turnP(vec2(0.,hang(j,k)),swingAngle),0.);
  vec3 arm=vec3(0.,halfH(j,k),0.);
  if(globe(j,k))arm.xy=turnP(arm.xy,swingAngle);
  else arm=localToWorld(arm,yaw30(j,k),tilt31(j,k),swingAngle);
  return hook30(j,k)+suspension+arm;
}
// Mask the trees and stars through the silhouette. The frame uses its own tangents.
float shadeAt(vec2 xy){
  if(t<5.81||abs(xy.x-opticalCenter().x)>478.||xy.y<104.||xy.y>976.)return 1.;
  float dim=1.;
  for(int i=0;i<7;i++){
      int j=i/2;
      float k=(i%2==0)?-1.:1.;
      float u=t-beat(j,k);
      if(u<.69)continue;
      if(abs(xy.y-(branchRoot(i).y+99.))>221.)continue;
      vec3 o=charm30(j,k),c=toScreen(o);
      vec2 v=xy-c.xy;
      if(abs(v.x)>151.||abs(v.y)>161.)continue;
      float d;
      if(globe(j,k)){
         d=length(v)/(radiusScale(j,k)*c.z)-175.;
      }else{
         float rot=swing(j,k),dy=yaw30(j,k),pitch=tilt31(j,k);
         vec3 a=localToWorld(vec3(1.,0.,0.),dy,pitch,rot);
         vec3 b=localToWorld(vec3(0.,1.,0.),dy,pitch,rot);
         mat2 basis=mat2(toScreen(o+a*20.).xy-c.xy,toScreen(o+b*20.).xy-c.xy);
         if(abs(determinant(basis))<2.)continue;
         vec2 q=inverse(basis)*v*20./radiusScale(j,k);
         d=max(abs(q.x)-142.,abs(q.y)-165.);
      }
      dim*=1.-(.49+.51*smoothstep(-155.,35.,cameraFrame(o).z))*(globe(j,k)?.94:.976)*(1.-smoothstep(-11.,24.,d))*smoothstep(.75,1.22,u);
  }
  return dim;
}

void main(){
  vec3 p=pos.xyz;
  float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
  float size=pos.w, lum=col.x, tone=col.y, aux=col.z, id=col.w;
  vec2 xy=vec2(0.);
  float angle=(min(t,5.90)-5.3)*.247+treeTurn();
  style=0.;
  float push=max(0.,magnify(0.)-zoom())*cam.w;
  float close=shot.x;
  // The same branch positions provide a faint silver leading edge in the tracking shot.
  if(kind==10){
    float level=cut((1.184-p.y)/.918);
    float reached=shot.w-level;
    float thick=ease(-.105,.05,reached);
    float rim=exp(-sq((reached-.045)/.067));
    float h=cut(p.y-.325);
    float wake=ease(1.24,1.65,t)*(1.-ease(4.68+1.23*h,5.14+1.23*h,t));
    p.xz*=spin(-angle-.022*sin(16.*h+t));
    p.y+=.0011*sin(t*1.6+14.*p.x+19.*p.z);
    float front=ease(-.16,.24,p.z);
    xy=project(p);
    size*=(1.48+.31*front)*sqrt(max(1.,magnify(p.z)));
    lum*=wake*thick*(.465+.545*rim)*(.52+.69*front)*(.85+.36*sin(43.*p.y+17.*p.x+t));
  }
  if(kind<=1){
    float h=cut((p.y-.325));
    float delay=4.82+1.26*h+.19*a+.15*aux;
    float birth=ease(delay-.38,delay+.32,t);
    float q=1.-birth;
    float tremor=.0011*sin(t*1.6+14.*p.x+19.*p.z);
    p.y+=tremor+q*(.092*b-.04);
    p.xz*=spin(-angle-1.8*q-.022*sin(16.*h+t));
    p.xz+=q*vec2(b-.5,c-.5)*.51;
    float front=ease(-.095,.22,p.z/(.55+h));
    float pulse=.5+.5*sin(t*(1.6+2.6*d)+a*51.);
    lum*=birth*(.33+.74*front)*(.89+sq(sq(q))*6.);
    if(kind==0){
      float light=ease(-.5,.6,sin(7.*p.x+13.*p.z+43.*h-t*.83));
      lum*=.67+.42*light+.83*sq(pulse);
      lum*=1.52;
      size*=1.07+.21*front;
      float band=exp(-sq((t-(5.04+h*1.34))/.134));
      lum*=(1.+band*2.4)*(.92+.42*(1.-h));
    }else{
      float glint=pow(pulse,16.);
      lum*=ease(5.4,6.54,t)*(.41+.59*pulse+glint*1.52);
      size*=(.75+front*.38+glint*.45)*3.1;
      style=1.;
      tone=mix(.23,1.,c);
    }
    xy=project(p);
    size*=1.+.23*push;
  }
  if(kind==2){
    float u=p.x;
    float age=t-(hit2+((sqrt(.3136+1.76*u)-.56)/.88)*(arrival-hit2));
    float flow=ease(4.76+(1.-u)*1.1,5.2+(1.-u)*1.1,t);
    float turn=angle*ease(4.6,6.8,t)+.06*sin(t*.86)*flow;
    vec3 s=spiral(u,turn);
    s.xy+=p.yz;
    xy=project(s);
    float front=ease(-.09,.19,s.z);
    float peak=exp(-sq((t-(5.+1.18*(1.-u)))/.27));
    lum*=(.12*exp(-max(age,0.)*.72)+flow*(.58+peak*1.8)*(.44+front*.7))*
      ease(-.015,.05,age)*(1.-ease(.963,1.,u))*(.91+.29*sin(13.*u+3.*t));
    lum*=2.33; size*=(1.24+.18*front);
    tone*=.72;
    if(t<5.4){size*=1.+.33*push;lum*=1.+.61*push;}
  }
  if(kind==3){
    float z=p.z;
    float airflow=t*.011+.042*sin(1.6+.5*t+a*12.);
    float scroll=.06*ease(1.24,4.65,t);
    xy=vec2((fract(p.x+(airflow*(.25+z)+scroll)*(1.21/3.37))-.5)*3.37,
      2.1*fract(p.y+t*(.003+.036*z)+scroll*(.6+z))-.15);
    if(cam.w>0.){
      xy.y=mod(xy.y+.15+(.84-cam.y)*(.21+.74*z)+.21*(shot.y-.732),2.1)-.15;
      xy.x=mod(xy.x+1.685-cam.x*(.22+.71*z),3.37)-1.685;
      size*=1.+z*(.29*push+.89*close);
      lum/=1.+z*(.48*push+1.36*close);
    }
    float shine=.5+.5*cos(b*76.+t*(1.1+c*1.2));
    lum*=(.36+shine*.87)*(.93+.62*ease(4.55,6.2,t));
    size*=1.48;
    lum*=1.18;
    lum*=.85+.4*z;
    if(id>.5)style=2.;
  }
  if(kind==4){
    vec3 center=fly(t);
    float v=ease(1.24,2.18,t)*(1.-ease(4.04,4.69,t));
    float burst=exp(-sq((t-arrival)/.159));
    float spread=(.071+.019*center.z-.051*v-.014*ease(4.62,5.52,t))*(1.+.28*burst);
    float theta=1.33+1.92*min(t,4.6)+.22*max(t-4.6,0.)+.2*sin(t*.65);
    p.xy*=spin(theta);
    p.xz*=spin(.45*sin(t*5.)*(1.-ease(4.,5.,t))+.14*sin(t));
    float focus=1.+.315*push+1.40*close;
    spread*=focus;
    xy=project(center)+spread*p.xy;
    lum*=.96+burst*4.+.22*sin(2.82*t+aux*2.);
    size*=1.24-.59*v;
    size*=1.+.205*push+1.04*close;
    lum*=1.+.104*push+.58*close;
    if(id<.5)lum*=1.54;
    if(id>.5)style=1.;
    if(id>1.5) {
      size=(235.+125.*burst)*(1.-.56*v)*(1.+.128*push+.53*close);
      lum*=.95+burst*.4;
      style=3.;
    }
  }
  if(kind==5){
    float age=p.x*1.184;
    float ts=t-age;
    vec3 s=fly(ts);
    float v=ease(1.34,2.27,ts);
    float width=(.004+age*.024)*(1.-.51*v);
    vec2 delta=p.yz*width;
    if(id>.5)delta=vec2(sin(ts*10.),cos(ts*10.))*p.y*(.001+.01*(1.-v))*sin(age*5.);
    delta*=1.+.42*push+.53*close;
    size*=1.+.34*push+.52*close;
    xy=project(s)+delta+vec2(0.,age*age*.044*(1.-v));
    if(ts>arrival || ts<-.5)lum=0.;
    lum*=pow(1.-p.x,2.16)*(.45+.85*sq(sin(t*6.+a*55.)))*(1.-.13*v);
    size*=(1.-.31*v)*(1.04+.56*(1.-p.x));
    lum*=1.78;
  }
  if(kind==6){
    float start=p.z>.5?hit2:hit, age=max(0.,t-start);
    vec2 center=project(fly(start));
    float duration=1.74,life=age/duration;
    float rad=(.012+.31*(1.-exp(-age*1.74)))*(1.+.68*push);
    size*=1.+.27*push;
    float tilt=p.z>.5?.109:-.124;
    float fade=(1.-ease(.03,1.,life))*step(start,t);
    center.x+=age*(p.z>.5?.026:-.125);
    center.y-=age*.042;
    if(id<.5){
      float w=rad*(1.-aux*.162)+.0025*(a-.5)+.0017*sin(11.*p.x+age*13.+p.y*3.);
      xy=center+spin(tilt)*p.xy*vec2(w,.242*w);
      lum*=fade*(.33+.88*exp(-age*2.5))*(1.-.265*aux);
      size*=1.+1.3*exp(-age*5.);
    }else{
      float k=cut(age/(.34+.83*c));
      float drop=(.012+.12*b)*4.*k*(1.-k);
      xy=center+spin(tilt)*p.xy*vec2(1.,.235)*rad*(.08+a*.87)-vec2(0.,drop);
      lum*=fade*(.58+sq(sin(t*7.+d*92.)))*(1.-.69*k);
      size*=1.43-.43*k;
    }
  }
  if(kind==7){
    float age=t-arrival;
    float x=max(0.,age+.045-.04*d);
    float rad=(1.-exp(-x*1.25))*(.88+.66*b);
    if(aux<.5){
      rad=(1.-exp(-x*1.5))*(1.13+.154*b);
      p.y+=.12+.21*p.z+.025*sin(9.*p.x+7.*p.z);
    }
    vec3 q=p*rad;
    q.y+=topY+.25*x+.07*x*x;
    xy=project(q);
    size*=1.+.15*push;
    lum*=ease(-.07,.025,age)*(1.-ease(.025,1.38+.61*c,x))*(.7+.62*sq(sin(5.*t+c*25.)));
    if(aux<.5)lum*=1.-ease(.05,.62,x);
    size*=1.17-.54*cut(x);
  }
  if(kind==8){
    vec2 s=spin(t*.264)*p.xy;
    xy=vec2(s.x*.266,1.369+s.y*.031+sin(45.*s.x+t)*.002);
    position30=vec3(xy,0.);
    if(cam.w>0.)xy=project(vec3(xy,0.));
    lum*=ease(5.32,6.24,t)*(.6+.35*sin(c*31.+t*3.))*(1.-length(s)*.86);
  }
  if(kind==9){
    xy=p.xy;
    float age=t-(6.85+p.z*3.00);
    float f=exp(-sq(age/.066));
    float scatter=(1.-ease(-.05,.3,age));
    xy+=scatter*vec2(a-.5,b-.5)*.024;
    lum*=ease(-.053,.029,age)*(1.24+f*1.7+.18*sin(6.*t+a*30.));
    if(id>.5){style=1.;lum*=f;size*=.94;}
  }
  float u30=smoothstep(4.66,6.24,t);
  if(u30>0.&&(kind<=2||kind==4||kind==5||kind==7||kind==8||kind==10)){
    vec3 world=vec3(960.,607.5*.833,0.)+(position30-vec3(0.,.833,0.))*607.5*1.216;
    vec3 cs=toScreen(world);
    vec2 endPos=cs.xy;
    if(kind==4)endPos+=607.5*(xy-project(fly(t)))*cs.z;
    xy=mix(xy,(endPos-vec2(960.,0.))/607.5,u30);
    if(kind<=1||kind==10){
       size*=mix(1.,1.10*cs.z,u30);
       lum*=1.-.06*u30;
    }
    if(kind==2)size*=mix(1.,cs.z,u30);
  }
  if(kind==9){
    xy=(xy-vec2(.001,1.522))*1.39+vec2(.733,.723);
    size*=1.28;
  }

  if(kind==11){
    float q=max(t-4.8,0.),depth=p.z;
    float dx=q*(.026+.044*depth)+.027*sin(1.53*t+9.*a)+.012*cos(t*1.15+46.*d);
    float dy=q*(.062+.152*depth)*(.75+.50*b);
    xy=vec2((fract(p.x+dx*.33)-.5)*3.55,2.04*fract(p.y+dy*.5)-.1);
    float h=.72+.28*sin(3.2*t+31.*c);
    lum*=smoothstep(5.15,9.95,t)*(.45+.86*depth)*h;
    if(id>.5)style=2.;
    if(id>.5)lum*=.67;
    lum*=.5+.5*smoothstep(.32,.95,abs(xy.x));
    lum*=1.-.61*smoothstep(1.28,1.68,xy.y);
  }
  if(kind==12){
    float q=max(0.,t-5.1);
    float v=fract(p.x+q*(.043+.017*aux)+.0012*p.z);
    float dx=(v-.5)*3.94;
    float x=dx-azimuth()*.69;
    float angle=t*.41;
    float wave=.345+.17*cos(2.14*x-angle+.55)-.065*sin(x*3.75+.38*t);
    float ribbon=b<.58?0.:(b<.78?1.:-1.);
    float width=aux<.40?.165:(aux<.84?.59:1.38);
    float y=wave+width*(.042*p.z+.126*p.y)+.081*sin(x*2.44-.72*t+1.47*ribbon);
    vec2 flow=spin(.15*sin(.52*t-2.5))*vec2(dx,y-.35);
    xy=vec2(flow.x,flow.y+.35+altitude()*1.62);
    xy=spin(bank30())*(xy-vec2(0.,.83))+vec2(0.,.83);
    float pulse=.79+.48*sin(t*2.91+51.*a);
    float cloud=.36+.64*sq(cos(6.8*v+1.5*aux+.17*t));
    float spread=exp(-.98*abs(p.y)-.13*sq(p.z));
    lum*=smoothstep(5.56,9.75,t)*smoothstep(.17,.68,abs(xy.x+.523*ramp30(5.26,8.83)))*(1.-smoothstep(.66,.96,xy.y));
    float front=exp(-sq((x+1.86-mod(q*.73+1.64,3.72))/.17));
    lum*=1.-.86*smoothstep(.21,.48,xy.x)*smoothstep(.38,.58,xy.y);
    lum*=spread*pulse*cloud*(.94+.28*cos(x*10.3-1.2*t)+1.5*front);
    if(id>.5){style=1.;lum*=3.6;size*=1.72;}
    else {lum*=1.96;size*=1.86;}
  }
  if((kind==11||kind==3)&&t>5.){
     float z=p.z;
     float range30=kind==11?3.55:3.37;
     xy.x=mod(xy.x+azimuth()*(1.55-2.3*z)+range30*.5,range30)-range30*.5;
     xy.y+=altitude()*(1.45-2.*z);
     xy=spin(bank30())*(xy-vec2(0.,.83))+vec2(0.,.83);
  }
  if(t>5.8&&(kind<=3||kind==8||kind==10||kind==12))lum*=shadeAt(vec2(960.,0.)+607.5*xy);

  vec3 rgb=mix(vec3(.59,.836,1.),vec3(1.,.987,.974),tone);
  if(kind==9)rgb=mix(vec3(.18,.92,.55),vec3(.65,1.,.81),tone);
  energy=rgb*lum;
  gl_Position=lum>.0009?vec4(xy.x*2./aspect,1.-xy.y*1.125,0.,1.):vec4(2.,2.,0.,1.);
  gl_PointSize=max(1.,scale*size);
}
`;
const FRAG=`#version 300 es
precision highp float;
in vec3 energy;
in float style;
out vec4 outColor;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float d=dot(p,p);
  if(d>1.)discard;
  float g=max(0.,exp(-4.85*d)-.00783);
  if(style==1.){
    vec2 q=abs(p);
    g=exp(-d*49.)+.25*exp(-d*11.)+.31*exp(-min(q.x,q.y)*65.)*(1.-d);
  }else if(style==2.){
    g=.52*exp(-d*2.5)*smoothstep(.0,.5,1.-d);
  }else if(style==3.){
    vec2 q=abs(p);
    float spike=.56*exp(-q.x*119.-3.*q.y)+.35*exp(-q.y*172.-2.*q.x);
    g=(spike+1.8*exp(-d*96.)+.17*exp(-d*7.))*(1.-d);
  }
  outColor=vec4(energy*g,1.);
}
`;
const SKY=`#version 300 es
precision highp float;
uniform sampler2D mainImg,b0,b1,b2,b3,b4,mountains;
uniform float t,aspect,drag;
uniform vec4 cam,shot;
in vec2 uv;
out vec4 outColor;
float sq(float x){return x*x;}
float fall(float x){return exp(-sq(x));}
float hash(vec2 p){vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973)); k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float clouds(vec2 p){
  float a=0.,f=.49;
  for(int j=0;j<6;j++){a+=noise(p)*f;p=mat2(1.74,1.17,-1.17,1.74)*p+3.64;f*=.52;}
  return a;
}
vec3 stars(vec2 p,float freq,float density,float radius,float power){
  vec2 k=floor(p*freq);float a=hash(k+6.9);
  if(a>density)return vec3(0.);
  float b=hash(k+77.3),seed=hash(k-18.13);
  vec2 f=(fract(p*freq)-.19-vec2(b,seed)*.62);
  float jitter=.84+.16*cos(t*(1.3+1.7*seed)+b*63.);
  vec2 q=f/(radius*freq*(.53+.63*b));float d=dot(q,q);
  float bloom=exp(-d)+.083*exp(-d*.055);
  if(seed>.76&&power>.37)bloom+=.39*(exp(-abs(q.x)*4.-abs(q.y)*.48)+exp(-abs(q.y)*4.-abs(q.x)*.48));
  return mix(vec3(.57,.745,1.),vec3(1.,.964,.896),seed)*bloom*power*jitter*(.52+.84*b);
}
vec2 horizon30(vec2 p);
vec3 winter(vec2 p){
  vec2 s=horizon30(vec2(uv.x,1.-uv.y)*vec2(1920.,1080.))/vec2(1920.,1080.);
  float above=(shot.y-s.y)/shot.z;
  s.x=.5+(s.x-.5)/shot.z+cam.x*.075;
  p=vec2((s.x-.5)*aspect,(.732-above)*1.7777778);
  float side=abs(s.x-.5);
  float opening=smoothstep(3.82,5.72,t);
  vec3 air=vec3(.005,.013,.031)+vec3(.023,.059,.117)*fall((above-.2)/.29);
  air+=vec3(.078,.123,.174)*fall((above-.117)/.135);
  float fog=clouds(vec2(p.x*3.,above*8.)+vec2(.001*t,6.4));
  air+=vec3(.046,.068,.106)*fog*fall((above-.16)/.16);
  // Thin sweep of fine stars behind the upper snowfields.
  float dust=clouds(vec2(p.x*4.8,p.y*4.2)+3.7);
  float band=p.y-.36+.77*p.x+.12*(fog-.5);
  float veil=fall(band/.185)*dust;
  float fissures=clouds(19.*p+7.);
  air+=vec3(.064,.09,.151)*veil*(.16+1.85*fissures)*(.55+.45*fog);
  air+=vec3(.03,.04,.067)*dust*dust;
  vec2 coord=p+vec2(.00049,-.00009)*t;
  vec3 pin=stars(coord+12.,84.,.188,.00054,.355);
  pin+=stars(coord*1.01-5.,36.,.12,.00091,.62);
  pin+=stars(coord+31.,15.,.087,.00129,.812);
  pin+=stars(coord*.998+9.8,172.,.41,.00041,.26)*veil*1.68;
  air+=pin*(.87+.53*veil)*(1.-.87*shot.x);
  float extension=max(0.,side-.5);
  float dist=.83*extension+.006*sin(43.*extension);
  vec2 tc=vec2(1.-abs(1.-mod(clamp(s.x,0.,1.)-sign(s.x-.5)*dist,2.)),1.-above*(1.+(.33+.09*sin(71.*extension))*smoothstep(.003,.115,extension))/.32);
  float mountain=texture(mountains,tc).r;
  float mask=smoothstep(.004,.103,mountain);
  if(shot.x>.01){
    float blur=0.,coverage=0.;
    for(int i=0;i<18;i++){
      float phi=2.39996323*float(i);
      vec2 r=vec2(cos(phi),sin(phi))*sqrt((float(i)+.5)/18.);
      float m=texture(mountains,tc+vec2(.006,.033)*r*shot.x).r;
      float w=smoothstep(.004,.103,m);
      blur+=m*w;coverage+=w;
    }
    mountain=mix(mountain,blur/max(coverage,.0001),shot.x);
    mask=mix(mask,coverage/18.,shot.x);
  }
  float high=smoothstep(.019,.21,above);
  float screenCenter=abs(uv.x-.5+.1656*smoothstep(5.26,8.83,t));
  float light=mountain*(.35+.65*high)*(1.-.82*smoothstep(4.96,6.91,t)*(1.-smoothstep(.10,.27,screenCenter)));
  vec3 rock=vec3(.006,.014,.03)+vec3(.012,.041,.078)*high;
  rock+=mix(vec3(.266,.396,.598),vec3(.584,.698,.819),high)*light;
  rock+=vec3(.045,.079,.124)*fall((above-.086)/.051)*fog;
  vec3 night=mix(air,rock,mask*step(above,.32));
  night*=1.-.30*shot.x;
  night*=mix(1.,.71,opening*(1.-smoothstep(.05,.45,side)));
  night*=1.-.24*smoothstep(.29,.55,side);
  night*=1.-.51*smoothstep(.5,.7,uv.x)*smoothstep(6.,8.8,t)*exp(-sq((uv.y-.48)/.22));
  night*=smoothstep(-.004,.073,above);
  night+=vec3(.012,.026,.049)*fall(above/.014);
  return night;
}
// World space is measured in pixels in the neutral plane. +z is toward the starting eye.
vec2 turnP(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
float ramp30(float a,float b){float u=clamp((t-a)/(b-a),0.,1.);return u*u*(3.-2.*u);}
const float lens30=1410.;
const vec2 pivot30=vec2(960.,502.);
// One continuous orbit with ease-in and no return or side-to-side pan.
float azimuth(){
  return drag;
}
float altitude(){
  return radians(3.55*ramp30(4.98,7.41)-6.1*ramp30(7.41,13.68));
}
float bank30(){
  return radians(2.1*ramp30(5.11,8.8)-2.1*ramp30(8.8,13.98));
}
float cameraRadius(){
  return lens30*(1.-.039*ramp30(5.36,7.93)+.066*ramp30(7.93,10.49)-.049*ramp30(10.49,14.2));
}
vec2 opticalCenter(){
  return pivot30+vec2(-318.*ramp30(5.26,8.83),13.*ramp30(5.37,7.77)+4.*sin(.74*t)*ramp30(8.,11.));
}
vec3 cameraFrame(vec3 world){
    vec3 rel=world-vec3(pivot30,0.);
    rel.xz=turnP(rel.xz,azimuth());
    rel.yz=turnP(rel.yz,altitude());
    rel.xy=turnP(rel.xy,bank30());
    return rel;
}
vec3 toScreen(vec3 world){
    vec3 v=cameraFrame(world);
    float f=lens30/max(370.,cameraRadius()-v.z);
    return vec3(opticalCenter()+f*v.xy,f);
}
// Inverse ray direction for the distant environment, independent of the tree's own spin.
vec2 horizon30(vec2 position){
    vec3 ray=vec3(turnP(position-opticalCenter(),-bank30()),-lens30);
    ray.yz=turnP(ray.yz,-altitude());
    ray.xz=turnP(ray.xz,-azimuth());
    float longitude=atan(ray.x,-ray.z);
    longitude-=6.2831853*floor((longitude+azimuth()+3.14159265)/6.2831853);
    float latitude=atan(ray.y,length(ray.xz));
    vec2 neutral=position-pivot30;
    vec2 offset=vec2(longitude-atan(neutral.x,lens30),latitude-atan(neutral.y,length(vec2(neutral.x,lens30))));
    return position+vec2(1030.,1090.)*offset;
}
float treeTurn(){
    float u=max(t-5.9,0.);
    return .094*sin(.79*u)-.018*sin(.35*u);
}

// Four staggered levels. Coordinates of each eyelet are relative to the trunk.
// Each nominal tilt is specified in the tree's local frame, never in camera space.
const float arrangement=-.804;
int slot31(int j,float k){return 2*j+(k>0.?1:0);}
vec3 branchRoot(int n){
  if(n==0)return vec3(-72.,183.,46.);
  if(n==1)return vec3(82.,241.,36.);
  if(n==2)return vec3(-133.,335.,95.);
  if(n==3)return vec3(157.,387.,109.);
  if(n==4)return vec3(-189.,495.,134.);
  if(n==5)return vec3(229.,593.,86.);
  return vec3(-3.,621.,233.);
}
float beat(int j,float k){
  int n=slot31(j,k);
  const float birth[7]=float[7](5.17,5.63,6.04,6.47,6.84,7.13,7.48);
  return birth[n];
}
bool globe(int j,float k){return (j==1&&k<0.)||(j==0&&k>0.);}
float radiusScale(int j,float k){
  const float rad[7]=float[7](.300,.298,.36,.421,.386,.383,.332);
  return rad[slot31(j,k)];
}
float halfH(int j,float k){return (globe(j,k)?173.:164.)*radiusScale(j,k);}
float hang(int j,float k){
  const float lengths[7]=float[7](40.,30.,39.,52.,46.,40.,48.);
  return lengths[slot31(j,k)];
}
float phase(int j,float k){return float(j)*1.72+k*1.04;}
float swing(int j,float k){
  float u=max(t-beat(j,k)-.42,0.);
  float ph=phase(j,k);
  return k*.198*sin((4.98-.31*float(j))*u)*exp(-1.1*u)+.073*sin(t*(2.46-.285*float(j))+ph)+.023*cos(4.*t+ph);
}
float yaw30(int j,float k){
  const float angles[7]=float[7](12.,-11.,2.,-26.,4.,-39.,2.);
  float worldAngle=arrangement+azimuth()+treeTurn();
  float limit=globe(j,k)?.24:.62;
  return -azimuth()+limit*sin(worldAngle+radians(angles[slot31(j,k)])*1.47)+.141*sin(1.71*t+phase(j,k));
}
float tilt31(int j,float k){
  return .12*sin(1.39*t+phase(j,k))-.071*k;
}
vec3 hook30(int j,float k){
  vec3 anchor=branchRoot(slot31(j,k));
  float ph=phase(j,k),u=max(0.,t-beat(j,k)-.48);
  float load=smoothstep(.0,.55,u)*(7.+3.*sin(5.*u)*exp(-1.2*u));
  vec2 arm=turnP(anchor.xz,arrangement+treeTurn());
  return vec3(960.+arm.x+2.1*sin(1.28*t+ph),anchor.y+2.*cos(t*1.67+ph)+load,arm.y);
}
vec3 localToWorld(vec3 p,float twist,float tilt,float roll){
  p.yz=turnP(p.yz,tilt);
  p.xz=turnP(p.xz,twist);
  p.xy=turnP(p.xy,roll);
  return p;
}
vec3 charm30(int j,float k){
  float swingAngle=swing(j,k);
  vec3 suspension=vec3(turnP(vec2(0.,hang(j,k)),swingAngle),0.);
  vec3 arm=vec3(0.,halfH(j,k),0.);
  if(globe(j,k))arm.xy=turnP(arm.xy,swingAngle);
  else arm=localToWorld(arm,yaw30(j,k),tilt31(j,k),swingAngle);
  return hook30(j,k)+suspension+arm;
}
// Mask the trees and stars through the silhouette. The frame uses its own tangents.
float shadeAt(vec2 xy){
  if(t<5.81||abs(xy.x-opticalCenter().x)>478.||xy.y<104.||xy.y>976.)return 1.;
  float dim=1.;
  for(int i=0;i<7;i++){
      int j=i/2;
      float k=(i%2==0)?-1.:1.;
      float u=t-beat(j,k);
      if(u<.69)continue;
      if(abs(xy.y-(branchRoot(i).y+99.))>221.)continue;
      vec3 o=charm30(j,k),c=toScreen(o);
      vec2 v=xy-c.xy;
      if(abs(v.x)>151.||abs(v.y)>161.)continue;
      float d;
      if(globe(j,k)){
         d=length(v)/(radiusScale(j,k)*c.z)-175.;
      }else{
         float rot=swing(j,k),dy=yaw30(j,k),pitch=tilt31(j,k);
         vec3 a=localToWorld(vec3(1.,0.,0.),dy,pitch,rot);
         vec3 b=localToWorld(vec3(0.,1.,0.),dy,pitch,rot);
         mat2 basis=mat2(toScreen(o+a*20.).xy-c.xy,toScreen(o+b*20.).xy-c.xy);
         if(abs(determinant(basis))<2.)continue;
         vec2 q=inverse(basis)*v*20./radiusScale(j,k);
         d=max(abs(q.x)-142.,abs(q.y)-165.);
      }
      dim*=1.-(.49+.51*smoothstep(-155.,35.,cameraFrame(o).z))*(globe(j,k)?.94:.976)*(1.-smoothstep(-11.,24.,d))*smoothstep(.75,1.22,u);
  }
  return dim;
}

void main(){
  vec2 p=vec2((uv.x-.5)*aspect,(1.-uv.y)*1.7777778);
  float on=smoothstep(4.72,6.87,t);
  vec3 night=winter(p);
  float moon=fall((p.x+.523*ramp30(5.26,8.83))/.154);
  float burst=fall((t-4.65)/.225);
  float crown=cam.w>0.?.88888889+(.266-cam.y)*4.65116279/cam.z:.24;
  night+=vec3(.55,.75,1.)*(.071*moon*fall((p.y-.257)/.19)*on+burst*.37*fall(length(p-vec2(0.,crown))/.42));
  float base=cam.w>0.?.88888889+(1.369-cam.y)*4.65116279/cam.z:1.369;
  vec2 baseAt=mix(vec2(0.,base),(toScreen(vec3(960.,902.,0.)).xy-vec2(960.,0.))/607.5,smoothstep(4.66,6.24,t));
  vec2 v30=turnP(p-baseAt,-bank30());
  float lake=fall(v30.y/.024)*fall(v30.x/.19);
  float ripples=noise(vec2(42.*p.x+.52*t,1407.*p.y+t*.88));
  night+=vec3(.65,.81,1.)*on*(.011+.094*ripples)*lake;
  vec3 scene=texture(mainImg,uv).rgb;
  vec3 b=texture(b0,uv).rgb*.265+texture(b1,uv).rgb*.226+texture(b2,uv).rgb*.188+texture(b3,uv).rgb*.169+texture(b4,uv).rgb*.165;
  vec3 light=scene+b*vec3(.76,.94,1.27);
  if(t>5.9)night*=.30+.70*shadeAt(vec2(960.,0.)+607.5*p);
  vec3 rgb=night+1.-exp(-light*1.09);
  rgb+=vec3(hash(gl_FragCoord.xy)-.5)*.0037;
  outColor=vec4(rgb,1.);
}
`;
// All units use the viewport width as 1. The y axis points down.
const PI=Math.PI, TAU=PI*2, H=16/9, topY=.266, begin=.38, bounce=1.24, arrival=4.59;
const {sin,cos,sqrt,pow,abs,exp}=Math;
let seed=36281136;
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function gauss(){return (r()+r()+r()+r()-2)*1.74}
let values=[], groups=[], count=0;
function point(x,y,z,size,light,tone=0,aux=0,id=0,sp=r(),val=r(),ang=r(),q=r()){
  values.push(x,y,z,size,light,tone,aux,id,sp,val,ang,q);
  count++;
}
function group(kind,from,to,make){
  let start=count;make();groups.push({kind,start,n:count-start,from,to});
}
const slots=[];
function pine(){
  // Off-axis, curving boughs. The ends of their lateral sprays carry the ornaments.
  let sites=[];
  for(let row=0;row<17;row++){
    let h=(row+.62)/17, level=.343+.817*h, rad=.405*Math.pow(h,.92);
    let num=7+Math.floor(h*12);
    for(let j=0;j<num;j++){
      let angle=(j+r()*.56)*TAU/num+row*2.36, bend=gauss()*.14;
      let len=rad*(.75+.32*r()), drop=(.043+h*.102)*(.65+.5*r());
      let sy=level+.014*gauss(), rise=.015+r()*.035,twist=gauss()*.014;
      function twig(u,side=0,fall=0){
        let a=angle+bend*u+.026*sin(u*6+angle),d=len*(.055+.945*u);
        let y=sy+drop*pow(u,.84)+rise*sin(PI*u)*.54+twist*u*u+.005*sin(7*u+2*angle)*u+fall;
        return [cos(a)*d-sin(a)*side,y,sin(a)*d+cos(a)*side]
      }
      let twigCount=20+Math.floor(35*h);
      let shade=.55+.42*r();
      for(let q=0;q<twigCount;q++){
        let u=(q+r())/twigCount;
        let direction=q%2?1:-1;
        let lateral=(.024+h*.037)*(.4+r()*.7)*(1-u*.75)*direction;
        let end=Math.min(1.08,u+(.07+.26*r())*(1-.74*u));
        let fall=(.008+.033*r())*(.3+h*.8)*(.45+u*.42);
        let plume=.6+r()*.6;
        for(let k=0;k<12;k++){
          let a=k<3?0:r(), along=u+(end-u)*a, width=lateral*pow(a,.76);
          let p=twig(along,width,fall*a*a);
          let fuzz=.0011+r()*.0041+.003*a;
          let focus=1-.47*a, fire=r()**5;
          point(p[0]+fuzz*gauss(),p[1]+fuzz*gauss(),p[2]+fuzz*gauss(),
            1.32+r()*.84+fire*.95,(.32+.9*r())*focus*shade*plume, r(),along,0);
        }
        // Fine sprays concentrate into a ridge on each branch.
        for(let k=0;k<7;k++){
          let h0=r(), f=pow(h0,1.32), p=twig(u+(end-u)*h0,lateral*f,fall*f);
          let s=.00065+r()*.0018;
          point(p[0]+s*gauss(),p[1]+s*gauss()-.002,p[2]+s*gauss(),
              1.6+.69*r(),(.54+.52*r())*(.42+u*.63)*plume,.4+.5*r(),u,0)
        }
        if(u>.53 && q%3==1)sites.push(twig(end,widthForTip(lateral),fall*.87));
      }
      function widthForTip(v){return v*.86}
      sites.push(twig(1.01,0,.003));
      for(let k=0;k<95;k++){
        let u=r(),p=twig(u);let s=.004+r()**1.6*.025;
        point(p[0]+gauss()*s,p[1]+gauss()*s,p[2]+gauss()*s,1.3+2.5*r()**4,.13+.4*r(),r(),u,0)
      }
    }
  }
  // light reflected in the inner sprays
  for(let i=0;i<18000;i++){
    let h=pow(r(),.92),a=r()*TAU,d=(.012+.36*h)*pow(r(),.68);
    point(d*cos(a),.318+.979*h+.024*gauss(),d*sin(a),1.14+1.25*r(),.18+.35*r(),r(),r(),0);
  }
  for(let i=sites.length-1;i>0;i--){let j=Math.floor(r()*(i+1)); [sites[i],sites[j]]=[sites[j],sites[i]]}
  let chosen=[];
  for(let gap of [.029,.02,.013,.007]){
    for(let p of sites){
      if(chosen.length===667)break;
      if(p[1]<.426 || p[1]>1.323 || Math.hypot(p[0],p[2])<.21*(p[1]-.34))continue;
      if(chosen.every(v=>(v[0]-p[0])**2+(v[1]-p[1])**2+(v[2]-p[2])**2>gap**2))chosen.push(p);
    }
    if(chosen.length===667)break;
  }
  chosen.sort((a,b)=>b[1]-a[1]);
  chosen.forEach((p,i)=>slots.push({id:i+1,xyz:p,content:null}));
  if(slots.length!==667)throw Error('灯位计数错误');
}
group(0,4.35,1e9,pine);
group(1,4.55,1e9,()=>{
  for(let {id,xyz} of slots){
    point(...xyz,4.1+4*r()**2,1.4+r(),r(),r(),id);
  }
});
// One silver filament with a halo of drifting grains.
group(2,1.24,1e9,()=>{
  for(let i=0;i<24000;i++){
    let u=i<10600?i/10600:r(), jitter=i<10600?.00042:.0025+.008*r()**2;
    point(u,gauss()*jitter,gauss()*jitter,i<10600?2.05:1.5+2*r()**3,i<10600?.59:.35+r()*.43,r(),r(),0)
  }
});
// Windblown snow at different distances
group(3,0,1e9,()=>{
  for(let i=0;i<4480;i++){
    let d=r()**4;
    point(r(),r(),d,(1.05+1.24*r()+d*d*3.3),.13+r()**2*.79,r(),r(),0)
  }
  for(let i=0;i<41;i++){point(r(),r(),1,7+17*r(),.04+.155*r(),r(),1,1)}
});
// Six faceted dendrites. Each tip has two levels of side branches.
group(4,0,1e9,()=>{
  for(let j=0;j<6;j++){
    let a=j*PI/3;
    function edge(x,y,X,Y,w,g){
      let cnt=Math.ceil(Math.hypot(X-x,Y-y)*103);
      for(let i=0;i<cnt;i++){
        let u=i/cnt, e=x+(X-x)*u, f=y+(Y-y)*u;
        point(e*cos(a)-f*sin(a),f*cos(a)+e*sin(a),gauss()*.014,w*(1-.31*u),g*(.45+r()*.7),r(),j,0)
      }
    }
    edge(0,0,1,0,4.7,.92);
    for(let s of [-1,1]){
      edge(.12,0,.27,s*.155,3,.76);edge(.27,s*.155,.48,0,2.65,.65);
      edge(.56,0,.73,s*.041,2,.53);edge(.73,s*.041,1.02,0,1.8,.6);
      for(let k=0;k<6;k++){
        let t=.28+.106*k, l=.245-.026*k;
        edge(t,0,t+l,s*l*.96,3.05-k*.2,.85);
        if(k<3)edge(t+.53*l,.51*l*s,t+.92*l,.5*l*s,1.9,.72)
      }
      edge(.94,0,1.065,0,1.4,.36)
    }
    for(let k=0;k<98;k++){
      let u=r(), f=gauss()*.076*(1-u);
      point(u*cos(a)-f*sin(a),u*sin(a)+f*cos(a),gauss()*.02,2+r()*2.7,.8*r(),.15+r()*.4,j,0);
    }
    point(cos(a),sin(a),0,20,2,.35,j,1)
  }
  point(0,0,0,182,2.4,.2,0,2);
});
// dust and a fine pair of streaks skim the arc
group(5,0,5.95,()=>{
  for(let i=0;i<7100;i++){
    let a=(i+.1)/7100;
    point(a,gauss(),gauss(),1.35+3.3*r()**3,.31+r(),r(),r(),0)
  }
  for(let j=-1;j<=1;j++)for(let i=0;i<1500;i++)
    point(i/1500,j,0,1.5,.26,.4,r(),1);
});
group(6,.38,3.6,()=>{
  for(let h of [0,1]){
    for(let i=0;i<6700;i++){
      let a=r()*TAU, k=i<3400?0:i<4800?1:i<5650?2:3;
      point(cos(a),sin(a),h,1.85+1.2*r(),.64+r()*.47,r(),k,0);
    }
    for(let i=0;i<2350;i++){
      let a=r()*TAU;
      point(cos(a),sin(a),h,1.65+r()**2*3.2,.51+r(),r(),r(),1)
    }
  }
});
// A crown of ice shaken out into a sphere and two radiating waves
group(7,4.49,7.65,()=>{
  for(let i=0;i<38800;i++){
    let a=r()*TAU, z=2*r()-1; if(i<13800)z=gauss()*.035;
    let s=sqrt(1-z*z);
    point(s*cos(a),z,s*sin(a),1.8+3.5*r()**4,.35+1.5*r(),r(),i<13800?0:1,i%3)
  }
});
// the motes reflected just above the invisible surface of the water
group(8,5,1e9,()=>{
  for(let i=0;i<6500;i++){
    let a=r()*TAU,d=r()**1.35;
    point(d*cos(a),d*sin(a),r(),1.2+r()*1.85,.09+.35*r(),r(),r(),0);
  }
});

// A custom copperplate inscription. Sample the strokes by distance and add pressure
// on downstrokes before emitting grains. No fonts, bitmaps or network calls.
group(9,6.25,1e9,()=>{
  let strokes=[],total=0;
  function ink(x,d){
    let path=document.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("d",d);let length=path.getTotalLength();
    strokes.push({x,path,length});total+=length;
  }
  ink(0,'M-8 58 C-48 79 -35 6 32 4 C63 3 20 91 -5 87 C-26 84 12 51 59 11 C85 -11 43 67 42 81 C59 48 102 -3 110 2 C115 7 73 57 78 75 C83 89 96 69 102 60');
  function e(x){ink(x,'M0 60 C23 27 36 57 3 64 C-5 86 17 83 31 60')}
  function rr(x){ink(x,'M0 60 C27 20 4 43 11 49 C15 52 22 47 26 47 C25 50 4 83 23 79 C29 78 34 66 39 60')}
  e(102);rr(133);rr(172);
  ink(211,'M0 60 L11 45 C4 53 -11 95 13 74 Q22 65 32 44 C21 85 7 123 -10 114 C-27 103 21 88 45 62');
  ink(282,'M39 36 C77 9 53 -19 14 19 C-31 64 -6 110 49 60');
  ink(331,'M0 60 C15 46 46 -2 35 1 C19 6 -2 73 -8 80 C5 53 32 32 23 56 C7 94 31 75 40 60');
  rr(371);
  ink(410,'M0 60 L12 44 C7 56 -6 91 14 77 Q21 72 28 60');
  ink(410,'M18 30 L19 27');
  function ss(x){ink(x,'M0 60 Q24 29 16 44 C8 59 28 65 12 77 C3 86 -12 73 1 68 C14 71 22 77 34 60')}
  ss(438);
  ink(472,'M0 60 L25 18 C8 56 -10 105 30 60');
  ink(472,'M-7 42 Q15 37 42 38');
  ink(502,'M0 60 L10 44 L-3 80 C8 59 32 29 22 55 L12 80 C23 56 46 29 36 58 C23 93 42 79 55 60');
  ink(557,'M0 60 C9 44 27 39 22 54 C17 74 -5 91 -3 73 Q-3 65 0 60 M27 44 C6 92 25 83 39 60');
  ss(596);
  ink(630,'M0 60 C10 43 35 45 27 60 C15 84 -49 92 -92 107 Q-127 120 -110 111');
  let done=0;
  for(let {x,path,length} of strokes){
    for(let i=0;i<=length;i+=.42){
      let p=path.getPointAtLength(i),q=path.getPointAtLength(i+.45);
      let thickness=.44+1.92*Math.max(0,(q.y-p.y)/.45);
      let px=(x+p.x-315+(x>=282?9:-9)+(67-p.y)*.215)*.00104,py=1.47+.00104*p.y-.022*px;
      let time=(done+i)/total;
      for(let k=0;k<3;k++){
        let fuzz=k==2?.00125:0;
        point(px+gauss()*(thickness*.00078+fuzz),py+gauss()*(.00047+fuzz),time,
          k==2?1.48+1.2*r():1.64+thickness*.81,k==2?.74:.49,.48+.52*r(),0,0)
      }
      if(r()<.046)point(px,py,time,22+20*r(),.54,.5,0,1)
    }
    done+=length;
  }
})


group(3,0,1e9,()=>{
  for(let i=0;i<7890;i++){
    let d=r()**4;
    point(r(),r(),d,1.05+1.24*r()+d*d*3.3,.13+r()**2*.79,r(),r(),0)
  }
  for(let i=0;i<72;i++) point(r(),r(),1,7+17*r(),.04+.155*r(),r(),1,1);
});

// Continuous depth layers. z is the distance through the swirling flakes.
group(11,4.8,1e9,()=>{
  for(let j=0;j<790;j++){
    let z=r()**1.45;
    point(r(),r(),z,2.6+z*7+r()**4*5,.37+.96*r(),.3+r()*.7,r(),0)
  }
  for(let j=0;j<59;j++)point(r(),r(),.9+.1*r(),17.+r()*34,.07+.24*r(),.7,r(),1)
});
group(12,5.1,1e9,()=>{
  for(let j=0;j<42500;j++){
    let a=r(),s=gauss()*(.055+.9*r()**2),d=gauss(),flare=r();
    point(a,s,d,1.08+2.5*r()**3+9.9*(flare>.995),(.18+1.42*r()**5),.19+.73*r(),r(),flare>.995?1:0);
  }
});

const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
if(!gl)throw Error("需要支持 WebGL 2 的浏览器");
const hdr=gl.getExtension("EXT_color_buffer_float")||gl.getExtension("EXT_color_buffer_half_float");
const quad=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const blur=`#version 300 es
precision highp float;
uniform sampler2D img;
uniform vec2 texel;
in vec2 uv;
out vec4 outColor;
void main(){
  vec2 u=texel;
  outColor=texture(img,uv)*.28+
   (texture(img,uv+u)+texture(img,uv-u)+texture(img,uv+u*vec2(-1,1))+texture(img,uv+u*vec2(1,-1)))*.12+
   (texture(img,uv+vec2(1.96*u.x,0))+texture(img,uv-vec2(1.96*u.x,0))+texture(img,uv+vec2(0,1.96*u.y))+texture(img,uv-vec2(0,1.96*u.y)))*.06;
}`;
function program(v,f){
  let p=gl.createProgram();
  for(let [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
    let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  let a={p};for(let key of ['t','kind','scale','drag','aspect','texel','mainImg','b0','b1','b2','b3','b4','mountains','cam','shot'])
    a[key]=gl.getUniformLocation(p,key);
  return a;
}
const stars=program(VERT,FRAG),filter=program(quad,blur),finish=program(quad,SKY);
const ridge=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,ridge);
for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,2560,512,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(atob(RIDGE),x=>x.charCodeAt(0)));
const vao=gl.createVertexArray();gl.bindVertexArray(vao);
groups.push({...groups[0],kind:10,from:1.24,to:6.22});const raw=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,raw);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);values=null;
for(let i=0;i<3;i++){
  gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.enableVertexAttribArray(i);
}
gl.bindVertexArray(null);
let layers=[],width,height,aspect,scale,drag=0,clockTime=0,bearing=0;
function resize(w,h){
  canvas.width=width=w;canvas.height=height=h;aspect=w*H/h;scale=h/1920;
  for(let img of layers){gl.deleteTexture(img.tex);gl.deleteFramebuffer(img.fb)}
  layers=[];
  for(let j=0;j<6;j++){
    let tex=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer error');
    layers.push({tex,fb,w,h});
    w=Math.ceil(w/2);h=Math.ceil(h/2);
  }
}
// All positions are in the same world as the silver branches. y grows downwards.
const lens14=1/.215;
function cameraAt(t){
  const sat=x=>Math.min(1,Math.max(0,x));
  const s=(a,b)=>{let k=sat((t-a)/(b-a));return k*k*(3-2*k)};
  const near=s(.37,.805)*(1-s(.82,1.245));
  const launch=s(.76,1.45), climb=s(1.22,4.58);
  const u=sat((t-1.24)/(4.59-1.24)),path=u*(.56+.44*u);
  const easeOut=1-s(4.64,6.23);
  // Track only the average lateral motion. Following each revolution would whip the camera.
  let x=-.119+.22*s(.09,1.16)-.198*s(1.32,2.04)+.161*s(2.04,2.73)-.087*s(2.73,3.47)+.024*s(3.47,4.41);
  const macroY=.886-.141*near;
  const height=1.162-.896*path;
  const y0=height-.194+.258*s(1.28,4.21);
  const moveY=macroY+(y0-macroY)*launch;
  const close=1.29+.79*near+.07*launch+2.62*climb;
  const zoom0=1+.08*Math.exp(-.43*Math.max(0,t-4.6))+.016*Math.sin((t-6.3)*.62);
  // A smooth retreat after the flash, with the crown held within the upper third.
  const d=lens14/close, restD=lens14/zoom0;
  const z=d+(restD-d)*(1-easeOut);
  const restY=.833+(.88888889-.833)/zoom0;
  const y=moveY+(restY-moveY)*(1-easeOut);
  const horizon=.732+(.095*near-.024+.067*launch+.403*climb)*easeOut;
  const backgroundScale=1+(.034+.105*near+.163*climb)*easeOut;
  return {cam:[x*easeOut,y,z,easeOut],shot:[near,horizon,backgroundScale,path],dolly:lens14/z};
}
function useCamera(program,c){
  gl.uniform4fv(program.cam,c.cam);gl.uniform4fv(program.shot,c.shot);
}

function draw(t){const rig=cameraAt(t);
  clockTime=t;
  const ramp=(a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
  // Smooth acceleration with no reversal. The final frame still has forward motion.
  const shotAngle=options.duration===14?72*ramp(4.92,14.43):(()=>{
    const x=Math.max(0,t-4.92);
    const travel= x<3 ? x*x/6 : x-1.5;
    return 26.39*travel;
  })();
  bearing=shotAngle*Math.PI/180+drag;
  gl.viewport(0,0,width,height);gl.bindFramebuffer(gl.FRAMEBUFFER,layers[0].fb);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(stars.p);useCamera(stars,rig);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.uniform1f(stars.t,t);gl.uniform1f(stars.aspect,aspect);gl.uniform1f(stars.scale,scale);gl.uniform1f(stars.drag,bearing);
  gl.bindVertexArray(vao);
  for(let g of groups){
    if(g.from<=t&&t<g.to){gl.uniform1i(stars.kind,g.kind);gl.drawArrays(gl.POINTS,g.start,g.n)}
  }
  paintGift(t);
  gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.useProgram(filter.p);
  gl.activeTexture(gl.TEXTURE0);
  for(let j=1;j<6;j++){
    let last=layers[j-1],out=layers[j];
    gl.viewport(0,0,out.w,out.h);gl.bindFramebuffer(gl.FRAMEBUFFER,out.fb);
    gl.bindTexture(gl.TEXTURE_2D,last.tex);gl.uniform2f(filter.texel,1.16/last.w,1.16/last.h);
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);
  gl.useProgram(finish.p);useCamera(finish,rig);gl.uniform1f(finish.t,t);gl.uniform1f(finish.drag,bearing);gl.uniform1f(finish.aspect,aspect);
  for(let i=0;i<6;i++){
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,layers[i].tex);
    gl.uniform1i(i===0?finish.mainImg:finish["b"+(i-1)],i);
  }
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,ridge);gl.uniform1i(finish.mountains,6);gl.drawArrays(gl.TRIANGLES,0,3);
}



const GIFTVERT=`#version 300 es
precision highp float;
layout(location=0) in vec4 site;
layout(location=1) in vec4 dye;
layout(location=2) in vec4 randoms;
uniform float t,scale,drag;
int kind;
out vec3 energy;
out float style;
const float TAU=6.28318531;
mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float Q(float u){return u*u;}
float S(float a,float b,float u){return smoothstep(a,b,u);}
float G(float x){return exp(-x*x);}
// World space is measured in pixels in the neutral plane. +z is toward the starting eye.
vec2 turnP(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
float ramp30(float a,float b){float u=clamp((t-a)/(b-a),0.,1.);return u*u*(3.-2.*u);}
const float lens30=1410.;
const vec2 pivot30=vec2(960.,502.);
// One continuous orbit with ease-in and no return or side-to-side pan.
float azimuth(){
  return drag;
}
float altitude(){
  return radians(3.55*ramp30(4.98,7.41)-6.1*ramp30(7.41,13.68));
}
float bank30(){
  return radians(2.1*ramp30(5.11,8.8)-2.1*ramp30(8.8,13.98));
}
float cameraRadius(){
  return lens30*(1.-.039*ramp30(5.36,7.93)+.066*ramp30(7.93,10.49)-.049*ramp30(10.49,14.2));
}
vec2 opticalCenter(){
  return pivot30+vec2(-318.*ramp30(5.26,8.83),13.*ramp30(5.37,7.77)+4.*sin(.74*t)*ramp30(8.,11.));
}
vec3 cameraFrame(vec3 world){
    vec3 rel=world-vec3(pivot30,0.);
    rel.xz=turnP(rel.xz,azimuth());
    rel.yz=turnP(rel.yz,altitude());
    rel.xy=turnP(rel.xy,bank30());
    return rel;
}
vec3 toScreen(vec3 world){
    vec3 v=cameraFrame(world);
    float f=lens30/max(370.,cameraRadius()-v.z);
    return vec3(opticalCenter()+f*v.xy,f);
}
// Inverse ray direction for the distant environment, independent of the tree's own spin.
vec2 horizon30(vec2 position){
    vec3 ray=vec3(turnP(position-opticalCenter(),-bank30()),-lens30);
    ray.yz=turnP(ray.yz,-altitude());
    ray.xz=turnP(ray.xz,-azimuth());
    float longitude=atan(ray.x,-ray.z);
    longitude-=6.2831853*floor((longitude+azimuth()+3.14159265)/6.2831853);
    float latitude=atan(ray.y,length(ray.xz));
    vec2 neutral=position-pivot30;
    vec2 offset=vec2(longitude-atan(neutral.x,lens30),latitude-atan(neutral.y,length(vec2(neutral.x,lens30))));
    return position+vec2(1030.,1090.)*offset;
}
float treeTurn(){
    float u=max(t-5.9,0.);
    return .094*sin(.79*u)-.018*sin(.35*u);
}

// Four staggered levels. Coordinates of each eyelet are relative to the trunk.
// Each nominal tilt is specified in the tree's local frame, never in camera space.
const float arrangement=-.804;
int slot31(int j,float k){return 2*j+(k>0.?1:0);}
vec3 branchRoot(int n){
  if(n==0)return vec3(-72.,183.,46.);
  if(n==1)return vec3(82.,241.,36.);
  if(n==2)return vec3(-133.,335.,95.);
  if(n==3)return vec3(157.,387.,109.);
  if(n==4)return vec3(-189.,495.,134.);
  if(n==5)return vec3(229.,593.,86.);
  return vec3(-3.,621.,233.);
}
float beat(int j,float k){
  int n=slot31(j,k);
  const float birth[7]=float[7](5.17,5.63,6.04,6.47,6.84,7.13,7.48);
  return birth[n];
}
bool globe(int j,float k){return (j==1&&k<0.)||(j==0&&k>0.);}
float radiusScale(int j,float k){
  const float rad[7]=float[7](.300,.298,.36,.421,.386,.383,.332);
  return rad[slot31(j,k)];
}
float halfH(int j,float k){return (globe(j,k)?173.:164.)*radiusScale(j,k);}
float hang(int j,float k){
  const float lengths[7]=float[7](40.,30.,39.,52.,46.,40.,48.);
  return lengths[slot31(j,k)];
}
float phase(int j,float k){return float(j)*1.72+k*1.04;}
float swing(int j,float k){
  float u=max(t-beat(j,k)-.42,0.);
  float ph=phase(j,k);
  return k*.198*sin((4.98-.31*float(j))*u)*exp(-1.1*u)+.073*sin(t*(2.46-.285*float(j))+ph)+.023*cos(4.*t+ph);
}
float yaw30(int j,float k){
  const float angles[7]=float[7](12.,-11.,2.,-26.,4.,-39.,2.);
  float worldAngle=arrangement+azimuth()+treeTurn();
  float limit=globe(j,k)?.24:.62;
  return -azimuth()+limit*sin(worldAngle+radians(angles[slot31(j,k)])*1.47)+.141*sin(1.71*t+phase(j,k));
}
float tilt31(int j,float k){
  return .12*sin(1.39*t+phase(j,k))-.071*k;
}
vec3 hook30(int j,float k){
  vec3 anchor=branchRoot(slot31(j,k));
  float ph=phase(j,k),u=max(0.,t-beat(j,k)-.48);
  float load=smoothstep(.0,.55,u)*(7.+3.*sin(5.*u)*exp(-1.2*u));
  vec2 arm=turnP(anchor.xz,arrangement+treeTurn());
  return vec3(960.+arm.x+2.1*sin(1.28*t+ph),anchor.y+2.*cos(t*1.67+ph)+load,arm.y);
}
vec3 localToWorld(vec3 p,float twist,float tilt,float roll){
  p.yz=turnP(p.yz,tilt);
  p.xz=turnP(p.xz,twist);
  p.xy=turnP(p.xy,roll);
  return p;
}
vec3 charm30(int j,float k){
  float swingAngle=swing(j,k);
  vec3 suspension=vec3(turnP(vec2(0.,hang(j,k)),swingAngle),0.);
  vec3 arm=vec3(0.,halfH(j,k),0.);
  if(globe(j,k))arm.xy=turnP(arm.xy,swingAngle);
  else arm=localToWorld(arm,yaw30(j,k),tilt31(j,k),swingAngle);
  return hook30(j,k)+suspension+arm;
}
// Mask the trees and stars through the silhouette. The frame uses its own tangents.
float shadeAt(vec2 xy, int selfID, float ownDepth){
  if(t<5.81||abs(xy.x-opticalCenter().x)>478.||xy.y<104.||xy.y>976.)return 1.;
  float dim=1.;
  for(int i=0;i<7;i++){
      if(i==selfID)continue; int j=i/2;
      float k=(i%2==0)?-1.:1.;
      float u=t-beat(j,k);
      if(u<.69)continue;
      if(abs(xy.y-(branchRoot(i).y+99.))>221.)continue;
      vec3 o=charm30(j,k),c=toScreen(o);
      if(cameraFrame(o).z<ownDepth+4.)continue; vec2 v=xy-c.xy;
      if(abs(v.x)>151.||abs(v.y)>161.)continue;
      float d;
      if(globe(j,k)){
         d=length(v)/(radiusScale(j,k)*c.z)-175.;
      }else{
         float rot=swing(j,k),dy=yaw30(j,k),pitch=tilt31(j,k);
         vec3 a=localToWorld(vec3(1.,0.,0.),dy,pitch,rot);
         vec3 b=localToWorld(vec3(0.,1.,0.),dy,pitch,rot);
         mat2 basis=mat2(toScreen(o+a*20.).xy-c.xy,toScreen(o+b*20.).xy-c.xy);
         if(abs(determinant(basis))<2.)continue;
         vec2 q=inverse(basis)*v*20./radiusScale(j,k);
         d=max(abs(q.x)-142.,abs(q.y)-165.);
      }
      dim*=1.-(.49+.51*smoothstep(-155.,35.,cameraFrame(o).z))*(globe(j,k)?.94:.976)*(1.-smoothstep(-11.,24.,d))*smoothstep(.75,1.22,u);
  }
  return dim;
}

int lane;
vec2 branch(float k,float u) {
  vec2 tip=hook30(lane,k).xy;
  float v=1.-u;
  float fall=lane==0?45.:(lane==1?75.:105.);
  return vec2(960.+(tip.x-960.)*(.17+.83*u),tip.y-v*fall+sin(3.14159*u)*(10.+float(lane)*7.));
}
vec2 trail(float k,float u){
    float split=.67;
    if(u<split)return branch(k,u/split);
    float q=(u-split)/(1.-split);
    return mix(hook30(lane,k).xy,charm30(lane,k).xy,q)+vec2(k*16.*sin(3.14159*q),0.);
}
void main(){
    float a=randoms.x,b=randoms.y,d=randoms.z,f=randoms.w;
    lane=int(abs(dye.w))/4;kind=int(abs(dye.w))-lane*4-1;
    float k=sign(dye.w);
    int part=int(site.w+.1);
    vec3 p=site.xyz;
    float size=dye.x,lum=dye.y;style=dye.z;
    float age=t-beat(lane,k), turn=swing(lane,k);
    float ratio=radiusScale(lane,k);
    float L=hang(lane,k);
    float grab=S(.405,.86,age);
    float sparkle=.89+.25*sin(t*(2.2+1.9*b)+91.*a)+.36*G(6.*sin(42.*d+t*(1.+b)));
    vec2 xy; float worldZ=hook30(lane,k).z;
    if(part==11){
        worldZ*=.17+.83*p.x;
        xy=branch(k,p.x)+vec2(0.,p.y+p.z*.3*sin(t*.91+phase(lane,k)));
        lum*=S(-.46,-.13,age-p.x*.3)*(1.08+1.44*G((age-.47*p.x)/.074))*(.81+.57*p.x);
        size*=1.05;
    }else if(part>=12&&part<=15){
        vec2 tip=hook30(lane,k).xy;
        if(part==12){
            xy=tip+turnP(vec2(p.y,(L-13.)*p.x),turn);
            lum*=S(.32,.71,age-.19*p.x)*1.76;
        }else if(part==13){
            xy=tip+turnP(p.xy+vec2(0.,L-7.),turn);
            lum*=grab*1.55;
        }else if(part==14){
            xy=tip;
            lum*=S(.22,.50,age)*(1.2+2.8*G((age-.48)/.156));
        }else{
            xy=tip+turnP(vec2(p.x,L+p.y-2.6),turn);
            lum*=grab;
        }
    }else if(part==8||part==9) {
        float chase=part==8?site.x:0.;
        float u=(age-chase*.43)/.74, h=S(0.,1.,u);
        vec2 spread=R(h*13.+b*1.7)*vec2(cos(a*TAU),sin(a*TAU))*chase*(2.+17.*d);
        worldZ*=.17+.83*min(h/.67,1.);
        xy=trail(k,h)+spread;
        lum*=S(-.01,.15,u)*(1.-S(.83,1.07,u))*(1.-.77*chase);
        if(part==9){style=3.;sparkle=1.;size*=.69;lum*=1.03;}
        else{lum*=1.23;size*=.9;}
    }else{
        float u=age-.69;
        float mask=clamp(.5+.0025*p.y,0.,1.);
        float spawn=S(-.20,.32,u-.26*a-.22*mask);
        float sw=1.-spawn;
        float yaw=yaw30(lane,k)+k*.49*sw;
        if(kind==0){
            if(part==4){p.y=mod(p.y+23.*t*(.45+d),234.)-147.;p.x+=sin(1.8*t+10.*b)*4.;}
            if(part==6)lum*=1.+1.98*G((p.x+95.-mod(145.*t+54.*k,432.))/23.);
        }else{
            if(part==4){
                float height=sqrt(max(.01,157.*157.-p.x*p.x-p.z*p.z));
                p.y=mod(p.y+t*(12.+d*24.),2.*height)-height;
                p.x+=4.*sin(t*2.+b*37.);
                lum*=.45*S(0.,24.,height-abs(p.y));
            }
            if(part==6){yaw=-azimuth();lum*=.65+.97*G((p.x+96.*sin(t*2.2)+27.)/31.);}
            if(part==7){yaw=t*.53;lum*=.62;}
            if(part==3)lum*=1.18;
        }
        if(part==16){
          float edgeLight=abs(sin(yaw+azimuth()));
          lum*=(.18+edgeLight*1.19)*(.75+.51*G((p.y-128.*sin(t*1.91))*.044));
        }
        float px=ratio*(1.-.45*sw);
        p.xy=R(k*sw*1.47)*p.xy;
        vec3 spun=localToWorld(p,yaw,kind==0?tilt31(lane,k):0.,turn);
        vec3 centre=charm30(lane,k);
        worldZ=centre.z+spun.z*px;
        vec2 off=spun.xy*px;
        off+=vec2(sin(t*2.1+13.*b),cos(t*2.5+22.*d))*(part==10?.08:.47);
        off+=R(a*47.+k*t*1.7)*vec2(70.*sw*d,0.);
        xy=centre.xy+off;
        if(part==5){xy+=vec2(4.*sin(t*1.6+12.*d),-11.*sin(t*1.4+23.*f));lum*=.38;}
        size*=max(.40,min(px,1.));
        size*=style==1.?1.38:1.63;
        lum*=S(.015,.80,spawn)*clamp(1.+p.z*.0017,.60,1.38)*(1.+.53*G((u-.38)/.18));
        lum*=part==5?.94:3.68;
        if(part==10){
            lum*=.58;sparkle=.82+.18*sparkle;
            if(k>0.&&lane!=1){lum*=(lane==0?1.28:.9)*(.39+1.81*b*b);xy+=vec2(d-.5,f-.5)*.4;}
        }
        if(part==6)lum*=kind==0?1.55:1.27;
    }
    vec3 proj=toScreen(vec3(xy,worldZ));xy=proj.xy;size*=proj.z;
    float strength=lum*sparkle*(.55+.45*smoothstep(-170.,5.,cameraFrame(charm30(lane,k)).z));
    if(strength>.002)strength*=shadeAt(xy,slot31(lane,k),cameraFrame(charm30(lane,k)).z);
    energy=mix(vec3(.50,.765,1.),vec3(1.,.996,.988),.32+.66*f)*strength;
    gl_Position=strength>.001?vec4(xy.x/960.-1.,1.-xy.y/540.,0.,1.):vec4(2.,2.,0.,1.);
    gl_PointSize=max(1.,size*scale*(1920./1080.));
}
`;
function makeSnowlight(options) {
  let pick;
  const P=[],T=Math.PI*2,{sin,cos,pow,sqrt,abs,exp}=Math;
  let seed=74812376,side=-1;
  function U(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const N=()=>U()+U()+U()-1.5;
  function pt(x,y,z,sz,l,part=0,style=0){
    P.push(x,y,z,part,sz,l,style,side*(4*lane+(pick.shape==="ball"?3:1)),U(),U(),U(),U());
  }
  function grain(x,y,z,w=1,brightness=1,part=0){
    let q=U(),s=U();
    pt(x+w*N(),y+w*N(),z+w*N(),(.98+1.65*q*q+4.5*(s>.981)),brightness*(.072+.48*U()**3),part,s>.981?1:0);
  }
  function glint(x,y,z,mag=1,part=0){
    pt(x,y,z,18*mag,.96,part,1);
    pt(x,y,z,33*mag,.11,part,2);
  }
  function dash(a,b,w=1.55,lum=1,n=1.24,part=0){
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=(b[2]||0)-(a[2]||0);
    for(let j=0;j<Math.hypot(dx,dy,dz)*n;j++){
      let t=U();grain(a[0]+t*dx,a[1]+t*dy,(a[2]||0)+t*dz,w,lum,part)
    }
  }
  function path(v,...style){for(let i=1;i<v.length;i++)dash(v[i-1],v[i],...style)}
  function curve(a,b,c,d,...style){
    let start=a;
    for(let i=1;i<=24;i++){
      let t=i/24,u=1-t;
      let to=[0,1,2].map(k=>(a[k]||0)*u*u*u+3*(b[k]||0)*t*u*u+3*(c[k]||0)*t*t*u+(d[k]||0)*t*t*t);
      dash(start,to,...style);start=to;
    }
  }
  function ring(x,y,z,rx,ry,w,l,num,part=0,lo=0,hi=T){
    for(let i=0;i<num;i++){
      let a=lo+(hi-lo)*U();grain(x+rx*cos(a),y+ry*sin(a),z,w,l,part)
    }
  }
  function tree(x,y,z,h,light=1,wide=.28){
    let phi=U()*T;
    for(let j=0;j<Math.round(h*h*.14);j++){
      let k=U()**.84,angle=phi+k*27.2+N()*.42;
      let s=k*h*wide*(.29+.67*sqrt(U())),lift=U()**2;
      grain(x+s*cos(angle),y-h+k*h-6*lift*k,z+s*sin(angle),1.28,light*(.35+lift),0)
    }
    dash([x,y-h,z],[x,y,z],2,light*.6,.73);
    for(let j=0;j<6;j++){
      let k=.22+.145*j;
      for(let i=0;i<h*1.46;i++){
        let v=U(),w=v*k*h*wide,r=U()*T;
        grain(x+w*cos(r),y-h+k*h+w*.41,z+w*sin(r),1.9,light*.77);
      }
    }
    if(h>88)glint(x,y-h,z,.82);
  }
  function moon(x,y,r,z){
    for(let j=0;j<1700;j++){
      let a=T*U(),d=r*sqrt(U()),u=d*cos(a),v=d*sin(a);
      if(Math.hypot(u-r*.43,v+r*.35)<r*.99)continue;
      grain(x+u,y+v,z,1.6,1.48)
    }
    pt(x,y,z,r*4,.074,0,2);
  }
  function hills(width,y,z){
    for(let j=0;j<2900;j++){
      let x=(2*U()-1)*width,v=y+7*sin(x*.027)+.00018*x*x;
      grain(x,v+20*U()**3,z+N()*16,2,.61);
    }
  }
  function stag(x,y,z,sz){
    // Swept curves for the silhouette of a leaping stag.
    let contour=[
      [[-59,0],[-56,-15],[-27,-8],[-9,-15]],
      [[-9,-15],[2,-17],[16,-46],[24,-48]],
      [[24,-48],[34,-50],[35,-43],[49,-44]],
      [[49,-44],[51,-39],[47,-36],[37,-35]],
      [[37,-35],[26,-35],[25,-5],[11,0]],
      [[11,0],[29,-4],[46,-10],[54,-4]],
      [[54,-4],[64,1],[69,6],[74,11]],
      [[71,11],[61,7],[54,1],[47,0]],
      [[47,0],[31,3],[20,10],[8,9]],
      [[10,7],[28,7],[45,19],[53,28]],
      [[8,10],[-10,18],[-28,0],[-46,10]],
      [[-44,7],[-60,22],[-78,10],[-105,23]],
      [[-106,24],[-77,6],[-58,16],[-55,2]],
      [[-40,10],[-38,37],[-64,21],[-81,41]],
      [[-55,2],[-62,1],[-65,-9],[-71,-12]],
      [[-71,-12],[-59,-11],[-60,-7],[-57,-6]],
      [[25,-47],[1,-52],[-7,-57],[-13,-81]],
      [[14,-51],[8,-58],[10,-69],[11,-74]],
      [[-5,-63],[-15,-65],[-22,-69],[-26,-76]],
      [[0,-58],[-2,-72],[3,-81],[0,-87]],
      [[26,-46],[21,-59],[31,-66],[29,-76]],
      [[23,-56],[16,-62],[19,-70],[16,-79]],
      [[26,-62],[34,-65],[38,-74],[41,-78]],
      [[24,-43],[10,-39],[5,-48],[4,-48]]
    ];
    const to=([u,v])=>[x+u*sz,y+v*sz,z];
    for(let [i,seg] of contour.entries())curve(...seg.map(to),i>15?1.42:1.83,i>15?1.26:.97,1.92);
    for(let j=0;j<1840;j++){
      let a=U()*T,d=sqrt(U()),u=cos(a)*d,v=sin(a)*d;
      let [xx,yy]=to(j<1260?[-23+u*36,v*12-.1*u*36]:[14+u*8-v*13,-21+v*24]);
      grain(xx,yy,z+N()*5,2,.58)
    }
    glint(...to([48,-43]),.86)
  }
// Add a new particle silhouette in 'moment', in an area about 220 x 210.
  function moment(which,ball){
    function heart(cx,cy,r){
      for(let j=0;j<3600;j++){
        const t=U()*T,h=r*(1-.6*U()**5);
        let x=16*Math.pow(sin(t),3),y=13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t);
        grain(cx+h*x/16,cy-h*y/16,6+N()*13,2.5,1.23)
      }
      glint(cx-r*.62,cy-r*.73,12,1.42)
    }
    if(which==='photo'&&pick.map){
      // 168x168 density map. The source photo is never embedded.
      const samples=atob(pick.map),n=168;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        let x=(i+.5)/n-.5,y=(j+.5)/n-.5;
        const level=samples.charCodeAt(i+n*j)/255;
        if(!level||(ball&&x*x+y*y>.235))continue;
        if(level<.04)continue;
        let l=.026+Math.pow(level,1.55)*.71;
        pt(x*(ball?300:249)+N()*.48,y*(ball?300:249)+(ball?-4:-22)+N()*.48,1+1.8*level,1.72+.21*level+.16*U(),l,10)
      }
      return;
    }
    if(which==='heart'){
      heart(0,ball?-20:-34,88);hills(106,78,12);return
    }
    if(which==='cabin'){
      moon(39,-91,22,-17);
      for(let p of [[-93,75,-15,94],[-66,77,-13,146],[83,83,-8,122],[108,78,-12,73]])tree(...p);
      path([[-75,15],[0,-48],[69,15],[-75,15]],3,1.35,3);
      path([[-57,13],[-57,73],[56,73],[56,14]],2,1.12,2.35);
      path([[35,-20],[35,-49],[49,-49],[49,-4]],2,1.1,2);
      path([[-15,69],[-15,34],[9,34],[9,71]],1.7,.98,2.9);
      for(let x of [-37,34]){
        for(let i=0;i<520;i++)grain(x+(U()-.5)*20,43+(U()-.5)*22,6,2,.8);
        pt(x,44,4,57,.12,0,2);
      }
      hills(120,72,8);return
    }
    if(which==='pair'){
      // A long shared scarf, two profiles and a crescent.
      moon(57,-89,22,-27);
      const duo=[
        [[-60,69],[-60,22],[-55,-22],[-39,-31]],
        [[-39,-31],[-67,-61],[-19,-84],[-11,-54]],
        [[-11,-54],[-10,-43],[-18,-37],[-23,-32]],
        [[-23,-32],[-4,-25],[-2,-4],[-2,8]],
        [[-2,8],[3,14],[10,10],[17,1]],
        [[18,5],[9,15],[11,38],[5,66]],
        [[7,66],[26,72],[51,74],[62,66]],
        [[62,66],[53,36],[46,31],[51,1]],
        [[52,3],[57,-10],[42,-21],[32,-28]],
        [[32,-28],[50,-44],[21,-73],[3,-49]],
        [[3,-49],[-3,-34],[11,-26],[14,-21]],
        [[14,-21],[6,-17],[10,-4],[-1,6]],
        [[34,-55],[59,-53],[54,-20],[77,-16]],
        [[26,-27],[52,-19],[63,-47],[93,-27]],
        [[20,-23],[63,-6],[61,-35],[87,-30]],
        [[-30,-24],[-6,-7],[6,0],[27,-23]]
      ];
      for(let q of duo)curve(...q,1.7,1.08,2.35);
      for(let j=0;j<4300;j++){
        let k=U()<.5?-1:1,a=U()*T,h=sqrt(U()),v=U(),w=U()-.5;
        if(j<1380)grain(k<0?-31+19*cos(a)*h:19+17*cos(a)*h,k<0?-49+18*sin(a)*h:-41+16*sin(a)*h,1,2.1,.7);
        else grain((k<0?-31:33)+w*(k<0?41:25+20*v),-18+83*v,-2,2.6,.42)
      }
      for(let k of [-1,1])tree(92*k,77,-9,k<0?92:58,.7,.28);
      hills(117,72,10);
      heart(-20,-106,15);return
    }
    snowflake(98);
  }

  function card(){
    let x=141,y=164;
    for(let off of [0,1.9,5.7]){
      let a=x-off,b=y-off;
      path([[-a,-b],[a,-b],[a,b],[-a,b],[-a,-b]],1.56,off===0?.93:.47,1.02,6)
    }
    path([[-128,105],[128,105]],1.6,.91);
    for(let j=0;j<1320;j++)grain(265*(U()-.5),109+44*U(),N(),2.6,.23,6);
    for(let k of [-1,1]){
      curve([0,128],[k*7,107],[k*36,124],[0,146],1.23,1.12,2.2,6);
      dash([k*25,133],[k*57,133],1,.7,.84,6)
    }
    glint(side*x,-y,0,1.55,6);glint(-side*x,y,0,.97,6);
    if(pick.scene==="pines"){
      moon(48,-98,25,-27);
      path([[-127,10],[-78,-62],[-53,-36],[-24,-71],[37,-4],[72,-42],[124,16]],2,.83,1.54);
      for(let j=0;j<1380;j++){
        let k=U(),u=54*k+33*U()*(1-k);
        grain(-78+u,-60+k*54+u*.53,-12,2,.42)
      }
      for(let v of [[-92,68,1,76],[-66,70,9,112],[-29,65,-15,57],[44,73,5,107],[81,74,-1,69],[106,66,-5,49]])tree(...v);
      hills(124,68,12);
    }else if(pick.scene==="deer"){
      moon(-77,-94,20,-21);stag(13,-9,2,1.31);
      for(let k=-3;k<=3;k++)tree(k*35,74,-7,24+24*U(),.64,.34)
      hills(126,70,1);
    }else moment(pick.scene,false);
    for(let i=0;i<(pick.scene==="photo"?44:280);i++)pt(251*(U()-.5),U()*238,14,1+3*U()**3,.29+.48*U(),4);
  }
  function snowflake(r,part=0){
    for(let k=0;k<6;k++){
      let a=T*k/6;
      const xy=(x,y,z=0)=>[r*(x*cos(a)+y*sin(a)),r*(x*sin(a)-y*cos(a)),z];
      let line=(u,v,m=1)=>dash(xy(...u),xy(...v),1.7,1.05*m,2.8,part);
      line([0,0],[0,1]);
      glint(...xy(0,1),1.,part);
      for(let s of [-1,1]){
        line([0,.14],[s*.12,.31]);line([s*.12,.31],[0,.54]);line([0,.31],[s*.19,.21]);
        line([0,.52],[s*.26,.72]);line([0,.69],[s*.2,.86]);line([0,.81],[s*.09,.94]);
        line([s*.16,.64],[s*.17,.76]);line([s*.16,.64],[s*.29,.63]);
        line([s*.026,.15],[s*.026,.72],.75);
      }
    }
    for(let i=0;i<1630;i++){
      let a=U()*T,rho=r*sqrt(U());
      grain(rho*sin(a),rho*cos(a),N()*37,2,.56,part);
    }
    glint(0,0,1,3.2,part);
  }
  function world(){
    let r=173;
    ring(0,0,0,r,r,1.83,1.20,2400,6);
    ring(0,0,0,r-4,r-4,4.56,.56,2030,6);
    for(let i=0;i<10400;i++){
      let z=(U()-.5)*2,angle=T*U(),R=r*sqrt(1-z*z);
      let x=R*cos(angle),y=R*sin(angle);
      let edge=exp(-z*z*23);
      grain(x,y,z*r,2.1,(.19+.82*edge)*(.59+.83*U()),7);
    }
    ring(0,0,0,160,160,4,.86,580,6,3.53,4.40);
    ring(0,0,0,162,162,1.67,1.22,370,6,.24,.99);
    ring(0,0,0,152,152,4.4,.63,395,6,.42,.76);
    ring(0,0,0,149,149,1.8,.94,290,6,3.76,4.15);
    glint(-124,-119,4,2.2,6);glint(147,93,0,1.18,6);
    for(let i=0;i<(pick.scene==="photo"?235:870);i++){
      let a=U()*T,R=149*sqrt(U());
      pt(R*cos(a),U()*301,R*sin(a),1.+3.35*U()**2,.24+.56*U(),4,i%32===0?1:0)
    }
    for(let i=0;i<(pick.scene==="photo"?0:4700);i++){
      let a=U()*T,R=124*sqrt(U()),x=R*cos(a),z=R*sin(a);
      let y=89+.00158*R*R+sin(x*.036)*7+N()*4;
      grain(x,y,z,1.89,.58);
    }
    if(pick.scene==="pines"){
      moon(46,-91,22,-35);
      tree(-28,87,4,182,1.14,.30);tree(48,92,18,124,1,.34);tree(-89,99,15,87,.84,.3);
      tree(86,100,-27,74,.84,.3);tree(9,93,53,48,.83,.36);
    }else if(pick.scene==="deer"){
      stag(6,0,15,1.31);
      for(let i=-2;i<=2;i++)tree(i*42,90,-35,43+U()*31,.74,.34);
    }else moment(pick.scene,true);
    for(let i=0;i<3;i++){
      let q=i===0?86:98+i*3;
      for(let j=0;j<1420;j++){
        let a=U()*T;
        grain(q*cos(a),153+i*10+9*sin(a),q*sin(a),2,.82,3);
      }
    }
  }
  const gallery=[options.items.slice(0,2), options.items.slice(2,4),
                 options.items.slice(4,6), [options.items[6],null]];
    let lane=0;
    for(lane=0;lane<gallery.length;lane++)for(side of [-1,1]){
      pick=gallery[lane][side<0?0:1];
      if(!pick)continue;
    // Each spray grows from the central trunk towards an eyelet. Normalised stem coordinate, then offsets in pixels.
{
  const len=[120,232,355][lane],n=29+lane*9;
  for(let i=0;i<1300;i++) {
    let q=U();
    pt(q,N()*1.6,N()*1.45,.92+U()*.92,.095+U()*.155,11);
  }
  for(let j=0;j<n;j++){
    const u=(j+.48*U())/n,span=(.96-u*.76)*(.20+U()*.11),z=U();
    let direction=U()>.46?1:-1;
    const d=direction*(12+U()*25)*(.99-.58*u);
    for(let f0=0;f0<58;f0++){
      let a=U(),q=u+(1-u)*.014+span*a;
      let v=d*a**.9+5*a*a+N()*(1.4+3.3*a);
      pt(q,v,(z-.5)*36+N()*2,.94+U()*1.2,.078+U()*.18,11,U()>.991?1:0);
    }
  }
  for(let i=0;i<155;i++)pt(U(),N()*.77,0,1.3+U()*.98,.14+.43*U()**3,12);
  for(let i=0;i<185;i++){
    let a=U()*T;pt(6.1*cos(a)+.5*N(),7.3*sin(a)+.44*N(),0,1.5,.179+U()*.24,13)
  }
  pt(0,0,0,19.,1.68,14,1);
  pt(0,0,0,33.,.16,14,2);
  for(let i=0;i<81;i++)pt((U()-.5)*15,U()*5,0,1.52,.20+U()*.27,15);
}

// Silvered edge, recessed back rail and small bevels. These vertices use the same
// local frame as the portrait. A card that turns edge-on still has a visible rim.
if(pick.shape==="card"){
  for(let sideIndex=0;sideIndex<4;sideIndex++){
    const sign=sideIndex&1?1:-1,vertical=sideIndex<2;
    const n=vertical?620:540;
    for(let i=0;i<n;i++){
      const s=(i+U())/n*2-1;
      const x=vertical?sign*141:141*s, y=vertical?164*s:164*sign;
      pt(x,y,-17,1.43,.71,16);
      for(let k=0;k<2;k++){
        const z=-1.-U()*15;
        pt(x+N()*.36,y+N()*.36,z,1.45,.08+.16*U(),16);
      }
    }
  }
  for(let i of [-1,1])for(let j of [-1,1])for(let n=0;n<55;n++)
    pt(i*141,j*164,-17*U(),1.5,.65,16);
}


    for(let i=0;i<2480;i++)pt(U()**1.36,0,0,.94+2.65*U()**3,.16+.76*U(),8,i%52===0?1:0);
    pt(0,0,0,89,1.56,9,3);
    pt(0,0,0,41,.9,9,3);
    if(pick.shape==="ball")world();else card();
    for(let i=0;i<470;i++){
      let a=T*U(),r=113+157*U();
      pt(cos(a)*r,sin(a)*r,N()*75,.73+U()**3*3,.17+.49*U(),5,0)
    }
    for(let i=0;i<16;i++){
      let a=T*U(),r=183+67*U();
      pt(cos(a)*r,sin(a)*r,N()*25,5+U()*14,.39+.36*U(),5,1)
    }
  }
  const shade=program(GIFTVERT,FRAG);
  const array=gl.createVertexArray();gl.bindVertexArray(array);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(P),gl.STATIC_DRAW);
  for(let i=0;i<3;i++){gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.enableVertexAttribArray(i)}
  gl.bindVertexArray(null);
  const count=P.length/12;
  function paint(t){
    if(t<4.76)return;
    gl.useProgram(shade.p);gl.uniform1f(shade.t,t);
    gl.uniform1f(shade.scale,scale);gl.uniform1f(shade.drag,bearing);
    gl.bindVertexArray(array);gl.drawArrays(gl.POINTS,0,count);
  }

  paint.dispose=()=>{gl.deleteVertexArray(array);gl.deleteBuffer(buffer);gl.deleteProgram(shade.p)};
  return paint;
}
let paintGift=makeSnowlight(options);
return {draw,resize,turn(n){drag+=n},reset(){drag=0},get rotation(){return drag},
        change(opt){const next=makeSnowlight(opt);paintGift.dispose();paintGift=next},
        get ready(){return gl.getError()===0}};
}
