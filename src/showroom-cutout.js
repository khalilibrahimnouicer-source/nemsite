import {dimension} from './showroom-mask.js'

function canvas(w,h){
 const result=document.createElement('canvas');result.width=w;result.height=h;return result
}
function workerMask(pixels){
 return new Promise((ok,fail)=>{
   const worker=new Worker(new URL('./showroom-removal.worker.js',import.meta.url),{type:'module'})
   const timer=setTimeout(()=>finish(new Error('Détourage trop long')),23000)
   function finish(error,alpha){clearTimeout(timer);worker.terminate();if(error)fail(error);else ok(alpha)}
   worker.onmessage=({data})=>finish(data.error&&new Error(data.error),data.alpha)
   worker.onerror=()=>finish(new Error('Détourage indisponible sur cet appareil'))
   worker.postMessage({pixels},[pixels.buffer])
 })
}
export async function makeShowroomCutout(source){
 const objectURL=source instanceof Blob?URL.createObjectURL(source):null
 try{
  const img=new Image()
  if(!objectURL)img.crossOrigin='anonymous'
  img.src=objectURL||source
  await img.decode()
  if(!img.naturalWidth||!img.naturalHeight)throw new Error('Image non lisible')
  const input=canvas(dimension,dimension),c=input.getContext('2d',{willReadFrequently:true})
  const scale=Math.min(dimension/img.naturalWidth,dimension/img.naturalHeight)
  const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale),x=Math.floor((dimension-w)/2),y=Math.floor((dimension-h)/2)
  c.fillStyle='#252a31';c.fillRect(0,0,dimension,dimension);c.drawImage(img,x,y,w,h)
  const alpha=await workerMask(c.getImageData(0,0,dimension,dimension).data)
  let left=w,top=h,right=0,bottom=0
  const pixels=c.createImageData(dimension,dimension)
  for(let i=0;i<alpha.length;i++){
   const ix=i%dimension,iy=(i/dimension)|0
   if(ix<x||ix>=x+w||iy<y||iy>=y+h)continue
   pixels.data[i*4+3]=alpha[i]
   if(alpha[i]>101){left=Math.min(left,ix-x);top=Math.min(top,iy-y);right=Math.max(right,ix-x);bottom=Math.max(bottom,iy-y)}
  }
  if(right-left<w*.30||bottom-top<h*.17)throw new Error('La voiture est trop petite ou mal détectée')
  c.putImageData(pixels,0,0)
  const extent=Math.min(1,1050/Math.max(img.naturalWidth,img.naturalHeight)),ow=Math.round(img.naturalWidth*extent),oh=Math.round(img.naturalHeight*extent)
  const base=canvas(ow,oh),b=base.getContext('2d');b.drawImage(img,0,0,ow,oh)
  b.globalCompositeOperation='destination-in';b.drawImage(input,x,y,w,h,0,0,ow,oh)
  const L=Math.floor(Math.max(0,left-3)*ow/w),T=Math.floor(Math.max(0,top-3)*oh/h),R=Math.ceil(Math.min(w,right+4)*ow/w),B=Math.ceil(Math.min(h,bottom+4)*oh/h)
  const output=canvas(R-L,B-T);output.getContext('2d').drawImage(base,L,T,R-L,B-T,0,0,R-L,B-T)
  return {data:output.toDataURL('image/webp',.88),width:output.width,height:output.height}
 }finally{if(objectURL)URL.revokeObjectURL(objectURL)}
}
