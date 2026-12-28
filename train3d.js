// The 3D drawing for Train Set's two standing-up views: "table" (looking down at
// the layout from a low angle) and "cab" (riding in the engine). TrainSet.html
// keeps the layout, the train and the straight-down 2D view; this file only draws
// the same pieces, cars and scenery as little solid wooden toys with WebGL2.
// No libraries and nothing to download, so it works offline.
//
// Loaded before TrainSet.html's own script. It uses that page's names (pieces,
// links, geo, routePt, consist, vehPose, scenery, ...) only after T3D.init().
// World units are the page's: x right, y down the screen, plus z up off the table.
"use strict";
const T3D=(()=>{
const PI=Math.PI,TAU=PI*2;
const TOP=8;            // how high the rails' wooden top sits off the table
const RAMP=27,ARCH=58;  // bridge: height at its ends (on ramps) and in the middle, so a train fits underneath
const SLOPE=.4;
let gl=null,cv3=null,ok=false,W3=0,H3=0,dpr=1;

/* ---------- small math ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
// place a mesh: position, turn, optional mirror (a flipped track piece), nose-up pitch, scale
function place(x,y,z,yaw,mirror,pitch,s,sz){
  const c=Math.cos(yaw),n=Math.sin(yaw),cp=Math.cos(pitch||0),sp=Math.sin(pitch||0),m=mirror?-1:1;s=s==null?1:s;sz=sz==null?s:sz;
  return new Float32Array([c*cp*s,n*cp*s,sp*s,0,-n*m*s,c*m*s,0,0,-c*sp*sz,-n*sp*sz,cp*sz,0,x,y,z,1]);
}
function rgb(c){
  if(Array.isArray(c))return c;
  if(c[0]==='#')return[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
  return c.match(/\d+/g).slice(0,3).map(v=>v/255);
}
const mix=(a,b,k)=>{a=rgb(a);b=rgb(b);return a.map((v,i)=>v+(b[i]-v)*k)};
const herm=(a,b,sa,sb,L,d)=>{const t=d/L,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a+(t3-2*t2+t)*L*sa+(3*t2-2*t3)*b+(t3-t2)*L*sb};

/* ---------- mesh builder: triangles with a color and a normal per corner ---------- */
class Mesh{
  constructor(){this.v=[]}
  p(a,n,c){this.v.push(a[0],a[1],a[2],n[0],n[1],n[2],c[0],c[1],c[2])}
  quad(a,b,c,d,na,nb,nc,nd,col){this.p(a,na,col);this.p(b,nb,col);this.p(c,nc,col);this.p(a,na,col);this.p(c,nc,col);this.p(d,nd,col)}
  flat(a,b,c,d,n,col){this.quad(a,b,c,d,n,n,n,n,rgb(col))}
  tri(a,b,c,n,col){col=rgb(col);this.p(a,n,col);this.p(b,n,col);this.p(c,n,col)}
  // a flat shape pulled up from z0 to z1, with a softly rounded top edge
  prism(pts,z0,z1,col,bev,topCol){
    col=rgb(col);const tc=topCol?rgb(topCol):col,n=pts.length,N=[];let cx=0,cy=0;for(const p of pts){cx+=p[0]/n;cy+=p[1]/n}
    for(let i=0;i<n;i++){const a=pts[(i+n-1)%n],b=pts[(i+1)%n];let nx=b[1]-a[1],ny=a[0]-b[0];if(nx*(pts[i][0]-cx)+ny*(pts[i][1]-cy)<0){nx=-nx;ny=-ny}N.push(norm([nx,ny,0]))}
    const b=bev||0,zb=z1-b,up=[0,0,1],inn=pts.map((p,i)=>[p[0]-N[i][0]*b,p[1]-N[i][1]*b,z1]);
    for(let i=0;i<n;i++){const j=(i+1)%n,P=pts[i],Q=pts[j];
      this.quad([P[0],P[1],z0],[Q[0],Q[1],z0],[Q[0],Q[1],zb],[P[0],P[1],zb],N[i],N[j],N[j],N[i],col);
      if(b)this.quad([P[0],P[1],zb],[Q[0],Q[1],zb],inn[j],inn[i],N[i],N[j],up,up,tc);
      this.p(inn[i],up,tc);this.p(inn[j],up,tc);this.p([cx,cy,z1],up,tc)}
  }
  box(x0,y0,x1,y1,r,z0,z1,col,bev,topCol){
    r=Math.max(.01,Math.min(r,(x1-x0)/2,(y1-y0)/2));const P=[],n=r>14?8:r>1?4:1;
    for(const [cx,cy,a] of [[x1-r,y1-r,0],[x0+r,y1-r,1],[x0+r,y0+r,2],[x1-r,y0+r,3]])for(let i=0;i<=n;i++){const t=(a+i/n)*PI/2;P.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r])}
    this.prism(P,z0,z1,col,bev==null?Math.min(1.5,(z1-z0)/3):bev,topCol);
  }
  // a turned shape (cylinder, cone, dome): prof = [[along, radius], ...] round an axis through o
  lathe(prof,o,ax,seg,col){
    col=rgb(col);
    const at=(t,r,a)=>{const u=Math.cos(a)*r,w=Math.sin(a)*r;return ax==='x'?[o[0]+t,o[1]+u,o[2]+w]:ax==='y'?[o[0]+u,o[1]+t,o[2]+w]:[o[0]+u,o[1]+w,o[2]+t]};
    const nn=(dt,dr,a)=>{const l=Math.hypot(dt,dr)||1,rr=dt/l,aa=-dr/l,u=Math.cos(a)*rr,w=Math.sin(a)*rr;return ax==='x'?[aa,u,w]:ax==='y'?[u,aa,w]:[u,w,aa]};
    for(let k=0;k+1<prof.length;k++){const [t0,r0]=prof[k],[t1,r1]=prof[k+1];
      for(let i=0;i<seg;i++){const a=i/seg*TAU,b=(i+1)/seg*TAU,na=nn(t1-t0,r1-r0,a),nb=nn(t1-t0,r1-r0,b);
        this.quad(at(t0,r0,a),at(t0,r0,b),at(t1,r1,b),at(t1,r1,a),na,nb,nb,na,col)}}
  }
  cyl(o,ax,L,r,col,b,seg){b=b==null?Math.min(1.2,r/3):b;this.lathe([[0,0],[0,r-b],[b,r],[L-b,r],[L,r-b],[L,0]],o,ax,seg||16,col)}
  ball(x,y,z,rx,ry,rz,col,seg){
    col=rgb(col);const n=seg||14,m=Math.ceil(n*.6);
    const f=(i,j)=>{const a=i/n*TAU,b=(j/m-.5)*PI,u=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];return[[x+u[0]*rx,y+u[1]*ry,z+u[2]*rz],norm([u[0]/rx,u[1]/ry,u[2]/rz])]};
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const A=f(i,j),B=f(i+1,j),C=f(i+1,j+1),D=f(i,j+1);this.quad(A[0],B[0],C[0],D[0],A[1],B[1],C[1],D[1],col)}
  }
  // a pitched roof, ridge along x, with a little thickness
  roof(x0,y0,x1,y1,zb,zt,colA,colB,wall){
    const ym=(y0+y1)/2,h=zt-zb,hy=(y1-y0)/2,l=Math.hypot(h,hy),na=[0,-h/l,hy/l],nb=[0,h/l,hy/l],th=2.4;
    this.flat([x0,y0,zb],[x1,y0,zb],[x1,ym,zt],[x0,ym,zt],na,colA);this.flat([x0,y1,zb],[x1,y1,zb],[x1,ym,zt],[x0,ym,zt],nb,colB);
    this.flat([x0,y0,zb-th],[x1,y0,zb-th],[x1,y0,zb],[x0,y0,zb],[0,-1,0],colA);this.flat([x0,y1,zb-th],[x1,y1,zb-th],[x1,y1,zb],[x0,y1,zb],[0,1,0],colB);
    this.flat([x0,y0,zb-th],[x1,y0,zb-th],[x1,y1,zb-th],[x0,y1,zb-th],[0,0,-1],colB);
    for(const [x,n] of [[x0,-1],[x1,1]]){this.tri([x,y0,zb],[x,y1,zb],[x,ym,zt],[n,0,0],colB);this.flat([x,y0,zb-th],[x,y1,zb-th],[x,y1,zb],[x,y0,zb],[n,0,0],colB);
      if(wall){const e=n*.3,k=.72;this.tri([x+e,ym-hy*k,zb+.6],[x+e,ym+hy*k,zb+.6],[x+e,ym,zb+h*k+.6],[n,0,0],wall)}}
  }
  done(){
    const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),gl.STATIC_DRAW);
    for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
    gl.bindVertexArray(null);return{vao,buf,n:this.v.length/9};
  }
}
const cache=new Map();
function mesh(k,fn){let m=cache.get(k);if(!m){const b=new Mesh();fn(b);m=b.done();cache.set(k,m)}return m}

/* ---------- how high the track runs ---------- */
// A bridge climbs to let a train pass underneath. A straight or curve joined to it
// becomes its ramp, so the climb is long and gentle; anything else stays flat.
const rampable=p=>!!p&&(p.t==='straight'||p.t==='curve');
function ends(p){
  if(p.id<0||!byId.has(p.id))return[0,0];
  const nb=k=>{const L=links.get(key(p.id,k));return L&&byId.get(L.id)};
  if(p.t==='bridge')return[rampable(nb(0))?RAMP:0,rampable(nb(1))?RAMP:0];
  if(rampable(p))return[0,1].map(k=>{const n=nb(k);return n&&n.t==='bridge'?RAMP:0});
  return[0,0];
}
function lift(t,e,L,d){
  if(t==='bridge'){const h=L/2;return d<h?herm(e[0],ARCH,e[0]?SLOPE:0,0,h,d):herm(ARCH,e[1],0,e[1]?-SLOPE:0,h,d-h)}
  return e[0]||e[1]?herm(e[0],e[1],e[0]?-SLOPE:0,e[1]?SLOPE:0,L,d):0;
}
const zOn=(p,r,d)=>TOP+lift(p.t,ends(p),geo(p.t).routes[r].len,d);

/* ---------- track pieces (in the piece's own place: starts at 0,0 heading +x) ---------- */
function pieceMesh(p){
  const e=ends(p),t=p.t,G=geo(t),open=p.id<0?[]:G.conns.map((c,k)=>links.has(key(p.id,k))?0:1);
  const k='p'+t+'|'+e+'|'+open+'|'+(t==='switch'?p.lever:0);
  return mesh(k,b=>{
    const hw=TW/2,top=t==='bridge'?WOOD.bridge:WOOD.top,plain=G.routes.length>1,climb=e[0]||e[1]||t==='bridge';
    const gr=(a,z,gc)=>({a,z,gc});
    G.routes.forEach((r,ri)=>{
      const n=climb?24:t==='curve'||(t==='switch'&&ri)?12:1,st=[];
      for(let i=0;i<=n;i++){const d=r.len*i/n,o=r.pt(d);st.push({x:o.x,y:o.y,c:Math.cos(o.h),s:Math.sin(o.h),d,z:lift(t,e,r.len,d)})}
      const P=(q,off,z)=>[q.x-q.s*off,q.y+q.c*off,z+q.z],side=(q,s)=>[-q.s*s,q.c*s,0];
      // across the top: [offset, height] pairs; the grooves are cut in, except where two ways overlap
      const prof=plain?[[-hw+1,TOP],[hw-1,TOP]]:[[-hw+1,TOP],[-GROOVE-3,TOP],[-GROOVE-3,TOP-2.4],[-GROOVE+3,TOP-2.4],[-GROOVE+3,TOP],[GROOVE-3,TOP],[GROOVE-3,TOP-2.4],[GROOVE+3,TOP-2.4],[GROOVE+3,TOP],[hw-1,TOP]];
      const tc=rgb(top),ec=rgb(WOOD.edge),gc=rgb(WOOD.groove),dg=mix(WOOD.groove,'#6b4a24',.3);
      for(let i=0;i<n;i++){const A=st[i],B=st[i+1];
        const sl=(B.z-A.z)/(B.d-A.d),un=q=>norm([-sl*q.c,-sl*q.s,1]),ua=un(A),ub=un(B);
        for(let j=0;j+1<prof.length;j++){const [o0,z0]=prof[j],[o1,z1]=prof[j+1];
          if(o0===o1){const s=z1<z0?1:-1;b.quad(P(A,o0,z0),P(B,o0,z0),P(B,o1,z1),P(A,o1,z1),side(A,s),side(B,s),side(B,s),side(A,s),dg)}
          else b.quad(P(A,o0,z0),P(B,o0,z0),P(B,o1,z1),P(A,o1,z1),ua,ub,ub,ua,z0<TOP?gc:tc)}
        for(const s of [-1,1]){
          const na=side(A,s),nb=side(B,s),up=[0,0,1];
          b.quad(P(A,s*hw,TOP-1),P(B,s*hw,TOP-1),P(B,s*(hw-1),TOP),P(A,s*(hw-1),TOP),na,nb,up,up,tc);
          // the side goes down to the table (a solid ramp), or to the arch of a bridge
          const und=q=>{if(t!=='bridge')return 0;const u=Math.abs(q.d-r.len/2)/40;return u>=1?0:Math.min(TOP+q.z-6,ARCH*.86*Math.sqrt(1-u*u*u*u))};
          const lo=q=>[q.x-q.s*s*hw,q.y+q.c*s*hw,und(q)];
          b.quad(lo(A),lo(B),P(B,s*hw,TOP-1),P(A,s*hw,TOP-1),na,nb,nb,na,ec);
          if(t==='bridge'){
            if(s>0&&(und(A)>0||und(B)>0)){const L=q=>[q.x+q.s*hw,q.y-q.c*hw,und(q)];b.quad(lo(A),lo(B),L(B),L(A),[0,0,-1],[0,0,-1],[0,0,-1],[0,0,-1],dg)}
            // a low rail along each edge of the bridge
            const o0=s*(hw-3),o1=s*hw,rh=TOP+5,rc=rgb('#c99a5e');
            b.quad(P(A,o0,TOP),P(B,o0,TOP),P(B,o0,rh),P(A,o0,rh),side(A,-s),side(B,-s),side(B,-s),side(A,-s),rc);
            b.quad(P(A,o1,TOP-1),P(B,o1,TOP-1),P(B,o1,rh),P(A,o1,rh),na,nb,nb,na,rc);
            b.quad(P(A,o0,rh),P(B,o0,rh),P(B,o1,rh),P(A,o1,rh),ua,ub,ub,ua,rgb('#d9ae74'))}
        }
        if(plain){const on=t==='cross'||ri===p.lever,z=TOP+(on?.4:.2),c=on?gc:mix(WOOD.top,WOOD.groove,.4);
          for(const o of [-GROOVE,GROOVE])b.quad(P(A,o-2.75,z),P(B,o-2.75,z),P(B,o+2.75,z),P(A,o+2.75,z),ua,ub,ub,ua,c)}
      }
    });
    // closed ends of the wood, a thin seam at each joint, a round peg at each open end
    G.conns.forEach((c,i)=>{const u=[Math.cos(c.h),Math.sin(c.h),0],v=[-u[1],u[0]],z=TOP+(i<2?e[i]||0:0),at=(o,f,zz)=>[c.x+v[0]*o+u[0]*f,c.y+v[1]*o+u[1]*f,zz];
      b.flat(at(-hw+.5,-.2,0),at(hw-.5,-.2,0),at(hw-.5,-.2,z-2.6),at(-hw+.5,-.2,z-2.6),u,WOOD.edge);
      for(const s of [[-hw+1,-GROOVE-3],[-GROOVE+3,GROOVE-3],[GROOVE+3,hw-1]])b.flat(at(s[0],-.9,z+.15),at(s[1],-.9,z+.15),at(s[1],0,z+.15),at(s[0],0,z+.15),[0,0,1],WOOD.seam);
      if(open[i]){const o=at(0,12,0);b.lathe([[0,7.5],[z-1.5,7.5],[z-.5,6.5],[z-.5,0]],o,'z',18,WOOD.edge);
        b.flat(at(-3.5,-1,z-.8),at(3.5,-1,z-.8),at(3.5,8,z-.8),at(-3.5,8,z-.8),[0,0,1],WOOD.edge)}
    });
    if(t==='station')stationMesh(b);
    if(t==='tunnel')tunnelMesh(b);
  });
}
const GLASS='#cfe0e4',DARK='#47423e';
function stationMesh(b){
  const L=2*S,y0=TW/2+3,m=L/2;
  b.box(18,y0,L-18,y0+46,5,0,9,'#e4d7bf',1.5,'#efe5d3');b.box(20,y0+1,L-20,y0+4,1,9,9.3,'#d8c8ab',0);
  b.box(m-34,y0+13,m+34,y0+41,2,9,29,'#f4ead6',0);
  b.roof(m-40,y0+8,m+40,y0+46,29,43,'#c4644a','#ad5440','#f4ead6');
  for(const [y,s] of [[y0+13,-1],[y0+41,1]]){const w=(a,c,z0,z1,col)=>b.box(a,Math.min(y,y+s*.8),c,Math.max(y,y+s*.8),.2,z0,z1,col,0);
    w(m-7,m+7,9,24,'#8a5a3a');w(m-27,m-14,14,24,GLASS);w(m+14,m+27,14,24,GLASS)}
  b.box(m+20,y0+17,m+27,y0+24,1,34,47,'#9c8b7a');
  for(const x of [30,L-54]){b.box(x,y0+9,x+24,y0+16,1,12,14,'#a9794a');b.box(x+2,y0+10,x+5,y0+15,.5,9,12,'#7d5a38');b.box(x+19,y0+10,x+22,y0+15,.5,9,12,'#7d5a38')}
  b.cyl([L-28,y0+28,9],'z',27,1.4,DARK);b.ball(L-28,y0+28,38,4,4,4.4,'#f3d98f');
}
function tunnelMesh(b){
  // a green hill with an arched hole a train fits through
  const n=20,iw=26,ih=30,grn=['#7fa86c','#94ba80'];
  const inn=[],out=[];
  for(let i=0;i<=n;i++){const a=PI*(1-i/n),y=Math.cos(a),z=Math.sin(a);inn.push([y*iw,i===0||i===n?0:ih+z*iw]);out.push([y,z])}
  const F=[[4,.8],[10,.9],[22,.98],[50,1.02],[78,.98],[90,.9],[96,.8]],P=(f,o)=>[f[0],o[0]*52*f[1],o[1]*76*f[1]];
  for(let k=0;k+1<F.length;k++)for(let i=0;i<n;i++){const A=F[k],B=F[k+1],o=out[i],q=out[i+1];
    const N=(f,o)=>norm([(f[0]-50)/90,o[0]/52*60,o[1]/76*60+.12]);
    b.quad(P(A,o),P(B,o),P(B,q),P(A,q),N(A,o),N(B,o),N(B,q),N(A,q),mix(grn[0],grn[1],(o[1]+q[1])/2))}
  for(let i=0;i<n;i++){const a=inn[i],c=inn[i+1],nn=norm([0,-(a[0]+c[0])/2,-((a[1]+c[1])/2-ih)*(a[1]+c[1]>2*ih?1:0)-.01]);
    b.quad([2,a[0],a[1]],[98,a[0],a[1]],[98,c[0],c[1]],[2,c[0],c[1]],nn,nn,nn,nn,rgb('#8d7a63'))}
  // stone doorways
  for(const [x,s] of [[2,-1],[98,1]]){const xb=x-s*7,ow=iw+7;const oz=i=>{const a=PI*(1-i/n);return[Math.cos(a)*ow,i===0||i===n?0:ih+Math.sin(a)*ow]};
    for(let i=0;i<n;i++){const a=inn[i],c=inn[i+1],A=oz(i),C=oz(i+1),nn=norm([0,A[0]+C[0],Math.max(0,A[1]+C[1]-2*ih)]);
      b.flat([x,a[0],a[1]],[x,c[0],c[1]],[x,C[0],C[1]],[x,A[0],A[1]],[s,0,0],'#cfc6b4');
      b.flat([x,A[0],A[1]],[x,C[0],C[1]],[xb,C[0],C[1]],[xb,A[0],A[1]],nn,'#c2b8a4')}
    for(let i=0;i<n;i++){const a=inn[i],c=inn[i+1],f=F[s<0?0:F.length-1],o=P(f,out[i]),q=P(f,out[i+1]);b.flat([f[0],a[0],a[1]],[f[0],c[0],c[1]],q,o,[s,0,0],'#83ab70')}}
  b.ball(38,-24,63,9,8,6,'#6f975f');b.ball(64,30,56,7,7,6,'#6f975f');b.ball(56,-4,76,8,8,5,'#a3c48c');
}

/* ---------- engines and cars: x along the track, z=0 on the rails ---------- */
function vehMesh(kind,colName,cab){
  return mesh('v'+kind+'|'+colName+'|'+(cab?1:0),b=>{
    const L=VK[kind].len,x0=-L/2,x1=L/2,c=PAINT[colName]||colName,dk=shade(c,-.25),lt=shade(c,.25),IRON='#45403c',SOOT='#2c2826';
    for(const f of L>64?[-.34,0,.34]:[-.3,.3])for(const s of [-1,1]){b.cyl([f*L,s*9-2,2.6],'y',4,4.8,'#3a3431',.8);b.cyl([f*L,s*14.2-.6,3.6],'y',1.2,3.4,'#6a625b',.3)}
    b.box(x0,-13,x1,13,4,2.5,7,IRON,1);
    for(const s of [-1,1])b.cyl([s>0?x1:x0-3,0,5],'x',3,3.4,'#2f2a28');
    const pane=(xa,xb,y,za,zb,col)=>{const s=Math.sign(y);b.box(xa,Math.min(y,y+s*.7),xb,Math.max(y,y+s*.7),.3,za,zb,col||GLASS,0)};
    const front=(x,ya,yb,za,zb,s,col)=>b.box(Math.min(x,x+s*.7),ya,Math.max(x,x+s*.7),yb,.3,za,zb,col||GLASS,0);
    if(kind==='steam'||kind==='tank'){
      const tank=kind==='tank',cx=x0+L*(tank?.36:.33),r=8.6,z=14;
      b.cyl([cx-1,0,z],'x',x1-4-cx,r,tank?dk:c,1.5,cab?40:22);b.cyl([x1-9,0,z],'x',5,r+.5,SOOT,1,cab?40:22);b.cyl([x1-4.3,0,z],'x',1.2,4.6,'#57524d',.4);
      for(const f of [.2,.52])b.cyl([cx+(x1-cx)*f,0,z],'x',2,r+.5,dk,.2,cab?40:22);
      if(tank)for(const s of [-1,1])b.box(cx,s>0?6:-13,x1-14,s>0?13:-6,2.5,7,17,c);
      // from the driver's seat the chimney is slimmer and the brass dome is a small bell, so the track ahead shows
      b.lathe(cab?[[0,2.8],[4,2.6],[4.8,3.6],[6.4,3.6],[6.4,2.4],[5,0]]:[[0,4],[7,3.6],[8,5.4],[10.5,5.4],[10.5,3.6],[9,0]],[x1-(cab?9:13),0,z+(cab?6.6:4.6)],'z',cab?28:16,SOOT);
      if(cab)b.ball(cx+(x1-cx)*.5,0,z+8,2.6,2.6,2.6,'#d9b45a',20);
      else b.lathe([[0,4.6],[4,4.6],[6.4,3.2],[7.2,0]],[cx+(x1-cx)*.4,0,z+4.4],'z',16,'#d9b45a');
      b.ball(x1-2.6,0,z+5.5,1.6,2.4,2.4,'#f3e0a4',10);
      if(!cab){b.box(x0+2,-13,cx,13,2.5,7,25,c,.5);b.box(x0-.5,-15,cx+2.5,15,4,25,29,lt,2.2);
        for(const s of [-1,1])pane(x0+7,cx-5,s*13,14,22);front(cx,-10,-4.5,17,23.5,1);front(cx,4.5,10,17,23.5,1);front(x0+2,-8,8,15,22,-1)}
    }else if(kind==='diesel'){
      if(cab)b.box(x0+2,-12.5,x1-2,12.5,6,7,20,c,4);
      else{b.box(x0+2,-12.5,x1-2,12.5,6,7,26,c,4);b.box(x0+6,-7,x1-26,7,2,25.6,28,dk,1);
        front(x1-2.4,-9,9,16,23,1,'#3c4650');for(const s of [-1,1]){pane(x1-17,x1-8,s*12.5,15,22,'#3c4650');for(let x=x0+10;x<x1-28;x+=8)pane(x,x+4,s*12.5,15,21,lt)}}
      b.box(x0+4,-13.2,x1-6,13.2,3,10,12.5,'#e3b443',.4);b.ball(x1-2.6,-7,11.5,1.4,2.2,2.2,'#f3e0a4',10);b.ball(x1-2.6,7,11.5,1.4,2.2,2.2,'#f3e0a4',10);
    }else if(kind==='coal'){
      b.box(x0+1,-13,x1-1,13,3,7,18,c);
      for(const [fx,fy,s] of [[-.32,-.5,1],[-.05,-.45,1.1],[.27,-.5,1],[-.18,0,1.35],[.13,.05,1.4],[-.34,.48,1],[0,.5,1],[.3,.45,1.05],[.36,0,.9],[-.38,0,.9]])b.ball(fx*L,fy*15,17.6,6*s,5.4*s,4.4*s,s>1.2?'#57524d':'#3c3835',7);
    }else if(kind==='passenger'){
      b.box(x0+1,-13,x1-1,13,4,7,24,c,.5);b.box(x0-.5,-14.2,x1+.5,14.2,5,24,28.5,lt,3);
      for(const s of [-1,1])for(let i=0;i<4;i++){const x=x0+8+i*(L-16)/4;pane(x+1.5,x+(L-16)/4-1.5,s*13,14,21.5,'#f6ecc9')}
    }else if(kind==='box'){
      b.box(x0+1,-13,x1-1,13,1.5,7,25,c,.5);b.box(x0,-14,x1,14,2,25,28,lt,1.4);
      for(const s of [-1,1]){pane(-9,9,s*13,8.5,23.5,lt);pane(-.6,.6,s*13.6,8.5,23.5,dk);for(const x of [-24,-17,15,22])pane(x,x+1.4,s*13,8.5,24,dk)}
    }else if(kind==='logs'){
      b.box(x0+1,-13,x1-1,13,2,7,9.5,c);
      for(const [y,z] of [[-8.6,13.8],[0,13.8],[8.6,13.8],[-4.3,21],[4.3,21]]){b.cyl([x0+4,y,z],'x',L-8,4.4,'#95633a',.6,14);for(const x of [x0+3.6,x1-4.6])b.cyl([x,y,z],'x',1,3.6,'#e2c08f',.2,14)}
      for(const x of [x0+14,x1-14])for(const s of [-1,1])b.box(x-1.3,s*13.2-1.2,x+1.3,s*13.2+1.2,.5,7,20,dk,.4);
    }else if(kind==='tanker'){
      for(const x of [x0+11,x1-11])b.box(x-3,-9,x+3,9,1,6,12,IRON);
      b.lathe([[0,0],[.4,6],[2,9],[5,10.6],[L-13,10.6],[L-10,9],[L-8.4,6],[L-8,0]],[x0+4,0,17.4],'x',24,c);
      for(const x of [x0+13,x1-14.6])b.cyl([x,0,17.4],'x',1.6,11,dk,.2,24);b.cyl([0,0,26],'z',4,4.6,lt);
    }else if(kind==='animals'){
      b.box(x0+1,-13,x1-1,13,2,7,9,'#e3d3a8');
      for(const s of [-1,1])for(const z of [11,16,21])b.box(x0+1,s*12.2-.8,x1-1,s*12.2+.8,.5,z,z+2.4,c,.5);
      for(const s of [-1,1])for(const z of [11,16,21])b.box(s*(x1-1.8)-.8,-12,s*(x1-1.8)+.8,12,.5,z,z+2.4,c,.5);
      for(const f of [-.47,0,.47])for(const s of [-1,1])b.box(f*L-1.4,s*12.4-1.4,f*L+1.4,s*12.4+1.4,.5,9,25,dk,.6);
      for(const [x,y] of [[-13,-3],[12,3]]){for(const [dx,dy,dz] of [[-5,0,0],[0,-3,1],[5,0,0],[0,3,1],[0,0,3]])b.ball(x+dx,y+dy,16+dz,5,4.6,4.6,'#fbf6ea',10);b.ball(x+10,y,20,3.6,2.8,3,'#3d3833',10)}
    }else if(kind==='barrels'){
      b.box(x0+1,-13,x1-1,13,2,7,10.5,c);
      for(const fx of [-.27,0,.27])for(const y of [-6.4,6.4]){b.lathe([[0,5],[7,6.3],[14,5],[14,0]],[fx*L,y,10],'z',14,'#a8743f');for(const z of [3,10])b.lathe([[0,6],[1.6,6]],[fx*L,y,10+z],'z',14,'#6f4a29');b.cyl([fx*L,y,23.2],'z',.9,4,'#c08a52',.2)}
    }else if(kind==='caboose'){
      b.box(x0+4,-12.5,x1-4,12.5,2,7,22,c,.5);b.box(x0,-14,x1,14,4,22,25,lt,1.6);b.box(-9,-9,9,9,2,25,30,c,.3);b.box(-11,-11,11,11,3,30,32,lt,1.2);
      for(const s of [-1,1]){pane(-17,-8,s*12.5,12.5,19.5,'#f6ecc9');pane(8,17,s*12.5,12.5,19.5,'#f6ecc9');pane(-5,5,s*9,26,29,GLASS)}b.cyl([x1-11,0,24],'z',7,2,SOOT);
    }
  });
}

/* ---------- scenery ---------- */
const TALL={tree:78,pine:80,house:54,barn:62,pond:4,hill:26,cow:26,sheep:22,duck:14,flowers:12,rocks:18,windmill:104};
function legs(b,xs,ys,h,r,col){for(const x of xs)for(const y of ys)b.cyl([x,y,0],'z',h,r,col,.3,10)}
const SCEN3={
  tree(b){b.lathe([[0,6],[3,4.6],[34,4]],[0,0,0],'z',12,'#94683f');b.ball(0,0,48,27,27,24,'#6f9e5c',20);b.ball(-9,5,58,17,17,15,'#86b36f',16);b.ball(12,8,42,14,14,12,'#5f8f50',14);b.ball(-3,-12,46,15,14,13,'#5f8f50',14)},
  pine(b){b.cyl([0,0,0],'z',14,4.5,'#94683f');for(const [z,r,h,c] of [[10,26,32,'#4c7a53'],[28,20,28,'#558659'],[46,14,28,'#5f8f63']])b.lathe([[0,0],[0,r-1],[1.5,r],[h,0]],[0,0,z],'z',20,c)},
  house(b){b.box(-27,-20,27,20,1,0,28,'#f0e6d2',0);b.roof(-32,-26,32,26,28,52,'#c4644a','#ad5440','#f0e6d2');b.box(12,-15,20,-7,1,34,56,'#9c8b7a');
    for(const [y,s] of [[-20,-1],[20,1]]){const w=(x0,x1,z0,z1,c)=>b.box(x0,Math.min(y,y+s),x1,Math.max(y,y+s),.3,z0,z1,c,0);w(-5,5,0,17,'#6f8fa0');w(-21,-11,10,20,GLASS);w(11,21,10,20,GLASS)}
    for(const s of [-1,1])b.box(s*27-.8,-6,s*27+.8,6,.3,10,21,GLASS,0)},
  barn(b){b.box(-32,-24,32,24,1,0,32,'#b4493b',0);b.roof(-38,-30,38,30,32,60,'#a8564a','#8f3a30','#b4493b');
    for(const [y,s] of [[-24,-1],[24,1]]){const w=(x0,x1,z0,z1,c,d)=>b.box(x0,Math.min(y,y+s*d),x1,Math.max(y,y+s*d),.3,z0,z1,c,0);
      w(-13,13,0,25,'#f3ead8',.8);w(-11,-.8,0,23,'#9e3f33',1.4);w(.8,11,0,23,'#9e3f33',1.4);w(-27,-18,12,21,'#f3ead8',.8);w(18,27,12,21,'#f3ead8',.8)}
    for(const s of [-1,1])b.box(s*32-.9,-10,s*32+.9,10,.3,0,24,'#f3ead8',0)},
  pond(b){b.box(-64,-42,64,42,42,0,1.8,'#e8dcbf',1);b.box(-58,-36,58,36,36,1,2.2,'#8fbfd0',0);b.box(-44,-24,14,-8,8,2,2.4,'#a9d0dc',0);b.cyl([34,16,2],'z',1,7,'#7fae6c',.3);b.cyl([-30,20,2],'z',1,5,'#7fae6c',.3);
    for(const [x,y,h] of [[-52,-12,17],[-55,-7,13],[50,-20,15]]){b.cyl([x,y,1],'z',h,.8,'#7f9f5c',.1,6);b.cyl([x,y,h],'z',6,1.8,'#8a5f3c',.6,8)}},
  hill(b){b.lathe([[0,1],[8,.95],[16,.78],[22,.5],[25,.22],[25.6,0]].map(([z,r])=>[z,r*52]),[0,0,0],'z',30,'#9cc085')},
  duck(b){b.ball(0,0,3,8,5.4,4,'#fbf8f0',14);b.ball(-7,0,5,3,2.4,2,'#fbf8f0',8);b.ball(6,0,8.6,3.6,3.4,3.6,'#5f8f63',12);b.box(8.6,-1.5,12.6,1.5,1,7.4,8.8,'#e3a24a',.4)},
  flowers(b){for(const [x,y,c,h] of [[-10,-6,'#e7a1b0',9],[6,-10,'#f4f0e6',11],[10,6,'#e3c04a',8],[-4,9,'#e7a1b0',10],[0,0,'#b49fd0',12]]){b.cyl([x,y,0],'z',h,.7,'#7fa86c',.1,6);b.ball(x+3,y,2.5,3,1.4,1.2,'#7fa86c',6);
    for(let k=0;k<5;k++){const t=k/5*TAU;b.ball(x+Math.cos(t)*3,y+Math.sin(t)*3,h,2.7,2.7,1.2,c,8)}b.ball(x,y,h+.6,1.8,1.8,1.5,c==='#e3c04a'?'#f4f0e6':'#e3b443',8)}},
  rocks(b){b.ball(-6,2,3,11,10,10,'#a9a49b',9);b.ball(8,-3,2,9,8,8,'#bdb8ae',8);b.ball(4,9,1,6,5,5,'#9b968d',7)},
  windmill(b){b.lathe([[0,17],[4,16],[60,10],[60,0]],[0,0,0],'z',20,'#efe6d6');b.lathe([[0,0],[0,12.5],[2,12.5],[14,3],[15,0]],[0,0,60],'z',20,'#9c5b45');b.box(-5,14,5,17,.5,0,16,'#8a5a3a',.3);b.box(-3.5,11.5,3.5,14.5,.5,34,43,GLASS,.3);b.cyl([0,8,64],'y',10,2.2,DARK)}
};
const cowBody=b=>{b.ball(0,0,14,17,9.4,8.6,'#f6f2ea',18);legs(b,[-10,10],[-5,5],9,2.2,'#e9e3d6');b.ball(-6,-5,17,6.4,5,5.4,'#3d3833',10);b.ball(5,6,16,5.6,3.8,4.4,'#3d3833',10);b.ball(-11,5,15,4,4,4,'#3d3833',10);b.cyl([-18,0,9],'z',9,.9,'#6b625a',.2,6)};
const cowHead=b=>{b.ball(4,0,3,7,5,5.4,'#f6f2ea',14);b.ball(9,0,1.4,3.6,4.2,3.6,'#e7b3a8',12);for(const s of [-1,1]){b.ball(2,s*6,5,1.8,3.2,1.6,'#3d3833',8);b.ball(6.6,s*3.6,5.4,.9,.9,1.1,'#2c2826',6)}};
const sheepBody=b=>{for(const [x,y,z] of [[-6,-3,12],[0,-5,12],[6,-3,12],[-6,4,12],[0,5,12],[6,4,12],[-3,0,15.6],[4,0,15.4],[-9,0,12.6]])b.ball(x,y,z,6.2,5.6,5.6,'#fbf6ea',10);legs(b,[-6,6],[-4,4],9,1.6,'#3d3833')};
const sheepHead=b=>{b.ball(4,0,2,5.4,3.8,4.2,'#3d3833',12);b.ball(0,0,5,4,4,3,'#fbf6ea',10);for(const s of [-1,1])b.ball(2,s*4.4,3,1.4,2.4,1.2,'#3d3833',8)};
const blades=b=>{for(let k=0;k<4;k++){const a=k*PI/2,u=[Math.cos(a),0,Math.sin(a)],v=[-u[2],0,u[0]],at=(r,o,y)=>[u[0]*r+v[0]*o,y,u[2]*r+v[2]*o];
  for(const [y,n] of [[0,-1],[1.6,1]]){b.flat(at(3,-1.2,y),at(42,-1.2,y),at(42,8,y),at(8,8,y),[0,n,0],'#ede3d0');for(let r=11;r<42;r+=8)b.flat(at(r,0,y+n*.2),at(r+1.2,0,y+n*.2),at(r+1.2,7,y+n*.2),at(r,7,y+n*.2),[0,n,0],'#bba98c')}}
  b.cyl([0,-1,0],'y',4,3.4,DARK)};

/* ---------- shaders ---------- */
const HEAD=`#version 300 es
precision highp float;precision highp sampler2DShadow;
`;
const LIT=`uniform mat4 uLM;uniform sampler2DShadow uSh;uniform vec3 uFog;uniform vec2 uFogD;uniform vec3 uEye;
float sun(vec3 w,vec3 n){vec4 q=uLM*vec4(w+n*1.2,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;
  float t=1.4/2048.,r=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=texture(uSh,vec3(s.xy+vec2(i,j)*t,s.z-.0012));return r/9.;}
vec3 fog(vec3 c,vec3 w){return mix(c,uFog,smoothstep(uFogD.x,uFogD.y,distance(w,uEye)));}
`;
const LIGHT=norm([-.5,.3,.82]),LV='vec3('+LIGHT.map(v=>v.toFixed(4))+')';
const SRC={
  toy:[`in vec3 aP;in vec3 aN;in vec3 aC;uniform mat4 uVP,uM;out vec3 vN,vC,vW;void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*w;}`,
    LIT+`in vec3 vN,vC,vW;uniform float uA;out vec4 o;void main(){vec3 n=normalize(vN);float d=max(dot(n,${LV}),0.);
    float l=.64+.06*n.z+.37*d*mix(.42,1.,sun(vW,n));o=vec4(fog(vC*l,vW),1.)*uA;}`],
  dark:[`in vec3 aP;in vec3 aN;in vec3 aC;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}`,`out vec4 o;void main(){o=vec4(1.);}`],
  // the table top, drawn from its position so it never runs out
  table:[`in vec3 aP;uniform mat4 uVP;uniform vec3 uEye;out vec3 vW;void main(){vW=vec3(aP.xy*9000.+uEye.xy,0.);gl_Position=uVP*vec4(vW,1.);}`,
    LIT+`in vec3 vW;uniform vec3 uBg;uniform int uKind;uniform float uGrain;out vec4 o;
    float line(float v,float w){float f=fwidth(v),d=abs(v);return (1.-smoothstep(w*.5,w*.5+f,d))*min(1.,w/max(f,.001));}
    void main(){vec3 c=uBg;
      if(uKind==0){float y=vW.y,p=mod(y+75.,150.)-75.;c=mix(c,vec3(.55,.39,.22),line(p,2.6)*.16);
        float k=floor(y/37.5+.5),g=y-k*37.5-sin(vW.x*.013+k*1.7)*5.;c=mix(c,vec3(.55,.39,.22),line(g,1.6)*.09);}
      else{vec2 p=mod(vW.xy+30.,60.)-30.;c=mix(c,uKind==1?vec3(.31,.43,.24):vec3(.31,.37,.43),max(line(p.x,1.6),line(p.y,1.6))*.09);}
      c*=.82+.18*sun(vW,vec3(0.,0.,1.));o=vec4(fog(c,vW),1.);}`],
  // a pale sky with a row of soft far-off hills, seen only from the cab
  sky:[`in vec3 aP;uniform mat3 uRay;out vec3 vD;void main(){vD=uRay*vec3(aP.xy,1.);gl_Position=vec4(aP.xy,.9999,1.);}`,
    `in vec3 vD;uniform vec3 uFog;out vec4 o;void main(){vec3 d=normalize(vD);float a=atan(d.y,d.x),h=d.z;
      vec3 c=mix(uFog,vec3(.76,.85,.89),smoothstep(0.,.42,h));
      float far=.052+.02*sin(a*3.+.6)+.012*sin(a*7.+2.),near=.03+.014*sin(a*5.+3.)+.008*sin(a*11.),e=.0022;
      c=mix(c,vec3(.79,.85,.80),1.-smoothstep(far-e,far+e,h));c=mix(c,vec3(.75,.83,.73),1.-smoothstep(near-e,near+e,h));
      o=vec4(mix(uFog,c,smoothstep(-.004,.012,h)),1.);}`],
  // steam and the soft glowing rings: flat see-through color, u = 0..1 across a disc
  glow:[`in vec3 aP;in vec3 aN;in vec3 aC;uniform mat4 uVP;out vec4 vC;out vec2 vU;void main(){vU=aC.xy;vC=vec4(aN,aC.z);gl_Position=uVP*vec4(aP,1.);}`,
    `in vec4 vC;in vec2 vU;out vec4 o;void main(){float a=vC.a*(1.-smoothstep(.72,1.,length(vU)));o=vec4(vC.rgb*a,a);}`]
};
let PR={},plane=null,shTex=null,shFb=null,glowVao=null,glowBuf=null;
function prog(vs,fs){
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,HEAD+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  ['aP','aN','aC'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u};
}
function setup(){
  cache.clear();PR={};for(const k in SRC)PR[k]=prog(...SRC[k]);
  const b=new Mesh();b.flat([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[0,0,1],'#ffffff');plane=b.done();
  shTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  shFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  glowVao=gl.createVertexArray();glowBuf=gl.createBuffer();gl.bindVertexArray(glowVao);gl.bindBuffer(gl.ARRAY_BUFFER,glowBuf);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
}
function init(canvas){
  cv3=canvas;
  try{gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});if(!gl)return false;setup();ok=true}catch(e){console.error(e);gl=null;return false}
  // the iPad may take the drawing memory back while the app is asleep; build it again on return
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});
  canvas.addEventListener('webglcontextrestored',()=>{setup();ok=true});
  return true;
}
function resize(){
  W3=innerWidth;H3=innerHeight;dpr=Math.min(devicePixelRatio||1,2);const cap=2.8e6;if(W3*H3*dpr*dpr>cap)dpr=Math.sqrt(cap/(W3*H3));
  cv3.width=Math.round(W3*dpr);cv3.height=Math.round(H3*dpr);
}

/* ---------- cameras ---------- */
// A camera is an eye, which way it faces, fp = pixels per unit at distance 1, and
// where on the screen its middle lands (ox, oy).
let cam=null;
function aim(eye,yaw,pitch,fp,ox,oy){
  const f=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch)],r=[-Math.sin(yaw),Math.cos(yaw),0],u=cross(f,r);
  return{eye,f,r,u,fp,ox,oy};
}
function proj(c,x,y,z){const d=[x-c.eye[0],y-c.eye[1],z-c.eye[2]],w=Math.max(.5,dot(d,c.f)),s=c.fp/w;return{x:W3/2+c.ox+dot(d,c.r)*s,y:H3/2+c.oy-dot(d,c.u)*s,s,w}}
const toScreen=(x,y,z)=>proj(cam,x,y,z||0);
function toWorld(sx,sy){
  const a=(sx-W3/2-cam.ox)/cam.fp,b=-(sy-H3/2-cam.oy)/cam.fp,d=[0,1,2].map(i=>cam.f[i]+cam.r[i]*a+cam.u[i]*b);
  const t=d[2]<-.02?(TOP/2-cam.eye[2])/d[2]:4000;return{x:cam.eye[0]+d[0]*t,y:cam.eye[1]+d[1]*t};
}
const LOW=38*PI/180,OVER=89.9*PI/180;
// the table camera, from its numbers: what it looks at, how far, how steep
const tableCam=q=>aim([q.x,q.y+q.D*Math.cos(q.p),q.D*Math.sin(q.p)],-PI/2,q.p,q.fp,q.ox,q.oy);
const focal=()=>1.15*Math.max(W3,H3);
// the same picture as the straight-down 2D view, to start and end the tilt from
const overPose=()=>({x:camX,y:camY,D:focal()/Z,p:OVER,fp:focal(),ox:0,oy:0});
// the low view that fits the whole layout in the free part of the screen; avoid = buttons to keep clear of
function lowPose(vr,avoid){
  const pts=[],trk=[];
  for(const p of onTable()){const e=ends(p),R=geo(p.t).routes;p.poly.forEach((pl,ri)=>{for(let j=0;;j+=4){j=Math.min(j,pl.length-1);const q=pl[j],z=TOP+lift(p.t,e,R[ri].len,R[ri].len*j/(pl.length-1)),n=TW/2;
      for(const s of [-n,n]){const a=[q.x-Math.sin(q.h)*s,q.y+Math.cos(q.h)*s,z];pts.push(a);trk.push(a)}if(j===pl.length-1)break}});
    if(p.t==='tunnel')pts.push([p.cx,p.cy,80]);if(p.t==='station'){for(const x of [20,180]){const a=toW(p,x,TW/2+48,0);pts.push([a.x,a.y,0],[a.x,a.y,40])}}}
  for(const s of scenery){const r=SCEN[s.t].r;pts.push([s.x-r,s.y,0],[s.x+r,s.y,0],[s.x,s.y+r*.6,0],[s.x,s.y,TALL[s.t]]);if(s.t==='windmill')pts.push([s.x-30,s.y+18,95],[s.x+30,s.y+18,95])}
  if(!pieces.length)pts.push([-200,-150,0],[200,-150,0],[-200,150,0],[200,150,0]);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const a of pts){x0=Math.min(x0,a[0]);x1=Math.max(x1,a[0]);y0=Math.min(y0,a[1]);y1=Math.max(y1,a[1])}
  const base={x:(x0+x1)/2,y:(y0+y1)/2,p:LOW,fp:focal(),ox:0,oy:0};
  const box=(q,list)=>{const c=tableCam(q);let l=1e9,r=-1e9,t=1e9,b=-1e9;for(const a of list){const s=proj(c,a[0],a[1],a[2]);l=Math.min(l,s.x);r=Math.max(r,s.x);t=Math.min(t,s.y);b=Math.max(b,s.y)}return{l,r,t,b}};
  const fit=v=>{const vw=Math.max(100,v.r-v.l),vh=Math.max(100,v.b-v.t);let lo=Math.max(520,(y1-y0)*.8),hi=9000,B;
    for(let i=0;i<14;i++){const D=Math.sqrt(lo*hi);B=box({...base,D},pts);if(B.r-B.l>vw||B.b-B.t>vh)lo=D;else hi=D}
    B=box({...base,D:hi},pts);return{...base,D:hi,ox:(v.l+v.r)/2-(B.l+B.r)/2,oy:(v.t+v.b)/2-(B.t+B.b)/2}};
  const hits=q=>{const c=tableCam(q);return avoid.filter(o=>trk.some(a=>{const s=proj(c,a[0],a[1],a[2]);return s.x>o.l&&s.x<o.r&&s.y>o.t}))};
  const full=fit(vr),h=hits(full);if(!h.length)return full;
  // move over beside the buttons, or up above them, whichever shows the track bigger
  const over=fit({...vr,b:Math.min(...avoid.map(o=>o.t))}),v={...vr};for(const o of avoid)if(o.l>W3/2)v.r=Math.min(v.r,o.l);else v.l=Math.max(v.l,o.r);
  const side=fit(v);return side.D<over.D?side:over;
}
const SMOOTH=['x','y','D','p','fp','ox','oy'];
let low=null,lowAge=1,now=null;
// tilt: 0 = straight down (just like the 2D view), 1 = the low view
function tableUpdate(dt,tilt,vr,avoid,snap,hold){
  lowAge+=dt;if(snap||!low||lowAge>.12){low=lowPose(vr,avoid);lowAge=0}
  if(!now||snap)now={...low};else if(!hold){const k=Math.min(1,dt*2.2);for(const n of SMOOTH)now[n]+=(low[n]-now[n])*k}
  const o=overPose(),q={};for(const n of SMOOTH)q[n]=n==='D'?o.D*Math.pow(now.D/o.D,tilt):o[n]+(now[n]-o[n])*tilt;
  cam=tableCam(q);
}
// Riding along: the eye sits in the leading engine or car, looks a little ahead along
// the track, and turns and tips gently so bends and bridges feel soft.
const EYE={steam:[-11,36],tank:[-7,36],diesel:[12,35]};
let look=null;
// ahead: riding at the engine end; false = at the other end, when the train goes back the way it came
function cabUpdate(dt,snap,view,ahead){
  const n=leadIndex(ahead);if(n<0)return false;
  const v=veh3(n),back=!ahead,e=!back&&EYE[consist[n].kind]||[consist[n].len/2-6,35];
  const yaw=v.a+(back?PI:0),pitch=back?-v.pitch:v.pitch;
  const pos=back?flip(tpos[n]):tpos[n],w=walk(pos,95),q=routePt(byId.get(w.pos.id),w.pos.r,w.pos.d);
  // how far to look round a bend: less on a narrow screen, so the engine's nose stays in the window
  const h=view.b-view.t,fp=Math.min(h/1.12,Math.max(W3/1.7,h/1.9)),most=Math.min(.6,Math.atan(W3/2/fp)*.75);
  let want=yaw;const dx=q.x-v.x,dy=q.y-v.y;if(Math.hypot(dx,dy)>30)want=Math.atan2(dy,dx);
  let df=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));df=Math.max(-most,Math.min(most,df));want=yaw+df;
  if(!look||snap)look={yaw:want,pitch};
  else{const k=1-Math.exp(-dt*3.2);look.yaw+=Math.atan2(Math.sin(want-look.yaw),Math.cos(want-look.yaw))*k;look.pitch+=(pitch-look.pitch)*k}
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const eye=[v.x+c*(e[0]*cp-e[1]*sp),v.y+s*(e[0]*cp-e[1]*sp),v.z+e[0]*sp+e[1]*cp];
  cam=aim(eye,look.yaw,.12-look.pitch*.55,fp,0,view.t+h*.47-H3/2);cam.cab=n;cam.back=back;return true;
}
function leadIndex(ahead){if(ahead)return tpos[0]?0:-1;for(let i=tpos.length-1;i>=0;i--)if(tpos[i])return i;return -1}
// a car on the track, standing on its front and back wheels
function veh3(i){
  const pos=tpos[i];if(!pos)return null;const ax=consist[i].len*.3,at=q=>{const p=byId.get(q.id),o=routePt(p,q.r,q.d);o.z=zOn(p,q.r,q.d);return o};
  const f=at(walk(pos,ax).pos),b=at(back(pos,ax).pos);
  return{x:(f.x+b.x)/2,y:(f.y+b.y)/2,z:(f.z+b.z)/2,a:Math.atan2(f.y-b.y,f.x-b.x),pitch:Math.atan2(f.z-b.z,Math.hypot(f.x-b.x,f.y-b.y))};
}

/* ---------- see-through things: steam, rings, the outline of a picked piece ---------- */
let gv=[];
function disc(c,a1,a2,r,col,al){const q=(s,t)=>gv.push(c[0]+(a1[0]*s+a2[0]*t)*r,c[1]+(a1[1]*s+a2[1]*t)*r,c[2]+(a1[2]*s+a2[2]*t)*r,col[0],col[1],col[2],s,t,al);q(-1,-1);q(1,-1);q(1,1);q(-1,-1);q(1,1);q(-1,1)}
function strip(pts,w,col,al){for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,ny=(b[0]-a[0])/l*w/2;
  const q=(p,s)=>gv.push(p[0]+nx*s,p[1]+ny*s,p[2],col[0],col[1],col[2],0,0,al);q(a,-1);q(b,-1);q(b,1);q(a,-1);q(b,1);q(a,1)}}
function ringAt(x,y,z,r,w,col,al){const P=[];for(let i=0;i<=36;i++){const t=i/36*TAU;P.push([x+Math.cos(t)*r,y+Math.sin(t)*r,z])}strip(P,w,col,al)}

/* ---------- draw ---------- */
function list(){
  // everything solid, as [mesh, where, alpha]
  const D=[],put=(p,a)=>D.push([pieceMesh(p),place(p.x,p.y,0,p.h,p.m),a==null?1:a]);
  for(const p of pieces){put(p);
    if(p.t==='switch')for(const [s,k] of [[-1,1-p.lv],[1,p.lv]])if(k>.03){const w=toW(p,16,s*(TW/2+12),0);D.push([mesh('knob',b=>{b.cyl([0,0,0],'z',7,3,WOOD.edge);b.ball(0,0,12,8,8,8,'#d0644e',16)}),place(w.x,w.y,0,0,0,0,k),1])}}
  consist.forEach((c,i)=>{const v=veh3(i);if(!v)return;const cab=cam.cab===i;if(cab&&cam.back)return;
    D.push([vehMesh(c.kind,c.color,cab),place(v.x,v.y,v.z,v.a,0,v.pitch),tFade]);
    const n=i+1<consist.length&&veh3(i+1);if(n){const e=(o,k,s)=>[o.x+Math.cos(o.a)*Math.cos(o.pitch)*k*s,o.y+Math.sin(o.a)*Math.cos(o.pitch)*k*s,o.z+5+Math.sin(o.pitch)*k*s];
      const A=e(v,c.len/2,-1),B=e(n,consist[i+1].len/2,1),l=Math.hypot(B[0]-A[0],B[1]-A[1]),m=place((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,Math.atan2(B[1]-A[1],B[0]-A[0]));for(let q=0;q<3;q++)m[q]*=l+2;
      D.push([mesh('link',b=>b.box(-.5,-1.6,.5,1.6,.1,-1.4,1.4,'#3a3431',0)),m,tFade])}});
  const scen=(s,al)=>{
    const k=s.w>0?1+Math.sin(s.w*18)*.07*s.w:1,a=s.a||0,ph=(s.s%1000)/160,M=(dx,dy,z,t)=>place(s.x+(Math.cos(a)*dx-Math.sin(a)*dy)*k,s.y+(Math.sin(a)*dx+Math.cos(a)*dy)*k,z*k,a+(t||0),0,0,k,2-k);
    const add=(n,f,m)=>D.push([mesh('s'+n,f),m,al==null?1:al]);
    if(s.t==='cow'){add('cow',cowBody,M(0,0,0));add('cowH',cowHead,M(15,0,16,Math.sin(T*.5+ph)*.35))}
    else if(s.t==='sheep'){add('sheep',sheepBody,M(0,0,0));add('sheepH',sheepHead,M(10,0,13,Math.sin(T*.6+ph)*.3))}
    else if(s.t==='duck'){const t=T*.25+ph,wet=scenery.some(o=>o.t==='pond'&&Math.hypot(o.x-s.x,o.y-s.y)<62);add('duck',SCEN3.duck,M(Math.cos(t)*6,Math.sin(t)*4,wet?1.6:0,t+PI/2))}
    else{add(s.t,SCEN3[s.t],M(0,0,0));
      if(s.t==='windmill'){const r=T*.35+ph,c=Math.cos(r),n=Math.sin(r),m=M(0,18,64);D.push([mesh('blades',blades),mul(m,new Float32Array([c,0,n,0,0,1,0,0,-n,0,c,0,0,0,0,1])),al==null?1:al])}}
  };
  for(const s of scenery)if(s!==dragScen)scen(s);
  // half-there things last: pieces fading in or away, a piece or a tree under the finger
  for(const f of fading){const a=1-f.t/.35;if(a>0)put(f.p,a)}
  if(laying)laying.list.forEach((o,i)=>{const a=layAlpha(i);if(a>0)put(o.p,a)});
  if(drag&&drag.kind==='piece'&&drag.ghost)put(drag.ghost,drag.out?.4:.6);
  if(dragScen)scen(dragScen,dragScen.out?.45:1);
  return D;
}
function render(){
  if(!ok||!cam)return;
  const cab=cam.cab!=null,D=list(),near=cab?2.5:20,far=14000;
  // camera matrix
  const {eye,f,r,u,fp}=cam,a=2*fp/W3,b=2*fp/H3,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const V=new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-dot(r,eye),-dot(u,eye),-dot(f,eye),1]);
  const P=new Float32Array([a,0,0,0,0,b,0,0,2*cam.ox/W3,-2*cam.oy/H3,A,1,0,0,B,0]),VP=mul(P,V);
  // the sun's own view of the layout, for shadows
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const o of pieces.concat(scenery)){const x=o.cx==null?o.x:o.cx,y=o.cy==null?o.y:o.cy;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  if(x0>x1){x0=y0=-300;x1=y1=300}const C=[(x0+x1)/2,(y0+y1)/2,30],R=Math.hypot(x1-x0,y1-y0)/2+190,lr=norm(cross([0,1,0],LIGHT)),lu=cross(LIGHT,lr);
  const LM=new Float32Array([lr[0]/R,lu[0]/R,-LIGHT[0]/R,0,lr[1]/R,lu[1]/R,-LIGHT[1]/R,0,lr[2]/R,lu[2]/R,-LIGHT[2]/R,0,-dot(lr,C)/R,-dot(lu,C)/R,dot(LIGHT,C)/R,1]);
  const draw=(pr,skip)=>{for(const [m,M,al] of D){if(skip&&al<.99)continue;gl.uniformMatrix4fv(pr.u.uM,false,M);if(pr.u.uA){gl.uniform1f(pr.u.uA,al);if(al<.99)gl.enable(gl.BLEND);else gl.disable(gl.BLEND)}gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)}gl.disable(gl.BLEND)};
  gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,shFb);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);gl.useProgram(PR.dark.p);gl.uniformMatrix4fv(PR.dark.u.uVP,false,LM);draw(PR.dark,true);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv3.width,cv3.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,shTex);
  const bg=rgb(TABLES[cfg.table].bg),haze=cab?mix(bg,'#f1ece0',.6):bg;
  const common=pr=>{gl.useProgram(pr.p);const U=pr.u;gl.uniformMatrix4fv(U.uVP,false,VP);if(U.uLM)gl.uniformMatrix4fv(U.uLM,false,LM);if(U.uSh)gl.uniform1i(U.uSh,0);if(U.uFog)gl.uniform3fv(U.uFog,haze);if(U.uFogD)gl.uniform2f(U.uFogD,cab?500:1e6,cab?2600:2e6);if(U.uEye)gl.uniform3fv(U.uEye,eye);return U};
  let U=common(PR.table);gl.uniform3fv(U.uBg,bg);gl.uniform1i(U.uKind,{wood:0,mat:1,rug:2}[cfg.table]);gl.bindVertexArray(plane.vao);gl.drawArrays(gl.TRIANGLES,0,plane.n);
  if(cab){gl.useProgram(PR.sky.p);const w=W3/2/fp,h=H3/2/fp,cx=-cam.ox/fp,cy=cam.oy/fp;gl.uniformMatrix3fv(PR.sky.u.uRay,false,[0,1,2].map(i=>r[i]*w).concat([0,1,2].map(i=>u[i]*h),[0,1,2].map(i=>f[i]+r[i]*cx+u[i]*cy)));gl.uniform3fv(PR.sky.u.uFog,haze);gl.drawArrays(gl.TRIANGLES,0,plane.n)}
  common(PR.toy);draw(PR.toy);
  // see-through things on top
  gv=[];const wh=[1,1,1],pul=.5+.5*Math.sin(T*3.2);
  if(mode==='track'&&!laying){
    if(sel){const e=ends(sel),al=.65+.3*pul,Rt=geo(sel.t).routes,o=TW/2+6;
      sel.poly.forEach((pl,ri)=>{for(const s of [-o,o])strip(pl.map((q,j)=>[q.x-Math.sin(q.h)*s,q.y+Math.cos(q.h)*s,TOP+1+lift(sel.t,e,Rt[ri].len,Rt[ri].len*j/(pl.length-1))]),4.5,wh,al)});
      sel.C.forEach((c,i)=>{const nx=-Math.sin(c.h)*o,ny=Math.cos(c.h)*o,z=TOP+1+(i<2?e[i]:0);strip([[c.x+nx,c.y+ny,z],[c.x-nx,c.y-ny,z]],4.5,wh,al)})}
    for(const e of openEnds()){const x=e.x+Math.cos(e.h)*14,y=e.y+Math.sin(e.h)*14,on=activeEnd&&e.id===activeEnd.id&&e.k===activeEnd.k,z=TOP+1+(ends(byId.get(e.id))[e.k]||0);
      ringAt(x,y,z,on?22+pul*4:16,on?5:3,wh,on?.55+.35*pul:.45);if(on)ringAt(x,y,z,26+pul*4,3,[.5,.62,.45],.5+.3*pul)}
  }
  for(const p of puffs){const k=p.t/p.life,z=(p.z||TOP+30)+(cab?30:20)*k+4*k*k,c=[p.x+k*8,p.y,z],d=dot([c[0]-eye[0],c[1]-eye[1],z-eye[2]],f);
    const al=(cab?.26:.5)*(1-k)*Math.max(0,Math.min(1,(d-22)/30));if(al>.01)disc(c,r,u,p.r*(1+k*1.6),wh,al)}
  if(gv.length){common(PR.glow);gl.enable(gl.BLEND);gl.depthMask(false);gl.bindVertexArray(glowVao);gl.bindBuffer(gl.ARRAY_BUFFER,glowBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(gv),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,gv.length/9);gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.bindVertexArray(null);
}

/* ---------- what is under a finger (things stand up, so this works on the screen) ---------- */
function hitPiece(sx,sy,reach){
  let best=null,bd=1;const sq=Math.max(.35,cam.f[2]*-1);
  for(const p of pieces){const e=ends(p),R=geo(p.t).routes;p.poly.forEach((pl,ri)=>pl.forEach((q,j)=>{const s=proj(cam,q.x,q.y,TOP+lift(p.t,e,R[ri].len,R[ri].len*j/(pl.length-1))),d=Math.hypot((s.x-sx)/s.s,(s.y-sy)/s.s/sq)/reach;if(d<bd){bd=d;best=p}}))}
  return best;
}
function hitVehicle(sx,sy){let best=-1,bd=1;consist.forEach((c,i)=>{const v=veh3(i);if(!v)return;for(const f of [-.35,0,.35]){const s=proj(cam,v.x+Math.cos(v.a)*c.len*f,v.y+Math.sin(v.a)*c.len*f,v.z+14),d=Math.hypot(s.x-sx,s.y-sy)/s.s/24;if(d<bd){bd=d;best=i}}});return best}
function hitScen(sx,sy){let best=null,bw=1e9;for(const o of scenery){const h=TALL[o.t],s=proj(cam,o.x,o.y,h/2);if(s.w<1)continue;const rx=Math.max(SCEN[o.t].r*.85,20),ry=Math.max(h/2*.9,SCEN[o.t].r*.6,18);if(Math.hypot((s.x-sx)/s.s/rx,(s.y-sy)/s.s/ry)<1&&s.w<bw){bw=s.w;best=o}}return best}
return{init,resize,render,tableUpdate,cabUpdate,toWorld,toScreen,hitPiece,hitVehicle,hitScen,veh3,leadIndex,zOn,get ready(){return ok},get cam(){return cam}};
})();
