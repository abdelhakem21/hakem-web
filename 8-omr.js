(function(root){
'use strict';
const W=595,H=842;
const marks=[[35,35],[560,35],[560,807],[35,807]];

function layout(n,k){
  const rows=Math.ceil(n/2),step=Math.min(23,650/rows);
  return Array.from({length:n},(_,i)=>{
    const col=i>=rows?1:0,row=i%rows;
    return Array.from({length:k},(_,j)=>[104+col*270+j*27,122+row*step]);
  });
}

function pdf(n,k,opts={}){
  const ops=['0 g 0 G'];
  const rect=(x,y,w,h)=>ops.push(`${x} ${H-y-h} ${w} ${h} re f`);
  const txt=(x,y,s,z=11)=>ops.push(`BT /F1 ${z} Tf ${x} ${H-y} Td (${String(s).replace(/[()\\]/g,'')}) Tj ET`);
  const circle=(x,y,r)=>{y=H-y;const t=r*.55228475;ops.push(`${x+r} ${y} m ${x+r} ${y+t} ${x+t} ${y+r} ${x} ${y+r} c ${x-t} ${y+r} ${x-r} ${y+t} ${x-r} ${y} c ${x-r} ${y-t} ${x-t} ${y-r} ${x} ${y-r} c ${x+t} ${y-r} ${x+r} ${y-t} ${x+r} ${y} c S`);};
  marks.forEach(([x,y])=>rect(x-9,y-9,18,18));
  if(opts.legacy){txt(74,39,'SMART GRADE | ANSWER SHEET',15);txt(74,64,'Name: _______________________    ID: ______________');}
  else{
    ops.push('1 g');['M','A','K','E'].forEach((letter,i)=>{const [x,y]=marks[i];txt(x-3.2,y+3,letter,8);});ops.push('0 g');
    txt(292,37,'H',20);
    const box=(x,y,w,h)=>ops.push(`${x} ${H-y-h} ${w} ${h} re S`);
    ops.push('0.7 w');
    if(opts.name!==false){txt(75,49,'Student name',9);box(75,52,opts.id===false?445:290,24);}
    if(opts.id!==false){txt(381,49,'Student code / ID',9);box(381,52,139,24);}
  }
  txt(74,83,`${n} questions / ${k} choices - Fill one circle completely. Do not mark corners.`,10);
  const coords=layout(n,k);
  [0,1].forEach(c=>{for(let j=0;j<k;j++)txt(100+c*270+j*27,105,String.fromCharCode(65+j),10);});
  ops.push('0.8 w');
  coords.forEach((r,i)=>{txt(r[0][0]-34,r[0][1]+3,String(i+1),9);r.forEach(([x,y])=>circle(x,y,4.5));});
  txt(75,809,'Print at actual size. Keep all four black squares visible.',9);
  const stream=ops.join('\n');
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let s='%PDF-1.4\n',offsets=[0];
  objs.forEach((o,i)=>{offsets.push(s.length);s+=`${i+1} 0 obj\n${o}\nendobj\n`;});
  const x=s.length;
  s+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return s;
}

function homography(src,dst){
  const a=[];
  src.forEach(([x,y],i)=>{const [u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);});
  for(let i=0;i<8;i++){
    let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;
    [a[i],a[p]]=[a[p],a[i]];const d=a[i][i];if(Math.abs(d)<1e-8)throw Error('Invalid geometry');
    for(let j=i;j<9;j++)a[i][j]/=d;
    for(let r=0;r<8;r++)if(r!==i){const f=a[r][i];for(let j=i;j<9;j++)a[r][j]-=f*a[i][j];}
  }
  const h=a.map(r=>r[8]);
  return (x,y)=>{const d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};
}

function findCorners(g,w,h){
  const minSide=Math.min(w,h),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const queue=new Int32Array(g.length);
  for(const threshold of [105,75]){
    const seen=new Uint8Array(g.length),cand=[];
    for(let i=0;i<g.length;i++){
      if(seen[i]||g[i]>=threshold)continue;
      let head=0,tail=1;queue[0]=i;seen[i]=1;
      let minx=w,maxx=0,miny=h,maxy=0,sx=0,sy=0;
      while(head<tail){
        const p=queue[head++],x=p%w,y=(p/w)|0;sx+=x;sy+=y;
        if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y;
        const nb=[x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1];
        for(const q of nb)if(q>=0&&!seen[q]&&g[q]<threshold){seen[q]=1;queue[tail++]=q;}
      }
      const bw=maxx-minx+1,bh=maxy-miny+1;
      if(bw>=7&&bh>=7&&bw<minSide*.12&&bh<minSide*.12&&bw/bh>.5&&bw/bh<2&&tail/(bw*bh)>.65&&minx>1&&miny>1&&maxx<w-2&&maxy<h-2)cand.push({p:[sx/tail,sy/tail],area:tail});
    }
    if(cand.length<4)continue;
    const corners=[[0,0],[w,0],[w,h],[0,h]];
    const chosen=corners.map((c,i)=>cand.filter(o=>(i===0||i===3?o.p[0]<w*.55:o.p[0]>w*.45)&&(i<2?o.p[1]<h*.55:o.p[1]>h*.45)).sort((a,b)=>dist(a.p,c)-dist(b.p,c))[0]);
    if(chosen.some(x=>!x)||new Set(chosen).size!==4)continue;
    const pts=chosen.map(o=>o.p),a=dist(pts[0],pts[1]),b=dist(pts[3],pts[2]),c=dist(pts[0],pts[3]),d=dist(pts[1],pts[2]);
    if(Math.min(a,b)<w*.30||Math.min(c,d)<h*.30||Math.min(a,b)/Math.max(a,b)<.5||Math.min(c,d)/Math.max(c,d)<.5||((a+b)/(c+d))<.43||((a+b)/(c+d))>1.12)continue;
    const expected=((a+b)/2/525)*((c+d)/2/772)*324;
    if(chosen.some(o=>o.area<expected*.35||o.area>expected*2.8))continue;
    return pts;
  }
  throw Error('لم يتم العثور على العلامات الأربع. قرّب الورقة واجعلها مستقيمة بالكامل.');
}

function detect(data,w,h,n,k){
 const g=new Uint8Array(w*h);for(let i=0,p=0;i<g.length;i++,p+=4)g[i]=(data[p]*3+data[p+1])>>2;
 const f=Math.max(1,Math.floor(Math.max(w,h)/700)),cw=Math.floor(w/f),ch=Math.floor(h/f),small=new Uint8Array(cw*ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)small[y*cw+x]=g[y*f*w+x*f];
 const q=new Int32Array(small.length),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let ds;
 for(const threshold of [105,145,75]){const seen=new Uint8Array(small.length),cand=[];for(let i=0;i<small.length;i++){if(seen[i]||small[i]>=threshold)continue;let head=0,tail=1;q[0]=i;seen[i]=1;let x0=cw,x1=0,y0=ch,y1=0,sx=0,sy=0;while(head<tail){let p=q[head++],x=p%cw,y=(p/cw)|0;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;let v=p-1;if(x&& !seen[v]&&small[v]<threshold){seen[v]=1;q[tail++]=v;}v=p+1;if(x<cw-1&&!seen[v]&&small[v]<threshold){seen[v]=1;q[tail++]=v;}v=p-cw;if(y&&!seen[v]&&small[v]<threshold){seen[v]=1;q[tail++]=v;}v=p+cw;if(y<ch-1&&!seen[v]&&small[v]<threshold){seen[v]=1;q[tail++]=v;}}
 let bw=x1-x0+1,bh=y1-y0+1;if(bw>=4&&bh>=4&&bw<Math.min(cw,ch)*.12&&bh<Math.min(cw,ch)*.12&&bw/bh>.5&&bw/bh<2&&tail/(bw*bh)>.67&&x0>0&&y0>0&&x1<cw-1&&y1<ch-1)cand.push({p:[sx/tail*f,sy/tail*f],area:tail*f*f});}
 let chosen=[[0,0],[w,0],[w,h],[0,h]].map((c,i)=>cand.filter(o=>(i===0||i===3?o.p[0]<w*.55:o.p[0]>w*.45)&&(i<2?o.p[1]<h*.55:o.p[1]>h*.45)).sort((a,b)=>dist(a.p,c)-dist(b.p,c))[0]);if(chosen.some(x=>!x)||new Set(chosen).size!==4)continue;let pts=chosen.map(o=>o.p),a=dist(pts[0],pts[1]),b=dist(pts[3],pts[2]),c=dist(pts[0],pts[3]),d=dist(pts[1],pts[2]);let expected=(a+b)/1050*(c+d)/1544*324;if(Math.min(a,b)<w*.30||Math.min(c,d)<h*.30||Math.min(a,b)/Math.max(a,b)<.5||Math.min(c,d)/Math.max(c,d)<.5||(a+b)/(c+d)<.43||(a+b)/(c+d)>1.12||chosen.some(o=>o.area<expected*.35||o.area>expected*2.8))continue;ds=pts;break;}
 if(!ds)throw Error('أظهر الأركان الأربعة كاملة.');
 const map=homography(marks,ds),coords=layout(n,k),rows=Math.ceil(n/2),step=Math.min(23,650/rows);
 const patches=[];for(let side=0;side<2;side++){const x0=104+side*270-20,y0=98, pw=Math.ceil((k-1)*27+41)*2,ph=Math.ceil((rows-1)*step+50)*2, a=new Uint8Array(pw*ph);for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){let [u,v]=map(x0+x*.5,y0+y*.5),xx=Math.round(u),yy=Math.round(v);a[y*pw+x]=xx>=0&&xx<w&&yy>=0&&yy<h?g[yy*w+xx]:255;}patches.push({a,pw,ph,x0,y0});}
 const offsets=(r,m)=>Array.from({length:m},(_,i)=>[Math.round(2*r*Math.cos(i*2*Math.PI/m)),Math.round(2*r*Math.sin(i*2*Math.PI/m))]);const ring=offsets(4.5,12),outside=offsets(Math.min(7.5,step*.45),8),inner=offsets(2,8);const scores=[],bubbles=[],alignment=[];
 for(let side=0;side<2;side++){const {a,pw,ph,x0,y0}=patches[side];const at=(x,y,dx=0,dy=0)=>a[(y+dy)*pw+x+dx]??255;const avg=(x,y,off)=>{let s=0;for(let j=0;j<off.length;j++)s+=at(x,y,off[j][0],off[j][1]);return s/off.length;};const merit=(x,y)=>{let bg=avg(x,y,outside),edge=avg(x,y,ring),mid=(avg(x,y,inner)+at(x,y))*.5;return Math.max(0,(Math.min(bg,mid)-edge)/Math.max(80,bg));};let prevX=0,prevY=0;
 for(let r=0;r<rows&&side*rows+r<n;r++){let x=Math.round((104+side*270-x0)*2),y=Math.round((122+r*step-y0)*2);let best=-Infinity,bx=0,by=0,qual=0;
 let sx=r?5:16,sy=r?6:Math.min(38,Math.round(step*1.7));for(let dy=prevY-sy;dy<=prevY+sy;dy+=2)for(let dx=prevX-sx;dx<=prevX+sx;dx+=2){if(Math.abs(dy)>39||Math.abs(dx)>24)continue;let sum=0;for(let j=0;j<k;j++)sum+=merit(x+j*54+dx,y+dy);let z=sum-.0015*(Math.abs(dx-prevX)+Math.abs(dy-prevY));if(z>best){best=z;bx=dx;by=dy;qual=sum;}}
 prevX=bx;prevY=by;
 const row=[],pts=[],marksInRow=[];
 for(let j=0;j<k;j++){
   const xx=x+j*54+bx,yy=y+by;
   const bg=avg(xx,yy,outside),scale=Math.max(80,bg);
   let contrast=0,marked=0,solid=0,count=0;
   // Sample inside the printed ring so the outline does not count as ink.
   for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){
     if(dx*dx+dy*dy>49)continue;
     const ink=Math.max(0,(bg-at(xx,yy,dx,dy))/scale);
     contrast+=ink;
     if(ink>=.12)marked++;
     if(ink>=.33)solid++;
     count++;
   }
   const mean=contrast/count;
   const score=Math.max(mean,marked/count*.62);
   row.push(score);
   marksInRow.push(mean);
   pts.push(map(x0+xx/2,y0+yy/2));
 }
 scores.push(row);
 bubbles.push(pts);
 {const top=Math.max(...marksInRow);const thr=Math.max(.15,top*.55);for(let j=0;j<k;j++)marksInRow[j]=(top>=.15&&marksInRow[j]>=thr)?2:0;}
 alignment.push({dx:bx,dy:by,quality:qual,marks:marksInRow});
 }}
 const answers=alignment.map(({quality,marks})=>{
   if(quality<.10)return -2;
   const marked=marks.filter(mark=>mark>0);
   if(!marked.length)return -1;
   if(marked.length!==1||marked[0]!==2)return -2;
   return marks.indexOf(2);
 });
 return {answers,scores,corners:ds,bubbles,alignment};
}
const api={W,H,marks,layout,pdf,detect,homography};
if(typeof module!=='undefined')module.exports=api;else root.OMR=api;
})(typeof window!=='undefined'?window:globalThis);

