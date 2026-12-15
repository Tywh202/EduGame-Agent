// The rail renderer passes the last rendered lake frame to the field scene;
// after a reload the same panoramic lakeshore still introduces the epilogue.
let lastLake;
export function holdLakeShot(source){
  if(!source?.width||!source?.height)return;
  const still=document.createElement('canvas');
  still.width=source.width;still.height=source.height;
  const ctx=still.getContext('2d');ctx.drawImage(source,0,0);
  lastLake=still;
}
export function loadVistas(){
  const image=new Image();image.decoding='async';
  image.src=new URL('./mine-vistas.webp',import.meta.url).href;
  return image;
}
export function drawStage(ctx,w,h,panorama){
  if(lastLake){
    const scale=Math.max(w/lastLake.width,h/lastLake.height);
    ctx.drawImage(lastLake,(w-lastLake.width*scale)/2,(h-lastLake.height*scale)/2,lastLake.width*scale,lastLake.height*scale);
  }else if(panorama.complete&&panorama.naturalWidth){
    const pw=panorama.naturalWidth,ph=Math.floor(panorama.naturalHeight/3);
    const scale=Math.max(w/pw,h/ph);
    ctx.drawImage(panorama,0,panorama.naturalHeight-ph,pw,ph,(w-pw*scale)/2,(h-ph*scale)/2,pw*scale,ph*scale);
  }else{
    ctx.fillStyle='#406e71';ctx.fillRect(0,0,w,h);
  }
}
