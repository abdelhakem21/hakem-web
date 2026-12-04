(function(){
'use strict';
const canvas=$('preview'), student=$('student');
let base=null,geom=null,seq=0,ocrPending=false, batchRunning=false, autoTimer=null, ocrWaiters=new Map();

const examOptions=document.createElement('div');
examOptions.className='space';
examOptions.innerHTML='<label>تصميم البابل شيت</label><select id="sheetFormat"><option value="boxed">HAKEM — خانات محددة</option><option value="legacy">النموذج القديم (SMART GRADE)</option></select><div style="display:flex;gap:12px;flex-wrap:wrap;margin:10px 0"><label><input type="checkbox" id="includeName" checked style="width:auto"> اسم الطالب</label><label><input type="checkbox" id="includeId" checked style="width:auto"> رقم الجلوس / الكود</label></div>';
$('keyText').previousElementSibling.insertAdjacentElement('beforebegin',examOptions);
const options=()=>({legacy:$('sheetFormat').value==='legacy',name:$('includeName').checked,id:$('includeId').checked});
const cfg0=cfg;cfg=function(){return {...cfg0(),sheet:options()};};
function syncOptions(e){let o=e?.sheet||{legacy:!!e,name:true,id:true};$('sheetFormat').value=o.legacy?'legacy':'boxed';$('includeName').checked=o.name!==false;$('includeId').checked=o.id!==false;toggleOptions();}
function toggleOptions(){const legacy=$('sheetFormat').value==='legacy';$('includeName').disabled=legacy;$('includeId').disabled=legacy;if(legacy){$('includeName').checked=true;$('includeId').checked=true;}}
$('sheetFormat').onchange=toggleOptions;
const load0=loadExam;loadExam=function(){load0();syncOptions(exams.find(e=>e.id===current));};$('exams').onchange=loadExam;
const new0=newExam;newExam=function(){new0();syncOptions(null);};syncOptions(exams.find(e=>e.id===current));
downloadSheet=function(){let {n,k,sheet}=cfg();downloadFile(OMR.pdf(n,k,sheet),'application/pdf', 'HAKEM-'+n+'-'+k+'.pdf');};
document.querySelector('header h1').innerHTML='<span style="display:inline-grid;grid-template-columns:repeat(3,25px);gap:3px;text-align:center;vertical-align:middle;margin-inline-end:12px;font:bold 15px Arial"><span style="background:white;color:#163749">M</span><span>H</span><span style="background:white;color:#163749">A</span><span style="background:white;color:#163749">E</span><span></span><span style="background:white;color:#163749">K</span></span> HAKEM';
document.querySelector('header p').textContent='تصحيح البابل شيت • HAKEM';
const probe=document.createElement('canvas');probe.width=64;probe.height=64;const pc=probe.getContext('2d',{willReadFrequently:true});let prevProbe=null,lastProbe=null,stableFrames=0,lastTry=0,rearm=false;
function fingerprint(source){pc.drawImage(source,0,0,64,64);const d=pc.getImageData(0,0,64,64).data,a=new Uint8Array(4096);for(let i=0;i<a.length;i++)a[i]=(d[4*i]+d[4*i+1]+d[4*i+2])/3;return a;}
function delta(a,b){if(!a||!b)return 255;let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length;}
function identityOptions(){return active?.sheet||{legacy:true,name:true,id:true};}


const rosterPanel=document.createElement('div');rosterPanel.className='space';
rosterPanel.innerHTML='<h3>أوراق مخصصة للطلبة (اختياري)</h3><label>الصق الأسماء من Excel، أو عمود الكود ثم عمود الاسم، كل طالب في سطر.</label><textarea id="hkRoster" rows="5" placeholder="001&#9;أحمد علي&#10;002&#9;Sara Ahmed"></textarea><p id="hkRosterInfo" class="muted"></p><button id="hkRosterPrint" class="secondary">إنشاء PDF بأسماء جميع الطلبة</button>';
examOptions.after(rosterPanel);
const rosterArea=$('hkRoster'),rosterInfo=$('hkRosterInfo');
function parseRoster(){
 const lines=rosterArea.value.split(/\r?\n/).filter(s=>s.trim());
 if(lines.length>500)throw Error('الحد 500 طالب');
 const r=lines.map((line,i)=>{const p=line.split('\t');return {id:p.length>1?p[0].trim():String(i+1),name:p.length>1?p.slice(1).join(' ').trim():line.trim()};});
 if(r.some(x=>!x.id||!x.name||x.id.length>48||x.name.length>180)||new Set(r.map(x=>x.id)).size!==r.length)throw Error('راجع الأسماء والأكواد غير المكررة');
 return r;
}
rosterArea.oninput=()=>{try{rosterInfo.textContent=parseRoster().length+' طالب';}catch(e){rosterInfo.textContent=e.message;}};
const rosterCfg=cfg;cfg=function(){let r=[];try{r=parseRoster();}catch(e){}return {...rosterCfg(),roster:r};};
const rosterLoad=loadExam;loadExam=function(){const e=exams.find(x=>x.id===$('exams').value);rosterArea.value=(e?.roster||[]).map(r=>r.id+'\t'+r.name).join('\n');rosterLoad();rosterArea.oninput();};$('exams').onchange=loadExam;
const rosterNew=newExam;newExam=function(){rosterArea.value='';rosterNew();rosterArea.oninput();};
const rosterSave=saveExam;saveExam=function(){try{const e=exams.find(x=>x.id===current),r=parseRoster();if(e?.roster?.length&&(JSON.stringify(e.roster)!==JSON.stringify(r)||e.n!==Number($('n').value)||e.k!==Number($('k').value)||e.key.join()!=answerKey.join()))current=null;if(r.length){$('sheetFormat').value='boxed';$('includeName').checked=true;$('includeId').checked=true;toggleOptions();}return rosterSave();}catch(e){alert(e.message);return null;}};
function rosterHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rosterBits(v,n){return Array.from({length:n},(_,i)=>(v>>>(n-1-i))&1);}
function rosterCode(ex,i){const p=[...rosterBits(rosterHash(ex.id+':'+JSON.stringify(ex.roster))&65535,16),...rosterBits(i+1,10)];return [1,0,1,1,...p,...rosterBits(rosterHash(p.join(''))&255,8),1,0,0,1];}
function textRaster(s,x,y,w,h){
 const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='black';g.textBaseline='middle';g.direction=/[\u0600-\u06ff]/.test(s)?'rtl':'ltr';g.textAlign=g.direction==='rtl'?'right':'left';let z=30;do{g.font='600 '+z+'px Arial, sans-serif';if(g.measureText(s).width<=c.width-8||z<=14)break;z--;}while(true);g.fillText(s,g.direction==='rtl'?c.width-4:4,c.height/2,c.width-8);
 const d=g.getImageData(0,0,c.width,c.height).data;let hex='';for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i+=8){let b=0;for(let k=0;k<8;k++)b=(b<<1)|((i+k>=c.width||d[(j*c.width+i+k)*4]>127)?1:0);hex+=b.toString(16).padStart(2,'0');}
 return 'q '+w+' 0 0 '+h+' '+x+' '+(842-y-h)+' cm\nBI /W '+c.width+' /H '+c.height+' /BPC 1 /CS /G /F /AHx ID\n'+hex+'>\nEI\nQ';
}
function rosterPDF(ex){
 const pages=[],objs=[null,'<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const source=OMR.pdf(ex.n,ex.k,{name:true,id:true,legacy:false}),stream=source.slice(source.indexOf('stream\n')+7,source.indexOf('\nendstream'));
 ex.roster.forEach((r,i)=>{const ops=[stream,textRaster(r.name,77,54,286,20),textRaster(r.id,383,54,135,20),'0 g'];rosterCode(ex,i).forEach((b,j)=>{if(b)ops.push((84+j*10)+' '+(842-87)+' 6 4 re f');});const body=ops.join('\n'),p=objs.length;pages.push(p+' 0 R');objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(p+1)+' 0 R >>','<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream');});
 objs[2]='<< /Type /Pages /Kids ['+pages.join(' ')+'] /Count '+pages.length+' >>';let out='%PDF-1.4\n',offset=[0];for(let i=1;i<objs.length;i++){offset.push(out.length);out+=i+' 0 obj\n'+objs[i]+'\nendobj\n';}const x=out.length;out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n'+offset.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return out;
}
$('hkRosterPrint').onclick=()=>{try{if(!parseRoster().length){alert('أدخل قائمة الطلبة أولًا');return;}const ex=saveExam();if(ex)downloadFile(rosterPDF(ex),'application/pdf','HAKEM-personalized-'+ex.n+'.pdf');}catch(e){alert(e.message);}};
function matchRoster(ex){
 if(!ex?.roster?.length||!geom||!base)return null;
 const map=OMR.homography(OMR.marks,geom.corners),d=base.data,w=base.width,h=base.height;
 function sample(x,y){let [u,v]=map(x,y);u=Math.round(u);v=Math.round(v);if(u<0||v<0||u>=w||v>=h)return 255;const p=(v*w+u)*4;return (d[p]+d[p+1]+d[p+2])/3;}
 const values=Array.from({length:42},(_,j)=>{let v=0,n=0;for(let y=-1;y<=1;y++)for(let x=-2;x<=2;x++){v+=sample(87+j*10+x,90+y);n++;}return v/n;});
 const dark=values.filter((_,i)=>[0,2,3,38,41].includes(i)),light=values.filter((_,i)=>[1,39,40].includes(i));const lo=Math.max(...dark),hi=Math.min(...light);if(hi-lo<35)return null;
 const b=values.map(v=>v<(lo+hi)/2?1:0),matches=ex.roster.map((r,i)=>({r,i})).filter(x=>rosterCode(ex,x.i).every((v,j)=>v===b[j]));return matches.length===1?matches[0].r:null;
}

const panel=document.createElement('div');
panel.hidden=true;
panel.innerHTML='<div style="margin:10px 0;font-weight:700">مراجعة اسم الطالب ورقمه</div><canvas id="nameCrop" style="width:100%;max-height:100px;object-fit:contain;background:#fff"></canvas><label for="studentId">رقم الطالب</label><input id="studentId" placeholder="Student ID"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="identityOK" style="width:auto"> تمت مراجعة الاسم (اختياري)</label><p id="ocrStatus" class="muted"></p>';
student.insertAdjacentElement('afterend',panel);
student.previousElementSibling.textContent='اسم الطالب (تقدر تراجعه لاحقًا)'; $('identityOK').parentElement.hidden=true;
student.placeholder='Student name';
const legend=document.createElement('div');legend.hidden=true;legend.innerHTML='<p style="font-size:13px"><span style="color:#16803c">✓ صحيح / الإجابة الصحيحة</span> · <span style="color:#dc2626">✕ خطأ</span> · <span style="color:#d97706">؟ مراجعة</span></p>';canvas.insertAdjacentElement('afterend',legend);
const snap=document.createElement('button');snap.className='secondary';snap.textContent='التقاط الآن';snap.type='button';snap.hidden=true;$('camBtn').insertAdjacentElement('afterend',snap);
snap.onclick=()=>{const v=$('video');if(v.videoWidth&&!busy&&!detected)scanFrame(v,v.videoWidth,v.videoHeight,false);};
const origCamera=camera,origStop=stopCamera;
camera=async function(){prevProbe=null;stableFrames=0;lastTry=0;await origCamera();snap.hidden=!stream;};
stopCamera=function(){origStop();snap.hidden=true;};
function draw(){
 if(!geom||!base||!detected||!active)return;
 const ctx=canvas.getContext('2d');ctx.putImageData(base,0,0);
 const radius=Math.max(5,Math.min(12,Math.hypot(geom.corners[1][0]-geom.corners[0][0],geom.corners[1][1]-geom.corners[0][1])/525*5.4));
 function ring(p,color,label){if(!p)return;ctx.beginPath();ctx.arc(p[0],p[1],radius,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,radius*.3);ctx.stroke();if(label){ctx.font='bold '+Math.max(10,radius*1.5)+'px sans-serif';ctx.fillStyle=color;ctx.fillText(label,p[0]+radius+2,p[1]+radius/2);}}
 detected.forEach((v,i)=>{let row=geom.bubbles[i],key=active.key[i];if(v>=0){ring(row[v],v===key?'#16a34a':'#dc2626',v===key?'✓':'✕');if(v!==key)ring(row[key],'#16a34a','');}else{ring(row[key],v===-2?'#d97706':'#16a34a',v===-2?'?':'');if(v===-2)geom.scores[i].map((s,j)=>({s,j})).filter(t=>t.s>=.09).forEach(t=>ring(row[t.j],'#d97706',''));}});
 legend.hidden=false;
}

const debugToggle=document.createElement('label');
debugToggle.style.cssText='display:flex;gap:8px;align-items:center;margin:8px 0;font-size:13px';
debugToggle.innerHTML='<input id="hkDebug" type="checkbox" style="width:auto"> وضع Debug: إظهار كل مراكز الدوائر المكتشفة';
legend.after(debugToggle);
function draw(){
 if(!geom||!base||!detected||!active)return;
 const ctx=canvas.getContext('2d');ctx.putImageData(base,0,0);
 const radius=Math.max(5,Math.min(12,Math.hypot(geom.corners[1][0]-geom.corners[0][0],geom.corners[1][1]-geom.corners[0][1])/525*5.4));
 if($('hkDebug')?.checked){geom.bubbles.forEach((row,i)=>row.forEach((pt,j)=>{ctx.beginPath();ctx.arc(pt[0],pt[1],radius*.8,0,Math.PI*2);ctx.strokeStyle='rgba(37,99,235,.55)';ctx.lineWidth=1;ctx.stroke();}));}
 function ring(p,color,label){if(!p)return;ctx.beginPath();ctx.arc(p[0],p[1],radius,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,radius*.3);ctx.stroke();if(label){ctx.font='bold '+Math.max(10,radius*1.5)+'px sans-serif';ctx.fillStyle=color;ctx.fillText(label,p[0]+radius+2,p[1]+radius/2);}}
 detected.forEach((v,i)=>{let row=geom.bubbles[i],key=active.key[i];if(v>=0){ring(row[v],v===key?'#16a34a':'#dc2626',v===key?'✓':'✕');if(v!==key)ring(row[key],'#16a34a','');}else{ring(row[key],v===-2?'#d97706':'#16a34a',v===-2?'?':'');if(v===-2)geom.scores[i].map((s,j)=>({s,j})).filter(t=>t.s>=.09).forEach(t=>ring(row[t.j],'#d97706',''));}});
 legend.hidden=false;
}
$('hkDebug').onchange=draw;

const origRender=renderGrade;renderGrade=function(){origRender();draw();if(stats().uncertain)$('summary').textContent+=' — راجع الأسئلة الملتبسة قبل الحفظ.';};
function crop(x0,y0,x1,y1,target){
 let c=target||document.createElement('canvas'),scale=3;c.width=Math.round((x1-x0)*scale);c.height=Math.round((y1-y0)*scale);
 let ctx=c.getContext('2d'),out=ctx.createImageData(c.width,c.height),map=OMR.homography(OMR.marks,geom.corners),a=base.data,w=base.width,h=base.height;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let [u,v]=map(x0+x/scale,y0+y/scale),xx=Math.round(u),yy=Math.round(v),i=(y*c.width+x)*4,j=(yy*w+xx)*4;if(xx<0||yy<0||xx>=w||yy>=h){out.data[i]=out.data[i+1]=out.data[i+2]=255;}else{out.data[i]=a[j];out.data[i+1]=a[j+1];out.data[i+2]=a[j+2];}out.data[i+3]=255;}
 ctx.putImageData(out,0,0);return c;
}
function readIdentity(){
 const opt=identityOptions();panel.hidden=!opt.name&&!opt.id;student.hidden=!opt.name;student.previousElementSibling.hidden=!opt.name;
 $('studentId').hidden=!opt.id;$('studentId').previousElementSibling.hidden=!opt.id;
 $('identityOK').checked=!opt.name&&!opt.id;const token=String(++seq);ocrPending=false;
 if(!opt.name&&!opt.id)return;
 const match=matchRoster(active);if(match){student.value=match.name;$('studentId').value=match.id;$('ocrStatus').textContent='تم التعرف من كود الورقة.';crop(75,49,520,76,$('nameCrop'));return;}
 const legacy=opt.legacy;const nr=legacy?[107,44,261,73]:[78,54,opt.id===false?517:362,74];
 const ir=legacy?[277,44,373,73]:[384,54,517,74];
 crop(legacy?72:75,legacy?43:49,legacy?375:520,76,$('nameCrop'));
 if(window.AndroidBridge&&typeof AndroidBridge.recognize==='function'){
  ocrPending=true;$('ocrStatus').textContent='جاري اقتراح بيانات الطالب تلقائيًا...';
  const a=crop(...nr).toDataURL('image/png').split(',')[1],b=crop(...ir).toDataURL('image/png').split(',')[1];
  try{AndroidBridge.recognize(token,a,b);setTimeout(()=>{if(String(seq)===token&&ocrPending){ocrPending=false;$('ocrStatus').textContent='لم تكتمل القراءة الآلية؛ راجع القصاصة وأدخل البيانات.';}},8000);}catch(e){ocrPending=false;$('ocrStatus').textContent='اكتب البيانات من القصاصة.';}
 }else $('ocrStatus').textContent='اكتب البيانات من القصاصة.';
}
window.hakemOCR=function(token,name,id){
 token=String(token);name=String(name||'').replace(/[_|]+/g,' ').replace(/\s+/g,' ').trim();id=String(id||'').replace(/[^0-9٠-٩۰-۹A-Za-z-]/g,'').trim();
 if(ocrWaiters.has(token)){ocrWaiters.get(token)({name,id});return;}
 if(token!==String(seq)||!detected)return;ocrPending=false;const opt=identityOptions();
 if(opt.name&&!student.value.trim())student.value=name;if(opt.id&&!$('studentId').value.trim())$('studentId').value=id;
 $('ocrStatus').textContent='تم اقتراح البيانات؛ يمكنك مراجعتها لاحقًا.';
 if(rapid.checked&&!batchRunning)scheduleSave(350);
};
[student,$('studentId')].forEach(e=>e.addEventListener('input',()=>{$('identityOK').checked=false;}));
scanFrame=function(source,w,h,live){
 if(!active||detected||busy)return;
 if(live){const p=fingerprint(source),diff=delta(p,prevProbe);prevProbe=p;if(rearm){if(delta(p,lastProbe)<18){$('status').textContent='أبعد الورقة السابقة وضع الورقة التالية.';return;}rearm=false;stableFrames=0;return;}stableFrames=diff<7?stableFrames+1:0;if(stableFrames<1||Date.now()-lastTry<1000)return;lastTry=Date.now();}
 busy=true;
 try{const s=Math.min(1,1600/Math.max(w,h));canvas.width=Math.round(w*s);canvas.height=Math.round(h*s);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,canvas.width,canvas.height);let raw=ctx.getImageData(0,0,canvas.width,canvas.height),r=OMR.detect(raw.data,canvas.width,canvas.height,active.n,active.k);
 let quality=r.alignment.map(x=>x.quality).sort((a,b)=>a-b),median=quality[Math.floor(quality.length/2)],weak=quality.filter(x=>x<.10).length;
 if(live&&(median<.22||weak>Math.max(2,active.n*.18))){$('status').textContent='ثبّت الهاتف وقرّب الورقة؛ أو اضغط التقاط الآن للمراجعة.';return;}
 if(median<.10)throw Error('تعذر محاذاة الدوائر. تأكد من اختيار عدد الأسئلة والاختيارات الصحيح.');
 base=raw;geom=r;detected=r.answers.slice();hkCapture(source,w,h);if(live||source===$('video')){lastProbe=fingerprint(source);rearm=true;}stopCamera();canvas.hidden=false;$('status').textContent='تمت القراءة. راجع العلامات والاسم قبل حفظ الدرجة.';renderGrade();readIdentity();if(rapid.checked&&!batchRunning)scheduleSave(ocrPending?6000:700);
 }catch(e){$('status').textContent=e.message||'تعذرت القراءة.';if(!live)canvas.hidden=false;}finally{busy=false;}
};
function hkCapture(source,w,h){hkOrig=null;try{if(source===$('video')){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(source,0,0,w,h);c.toBlob(b=>{hkOrig=b;},'image/jpeg',.95);}else if(hkLastFile){hkOrig=hkLastFile;}else{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(source,0,0,w,h);c.toBlob(b=>{hkOrig=b;},'image/jpeg',.95);}}catch(e){}}
if($('photo'))$('photo').addEventListener('change',e=>{hkLastFile=(e.target.files&&e.target.files[0])||null;},true);
const origNext=nextScan;nextScan=function(reopen=true){hkOrig=null;clearTimeout(autoTimer);++seq;base=null;geom=null;ocrPending=false;panel.hidden=true;legend.hidden=true;$('studentId').value='';$('identityOK').checked=false;return origNext(reopen);};

const rapid=document.createElement('input');rapid.type='checkbox';rapid.checked=true;rapid.style.width='auto';
const rapidLabel=document.createElement('label');rapidLabel.style.cssText='display:flex;gap:8px;align-items:center;margin:12px 0';rapidLabel.append(rapid,document.createTextNode('تصحيح سريع — حفظ تلقائي ومراجعة لاحقًا'));$('camBtn').parentElement.before(rapidLabel);
rapid.onchange=()=>{clearTimeout(autoTimer);if(rapid.checked&&detected&&!batchRunning)scheduleSave(ocrPending?6000:500);};
function scheduleSave(ms){clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(rapid.checked&&detected&&!batchRunning&& !$('scan').classList.contains('hide'))saveResult();},ms);}
function makeRecord(exam,answers,name,id,filename='',note=''){
 if(exam.roster?.length&&!matchRoster(exam))note='تعذر التحقق من كود الورقة المخصصة';
 const opt=exam.sheet||{legacy:true,name:true,id:true};let correct=0,wrong=0,blank=0,uncertain=0;
 answers.forEach((v,i)=>{if(v===-2)uncertain++;else if(v===-1)blank++;else if(v===exam.key[i])correct++;else wrong++;});
 return {id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),examId:exam.id,exam:exam.name,student:opt.name?(name||'اسم غير مقروء'):(id||'بدون اسم'),studentId:opt.id?id:'',total:exam.n,correct,wrong,blank,uncertain,key:exam.key.slice(),answers:answers.map(v=>v===-2?'?':v===-1?'-':letters[v]).join(' '),identityReview:!!(opt.name||opt.id),reviewRequired:!!(uncertain||opt.name||opt.id||note),sourceFile:filename,reviewNote:note,date:new Date().toISOString(),updatedAt:Date.now()};
}

const HK_REVIEW_DB='hakem-review-images-v1';
function hkOpenReviewDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open(HK_REVIEW_DB,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('sheets'))q.result.createObjectStore('sheets');};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
let hkOrig=null,hkLastFile=null,hkQueue=Promise.resolve();
const HK_G='#16a34a',HK_R='#dc2626',HK_O='#d97706';
function hkLoad(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im);};im.onerror=()=>{URL.revokeObjectURL(u);rej(Error('img'));};im.src=u;});}
function hkToBlob(c,q){return new Promise(r=>c.toBlob(r,'image/jpeg',q));}
async function hkBuildMarked(a){
 let im=null;
 if(a.orig){try{const t=await hkLoad(a.orig);if(Math.abs(t.naturalWidth/t.naturalHeight-a.width/a.height)<.02)im=t;}catch(e){}}
 if(!im)im=await hkLoad(a.blob);
 const cap=Math.min(1,3000/Math.max(im.naturalWidth,im.naturalHeight)),W=Math.round(im.naturalWidth*cap),H=Math.round(im.naturalHeight*cap),s=W/a.width;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);
 const g=a.geometry,rad=Math.max(5,Math.min(12,Math.hypot(g.corners[1][0]-g.corners[0][0],g.corners[1][1]-g.corners[0][1])/525*5.4))*s,lw=Math.max(2,rad*.3);
 const ring=(p,col,dash)=>{if(!p)return;x.beginPath();x.arc(p[0]*s,p[1]*s,rad,0,Math.PI*2);x.setLineDash(dash?[rad*.5,rad*.4]:[]);x.strokeStyle=col;x.lineWidth=lw;x.stroke();x.setLineDash([]);};
 (a.answers||[]).forEach((v,i)=>{const row=g.bubbles[i],k=(a.key||[])[i];if(!row)return;
  if(v>=0){if(v===k)ring(row[v],HK_G);else{ring(row[v],HK_R);ring(row[k],HK_G);}}
  else if(v===-1){ring(row[k],HK_G,true);}
  else{(g.scores&&g.scores[i]||[]).forEach((sc,j)=>{if(sc>=.09)ring(row[j],HK_O);});ring(row[k],HK_G,true);}
 });
 return hkToBlob(c,.88);
}
async function hkPut(id,asset){const db=await hkOpenReviewDB();return new Promise((res,rej)=>{const tx=db.transaction('sheets','readwrite');tx.objectStore('sheets').put(asset,id);tx.oncomplete=()=>{db.close();res();};tx.onerror=()=>{db.close();rej(tx.error);};});}
function hkSaveReviewImage(id,imageData,geometry,answers,key,orig){
 if(!imageData||!geometry)return;
 hkQueue=hkQueue.then(async()=>{try{
  const c=document.createElement('canvas');c.width=imageData.width;c.height=imageData.height;const cx=c.getContext('2d'),pixels=cx.createImageData(imageData.width,imageData.height);pixels.data.set(imageData.data);cx.putImageData(pixels,0,0);
  const blob=await hkToBlob(c,.78);if(!blob)return;
  const asset={blob,geometry,answers,key,width:c.width,height:c.height,orig:orig||null,marked:null};
  try{asset.marked=await hkBuildMarked(asset);}catch(e){console.warn('marked copy failed',e);}
  await hkPut(id,asset);
 }catch(e){console.warn('Could not retain review image',e);}});
}
async function hkGetReviewImage(id){const db=await hkOpenReviewDB();return new Promise((resolve,reject)=>{const q=db.transaction('sheets','readonly').objectStore('sheets').get(id);q.onsuccess=()=>{db.close();resolve(q.result||null);};q.onerror=()=>{db.close();reject(q.error);};});}
function persist(r){
 if(base&&geom){try{const snap={width:base.width,height:base.height,data:new Uint8ClampedArray(base.data)};const geo=JSON.parse(JSON.stringify(geom));hkSaveReviewImage(r.id,snap,geo,(detected||geo.answers||[]).slice(),r.key||active?.key||[],hkOrig);r.hasPhoto=true;}catch(e){console.warn('Review snapshot failed',e);}}
 if(r.identityReview&&base&&geom){try{const opt=active?.sheet||{legacy:true};const thumb=crop(opt.legacy?72:75,opt.legacy?43:49,opt.legacy?375:520,76);const small=document.createElement('canvas');small.width=440;small.height=Math.round(thumb.height*440/thumb.width);small.getContext('2d').drawImage(thumb,0,0,small.width,small.height);localStorage.setItem('hk_crop_'+r.id,small.toDataURL('image/jpeg',.62));}catch(e){}}
 if(r.studentId&&results.some(x=>x.examId===r.examId&&x.studentId===r.studentId)){r.reviewRequired=true;r.reviewNote='كود مكرر — تحقق قبل اعتماد الدرجة';}
 results.push(r);if(!store('sg_results',results)){results.pop();return false;}return true;
}
saveResult=function(){
 if(!detected||!active||batchRunning)return;clearTimeout(autoTimer);
 const wasCamera=rearm,match=matchRoster(active);const r=makeRecord(active,detected,student.value.trim(),$('studentId').value.trim(),'','');if(match&&match.id===r.studentId&&match.name===r.student){r.identityReview=false;r.reviewRequired=!!r.uncertain;}
 if(!persist(r))return;nextScan(wasCamera&&rapid.checked);$('status').textContent='تم حفظ '+r.student+' — '+r.correct+'/'+r.total+(r.reviewRequired?' (مراجعة لاحقًا)':'')+'. ضع الورقة التالية.';
};
const bulk=document.createElement('div');bulk.className='space';
bulk.innerHTML='<label class="file" for="batchPhotos" style="display:block">اختيار مجموعة صور — حتى 50 ورقة</label><input type="file" id="batchPhotos" multiple accept="image/*" hidden><p id="batchProgress" role="status" class="muted"></p><button id="batchCancel" class="secondary" hidden>إيقاف بعد الورقة الحالية</button><div id="batchErrors" class="muted"></div>';
$('camBtn').parentElement.after(bulk);
let cancelBatch=false;
$('batchCancel').onclick=()=>{cancelBatch=true;};
function openImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im);};im.onerror=()=>{URL.revokeObjectURL(url);reject(Error('تعذر فتح الصورة'));};im.src=url;});}
function batchOCR(exam){
 const match=matchRoster(exam);if(match)return Promise.resolve(match);
 const opt=exam.sheet||{legacy:true,name:true,id:true};
 if((!opt.name&&!opt.id)||!window.AndroidBridge||typeof AndroidBridge.recognize!=='function')return Promise.resolve({name:'',id:''});
 const nr=opt.legacy?[107,44,261,73]:[78,54,opt.id===false?517:362,74],ir=opt.legacy?[277,44,373,73]:[384,54,517,74];
 const token='batch-'+(++seq)+'-'+Date.now();
 return new Promise(resolve=>{let t;const finish=v=>{clearTimeout(t);ocrWaiters.delete(token);resolve(v);};ocrWaiters.set(token,finish);t=setTimeout(()=>finish({name:'',id:''}),8500);
 try{AndroidBridge.recognize(token,crop(...nr).toDataURL('image/png').split(',')[1],crop(...ir).toDataURL('image/png').split(',')[1]);}catch(e){finish({name:'',id:''});}});
}
$('batchPhotos').onchange=async ev=>{
 const files=Array.from(ev.target.files||[]);ev.target.value='';if(!files.length||batchRunning)return;
 if(!active){alert('اختر الامتحان أولًا.');return;}if(detected){alert('احفظ الورقة الحالية أو تجاهلها أولًا.');return;}if(files.length>50){alert('اختر 50 صورة أو أقل لكل دفعة.');return;}
 const exam=JSON.parse(JSON.stringify(active));batchRunning=true;cancelBatch=false;clearTimeout(autoTimer);stopCamera();$('camBtn').disabled=true;snap.disabled=true;$('batchPhotos').disabled=true;$('photo').disabled=true;$('batchCancel').hidden=false;
 let saved=0,failed=[],pending=0;const temp=document.createElement('canvas'),ctx=temp.getContext('2d',{willReadFrequently:true});
 try{for(let i=0;i<files.length&&!cancelBatch;i++){
 const file=files[i];$('batchProgress').textContent='جاري تصحيح '+(i+1)+' / '+files.length+' — '+file.name;
 try{const im=await openImage(file),scale=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));temp.width=Math.round(im.naturalWidth*scale);temp.height=Math.round(im.naturalHeight*scale);ctx.drawImage(im,0,0,temp.width,temp.height);
 base=ctx.getImageData(0,0,temp.width,temp.height);geom=OMR.detect(base.data,temp.width,temp.height,exam.n,exam.k);
 const quality=geom.alignment.map(x=>x.quality).sort((a,b)=>a-b);if(quality[Math.floor(quality.length/2)]<.10)throw Error('محاذاة غير موثوقة');
 hkOrig=file;const identity=await batchOCR(exam),r=makeRecord(exam,geom.answers,identity.name,identity.id,file.name);
 const match=matchRoster(exam);if(match&&match.id===r.studentId&&match.name===r.student){r.identityReview=false;r.reviewRequired=!!r.uncertain;}if(!persist(r))throw Error('تعذر التخزين المحلي');saved++;if(r.reviewRequired)pending++;
 }catch(error){failed.push(file.name+': '+error.message);}finally{base=null;geom=null;hkOrig=null;}
 await new Promise(r=>setTimeout(r,0));
 }}finally{batchRunning=false;$('camBtn').disabled=false;snap.disabled=false;$('batchPhotos').disabled=false;$('photo').disabled=false;$('batchCancel').hidden=true;
 $('batchProgress').textContent='انتهت الدفعة: '+saved+' محفوظة، '+pending+' للمراجعة، '+failed.length+' فشل، '+(files.length-saved-failed.length)+' لم تُعالج.';
 $('batchErrors').textContent=failed.join(' | ');renderResults(); }
};
const originalResults=renderResults;
renderResults=function(){originalResults();const table=$('resultTable').querySelector('table');if(!table)return;
 const th=document.createElement('th');th.textContent='مراجعة لاحقًا';table.tHead.rows[0].append(th);
 Array.from(table.tBodies[0].rows).forEach((tr,i)=>{const r=results[i],td=tr.insertCell(),btn=document.createElement('button');btn.className='secondary';btn.textContent=r.reviewRequired?'راجع':'تعديل';btn.onclick=()=>editRecord(r.id);td.append(btn);});};
function editRecord(id){
 const r=results.find(x=>x.id===id);if(!r)return;
 const box=document.createElement('div');box.className='card';box.innerHTML='<h3>مراجعة الطالب</h3><label>الاسم</label><input class="revName"><label>الكود</label><input class="revId"><p class="muted"></p><div class="revQuestions"></div><button class="revSave">حفظ المراجعة</button> <button class="secondary revCancel">إلغاء</button>';
 const existing=document.getElementById('hkReview');if(existing)existing.remove();box.id='hkReview';$('resultTable').before(box);
 
const thumb=localStorage.getItem('hk_crop_'+r.id);if(thumb){const image=document.createElement('img');image.src=thumb;image.style.cssText='width:100%;max-height:110px;object-fit:contain';box.querySelector('.revName').before(image);}
const reviewWrap=document.createElement('div');reviewWrap.style.cssText='margin:12px 0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start';
const reviewCanvas=document.createElement('canvas');reviewCanvas.style.cssText='width:100%;height:auto;border:1px solid #ddd;background:#fff';
const tableWrap=document.createElement('div');tableWrap.style.cssText='max-height:520px;overflow:auto';
const reviewTable=document.createElement('table');reviewTable.style.cssText='width:100%;font-size:12px;border-collapse:collapse';
reviewTable.innerHTML='<thead><tr><th>سؤال</th><th>إجابة الطالب</th><th>المفتاح</th><th>الحالة</th></tr></thead><tbody></tbody>';
tableWrap.append(reviewTable);reviewWrap.append(reviewCanvas,tableWrap);box.querySelector('.revQuestions').before(reviewWrap);
const oldAns=String(r.answers||'').split(' ');
const answerIndex=v=>v==='?'?-2:v==='-'?-1:letters.indexOf(v);
oldAns.forEach((v,i)=>{const tr=document.createElement('tr'),studentAnswer=v==='?'?'غير واضح':v==='-'?'فارغ':v,keyAnswer=letters[(r.key||key||[])[i]],status=v==='?'?'غير واضح':v==='-'?'فارغ':v===keyAnswer?'صحيح':'خطأ';[String(i+1),studentAnswer,keyAnswer||'—',status].forEach((t,j)=>{const td=document.createElement('td');td.textContent=t;td.style.cssText='padding:5px;border-bottom:1px solid #ddd;'+(j===3?(status==='صحيح'?'color:#16803c':status==='خطأ'?'color:#dc2626':'color:#b7791f'):'');tr.append(td);});reviewTable.tBodies[0].append(tr);});
hkGetReviewImage(r.id).then(asset=>{if(!asset)return;const url=URL.createObjectURL(asset.blob),im=new Image();im.onload=()=>{reviewCanvas.width=asset.width;reviewCanvas.height=asset.height;const c=reviewCanvas.getContext('2d');c.drawImage(im,0,0);URL.revokeObjectURL(url);const radius=Math.max(5,Math.min(12,Math.hypot(asset.geometry.corners[1][0]-asset.geometry.corners[0][0],asset.geometry.corners[1][1]-asset.geometry.corners[0][1])/525*5.4));const ring=(pt,color)=>{if(!pt)return;c.beginPath();c.arc(pt[0],pt[1],radius,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=Math.max(2,radius*.3);c.stroke();};asset.geometry.bubbles.forEach((row,i)=>{const v=answerIndex(oldAns[i]||'?'),k=(r.key||key||[])[i];if(v>=0)ring(row[v],v===k?'#16a34a':'#dc2626');if(v!==k&&k!==undefined)ring(row[k],'#16a34a');});};im.src=url;}).catch(e=>console.warn(e));
hkGetReviewImage(r.id).then(asset=>{if(!asset||(!asset.marked&&!asset.orig))return;const holder=document.createElement('div'),bar=document.createElement('div'),img=document.createElement('img');bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px';img.style.cssText='width:100%;height:auto;border:2px solid #0f766e;border-radius:6px;display:block';let cur=null;
const show=b=>{if(cur)URL.revokeObjectURL(cur);cur=URL.createObjectURL(b);img.src=cur;};
const mk=(label,b)=>{if(!b)return;const x=document.createElement('button');x.className='secondary';x.type='button';x.textContent=label;x.onclick=()=>show(b);bar.append(x);};
mk('الورقة المصححة',asset.marked);mk('الصورة الأصلية',asset.orig||asset.blob);
const openBig=()=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#111;z-index:99999;overflow:auto;-webkit-overflow-scrolling:touch';let wpx=Math.max(window.innerWidth,360);const big=document.createElement('img');big.src=img.src;big.style.cssText='display:block;max-width:none;height:auto;width:'+wpx+'px';const tb=document.createElement('div');tb.style.cssText='position:fixed;top:8px;left:8px;right:8px;z-index:100000;display:flex;gap:8px;justify-content:space-between;pointer-events:none';const mkb=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='width:auto;padding:10px 18px;font-size:20px;pointer-events:auto';b.onclick=f;return b;};const left=document.createElement('div');left.style.cssText='display:flex;gap:8px';left.append(mkb('+',()=>{wpx=Math.min(wpx*1.5,window.innerWidth*6);big.style.width=wpx+'px';}),mkb('−',()=>{wpx=Math.max(wpx/1.5,window.innerWidth);big.style.width=wpx+'px';}));tb.append(left,mkb('✕',()=>o.remove()));o.append(big,tb);document.body.append(o);};
img.onclick=openBig;const hint=document.createElement('p');hint.className='muted';hint.textContent='اضغط على الصورة لتكبيرها (+ / −)';holder.append(hint);
show(asset.marked||asset.orig);holder.prepend(bar,img);reviewCanvas.replaceWith(holder);}).catch(e=>console.warn(e));
box.querySelector('.revName').value=r.student;box.querySelector('.revId').value=r.studentId||'';box.querySelector('p').textContent='المصدر: '+(r.sourceFile||'الكاميرا')+' — '+r.correct+'/'+r.total;
 const ex=exams.find(e=>e.id===r.examId),key=r.key||ex?.key,answers=String(r.answers||'').split(' ');
 if(key&&answers.length===r.total){answers.forEach((v,i)=>{if(v!=='?')return;const label=document.createElement('label');label.textContent='سؤال '+(i+1)+' — الصحيح '+letters[key[i]];const select=document.createElement('select');select.dataset.q=i;for(const opt of ['?','-',...letters.slice(0,ex?.k||5)]){const o=document.createElement('option');o.value=opt;o.textContent=opt;select.append(o);}label.append(select);box.querySelector('.revQuestions').append(label);});}
 box.querySelector('.revCancel').onclick=()=>box.remove();box.querySelector('.revSave').onclick=()=>{r.student=box.querySelector('.revName').value.trim()||'اسم غير مقروء';r.studentId=box.querySelector('.revId').value.trim();for(const select of box.querySelectorAll('[data-q]'))answers[+select.dataset.q]=select.value;
 if(key&&answers.length===r.total){r.answers=answers.join(' ');r.correct=r.wrong=r.blank=r.uncertain=0;answers.forEach((v,i)=>{if(v==='?')r.uncertain++;else if(v==='-')r.blank++;else if(letters.indexOf(v)===key[i])r.correct++;else r.wrong++;});}
 if(key&&answers.length===r.total){const codes=answers.map(answerIndex),kk=key.slice();hkQueue=hkQueue.then(async()=>{try{const a=await hkGetReviewImage(r.id);if(!a)return;a.answers=codes;a.key=kk;a.marked=await hkBuildMarked(a);await hkPut(r.id,a);}catch(e){console.warn(e);}});}
 r.identityReview=false;r.reviewNote='';r.reviewRequired=!!r.uncertain;r.updatedAt=Date.now();store('sg_results',results);box.remove();renderResults();};box.scrollIntoView({block:'start'});
}
const origRows=exportRows;exportRows=function(){let rows=origRows();rows[0].splice(1,0,'رقم الطالب');rows[0].push('حالة المراجعة','ملف الصورة','صورة الأصل محفوظة في التطبيق');for(let i=1;i<rows.length;i++){rows[i].splice(1,0,results[i-1].studentId||'');rows[i].push(results[i-1].reviewRequired?'مبدئي - يحتاج مراجعة':'تمت المراجعة',results[i-1].sourceFile||'',results[i-1].hasPhoto?'نعم':'لا');}return rows;};
})();

