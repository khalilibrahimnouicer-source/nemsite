export const dimension=320
export function carMask(scores,width,height){
  let low=Infinity,high=-Infinity
  for(const s of scores){if(s<low)low=s;if(s>high)high=s}
  if(!Number.isFinite(high)||high-low<.09)throw new Error('Détourage peu fiable')
  const mask=Float32Array.from(scores,v=>(v-low)/(high-low))
  const seen=new Int32Array(mask.length), queue=new Int32Array(mask.length)
  let best=0,bestLabel=0,id=0,n=0
  for(let i=0;i<mask.length;i++){
    if(seen[i]||mask[i]<.56)continue
    let tail=1,head=0,sy=0
    queue[0]=i; seen[i]=++id
    const visit=j=>{if(!seen[j]&&mask[j]>=.56){seen[j]=id;queue[tail++]=j}}
    while(head<tail){
      const j=queue[head++],x=j%width,y=(j/width)|0
      sy+=y
      if(x)visit(j-1);if(x+1<width)visit(j+1);if(y)visit(j-width);if(y+1<height)visit(j+width)
    }
    const weight=tail*(.63+.75*sy/(tail*height))
    if(weight>best){best=weight;bestLabel=id;n=tail}
  }
  if(n<width*height*.045||n>width*height*.84)throw new Error('Voiture mal isolée')
  const alpha=new Uint8ClampedArray(mask.length)
  for(let j=0;j<mask.length;j++){
    if(mask[j]<.19)continue
    let kept=seen[j]===bestLabel
    if(!kept){
      const x=j%width,y=(j/width)|0
      for(let oy=-2;oy<=2&&!kept;oy++)for(let ox=-2;ox<=2&&!kept;ox++){
        if(x+ox>=0&&x+ox<width&&y+oy>=0&&y+oy<height&&seen[j+oy*width+ox]===bestLabel)kept=true
      }
    }
    if(kept)alpha[j]=Math.round(255*Math.max(0,Math.min(1,(mask[j]-.19)/.58)))
  }
  return alpha
}
