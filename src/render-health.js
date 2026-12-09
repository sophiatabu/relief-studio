// A fully black opaque silhouette is a failed render, not a finished badge.
// Transparent padding is ignored and even very dark visible colour is accepted.
export function isBlackSilhouette(pixels) {
 let opaque=0;
 for(let i=0;i<pixels.length;i+=4){
  if(pixels[i+3]<200)continue;
  opaque++;
  if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>2)return false;
 }
 return opaque>=8;
}

export function createRenderHealthCheck(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 return source=>{
  context.clearRect(0,0,128,128);context.drawImage(source,0,0,128,128);
  const pixels=context.getImageData(0,0,128,128).data;
  return !isBlackSilhouette(pixels)&&!isBlackInterior(pixels,128,128);
 };
}

// Highlights around a failed black surface must not make it pass the check.
// Erode the alpha mask by one pixel to disregard the thin outer edge.
export function isBlackInterior(pixels,width,height){
 let interior=0,black=0;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  let covered=true;
  for(let dy=-1;dy<=1&&covered;dy++)for(let dx=-1;dx<=1;dx++){
   if(pixels[((y+dy)*width+x+dx)*4+3]<200){covered=false;break;}
  }
  if(!covered)continue;
  interior++;
  const i=(y*width+x)*4;
  if(Math.max(pixels[i],pixels[i+1],pixels[i+2])<=2)black++;
 }
 return interior>=16&&black/interior>=.75;
}
