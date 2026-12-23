function density(file,par){
 const cv=document.createElement('canvas'),n=168;cv.width=cv.height=n;
 const ctx=cv.getContext('2d',{willReadFrequently:true}),factor=n*par.zoom*.01/Math.min(file.width,file.height);
 const w=file.width*factor,h=file.height*factor;
 ctx.imageSmoothingQuality='high';ctx.drawImage(file,(n-w)*.5-par.panX*.006*w,(n-h)*.5-par.panY*.006*h,w,h);
 const picture=ctx.getImageData(0,0,n,n),p=picture.data,l=new Float32Array(n*n);
 let values=[];
 for(let i=0;i<l.length;i++){
    let r=i*4;l[i]=(p[r]*.24+p[r+1]*.66+p[r+2]*.10)/255;
    if(p[r+3]>60)values.push(l[i])
 }
 if(!values.length)throw Error('画面为空，试试把主体往中心挪。');
 values.sort((a,b)=>a-b);
 const lo=values[Math.floor(values.length*.03)],hi=values[Math.floor(values.length*.97)];
 const map=new Uint8Array(l.length);
 for(let i=0;i<l.length;i++){
   let r=i*4;
   let v=(l[i]-(lo+hi)*.5)/Math.max(.34,hi-lo);
   v=Math.min(1,Math.max(0,.46+(par.invert?-v:v)*par.contrast*.01));
   const edge=Math.hypot((l[i+1]??l[i])-(l[i-1]??l[i]),(l[i+n]??l[i])-(l[i-n]??l[i]));
   let avg=0,weight=0;
   for(let dy=-4;dy<=4;dy+=2)for(let dx=-4;dx<=4;dx+=2){
     let xi=i%n+dx,yi=(i/n|0)+dy;if(xi>=0&&xi<n&&yi>=0&&yi<n){avg+=l[yi*n+xi];weight++}
   }
   const delta=(l[i]-avg/weight)*(par.invert?-1:1);
   const intensity=Math.max(0,Math.min(1,v*.95+delta*.82+Math.min(.12,edge*.20)))*(p[r+3]/255);
   map[i]=Math.round(255*intensity);p[r]=map[i]*.86;p[r+1]=map[i]*.933;p[r+2]=map[i];p[r+3]=255
 }
 return btoa(String.fromCharCode(...map));
}
