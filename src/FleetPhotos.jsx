import React,{useEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight} from 'lucide-react'

export default function FleetPhotos({vehicle,href}){
  const photos=[...new Set((vehicle.photos||[]).filter(Boolean))]
  const [active,setActive]=useState(0), rail=useRef(null)
  const count=photos.length
  useEffect(()=>{
    const scroller=rail.current
    if(!scroller)return
    const resize=new ResizeObserver(()=>{
      const i=Number(scroller.dataset.index)||0
      scroller.scrollTo({left:scroller.clientWidth*i,behavior:'instant'})
    })
    resize.observe(scroller);return()=>resize.disconnect()
  },[])
  function previousOrNext(offset){
    const scroller=rail.current
    if(!scroller)return
    const i=Math.max(0,Math.min(count-1,active+offset))
    const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    scroller.scrollTo({left:scroller.clientWidth*i,behavior:motion})
  }
  return <div className="yd-fleet-visual">
    {count?<div className="yd-fleet-rail" ref={rail} data-index={active} role="group" aria-label={'Photos de '+vehicle.name} tabIndex={count>1?0:undefined}
      onScroll={e=>{const el=e.currentTarget;if(el.clientWidth)setActive(Math.round(el.scrollLeft/el.clientWidth))}}
      onKeyDown={e=>{if(count>1&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();previousOrNext(e.key==='ArrowLeft'?-1:1)}}}>
      {photos.map((src,i)=><a href={href} className="yd-fleet-shot" key={src} tabIndex={i===active?0:-1} aria-label={'Ouvrir la fiche de '+vehicle.name+' · photo '+(i+1)}>
        <img src={src} alt={vehicle.name+' · photo '+(i+1)} loading="lazy" decoding="async" draggable="false"/>
      </a>)}
    </div>:<a className="yd-fleet-shot yd-fleet-empty" href={href}>Voir la fiche · Photos à venir</a>}
    {count>1&&<div className="yd-fleet-nav">
      <button type="button" aria-label={'Photo précédente : '+vehicle.name} disabled={active<=0} onClick={()=>previousOrNext(-1)}><ChevronLeft size={20} aria-hidden="true"/></button>
      <span className="yd-fleet-counter" aria-live="polite">Photo {Math.min(active+1,count)} / {count}</span>
      <button type="button" aria-label={'Photo suivante : '+vehicle.name} disabled={active>=count-1} onClick={()=>previousOrNext(1)}><ChevronRight size={20} aria-hidden="true"/></button>
    </div>}
  </div>
}
