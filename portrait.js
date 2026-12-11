// Remove a contiguous, near-uniform backdrop without changing the account photo.
export function cutBackdrop(image){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,256/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=frame.data;
  const w=canvas.width,h=canvas.height,last=w*h-1;
  for(const seed of [0,w-1,last-w+1,last]){
    const color=pixels.slice(seed*4,seed*4+3),queue=[];
    function add(i){
      const k=i*4;
      if(!pixels[k+3]||Math.max(...color.map((v,j)=>Math.abs(v-pixels[k+j])))>36)return;
      pixels[k+3]=0;queue.push(i);
    }
    add(seed);
    for(let j=0;j<queue.length;j++){
      const i=queue[j];
      if(i%w)add(i-1);if(i%w<w-1)add(i+1);
      if(i>=w)add(i-w);if(i<=last-w)add(i+w);
    }
  }
  ctx.putImageData(frame,0,0);return canvas.toDataURL();
}
