import React,{useEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,ImageOff} from 'lucide-react'
import './vehicle-detail.css'

export default function VehicleDetailGallery({photos,name}){
  const [active,setActive]=useState(0), thumbnails=useRef(null), start=useRef(null)
  const [unavailable,setUnavailable]=useState({})
  const count=photos.length
  const index=Math.min(active,Math.max(0,count-1))
  const step=change=>setActive(i=>Math.max(0,Math.min(count-1,i+change)))
  useEffect(()=>{
    const list=thumbnails.current,node=list?.children[index]
    if(!node)return
    const box=list.getBoundingClientRect(), current=node.getBoundingClientRect()
    if(current.left<box.left)list.scrollLeft-=box.left-current.left+6
    if(current.right>box.right)list.scrollLeft+=current.right-box.right+6
  },[index])
  function onTouchEnd(e){
    const t=e.changedTouches[0], s=start.current
    start.current=null
    if(!s||!t)return
    const dx=t.clientX-s.x,dy=t.clientY-s.y
    if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.3)step(dx<0?1:-1)
  }
  function onKey(e){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1)
    }
  }
  return <section className="yv-gallery" aria-label={'Photos de '+name} onKeyDown={onKey}>
    <div className="yv-view" onTouchStart={e=>{const t=e.touches[0];start.current=t?{x:t.clientX,y:t.clientY}:null}} onTouchEnd={onTouchEnd} onTouchCancel={()=>{start.current=null}}>
      {count&&!unavailable[index]?<img className="yv-main-photo" key={photos[index]} src={photos[index]} alt={name+' · photo '+(index+1)} fetchPriority={index===0?'high':'auto'} decoding="async" onError={()=>setUnavailable(prev=>({...prev,[index]:true}))}/>:<p className="yv-missing"><ImageOff size={25} aria-hidden="true"/>{count?'Photo momentanément indisponible':'Photos à venir'}</p>}
      {count>1&&<>
        <button className="yv-photo-arrow yv-photo-prev" type="button" onClick={()=>step(-1)} disabled={index===0} aria-label="Photo précédente"><ChevronLeft size={23} aria-hidden="true"/></button>
        <button className="yv-photo-arrow yv-photo-next" type="button" onClick={()=>step(1)} disabled={index===count-1} aria-label="Photo suivante"><ChevronRight size={23} aria-hidden="true"/></button>
        <span className="yv-counter" aria-live="polite" aria-atomic="true">{index+1} / {count}</span>
      </>}
    </div>
    {count>1&&<div className="yv-thumbnails" ref={thumbnails} aria-label="Toutes les photos">
      {photos.map((src,i)=><button type="button" key={src} onClick={()=>setActive(i)} aria-pressed={i===index} aria-label={'Afficher la photo '+(i+1)}>
        <img src={src} alt="" loading="lazy" decoding="async"/><span aria-hidden="true">{i+1}</span>
      </button>)}
    </div>}
  </section>
}
