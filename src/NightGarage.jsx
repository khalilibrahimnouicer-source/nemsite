import React,{useEffect,useRef,useState} from 'react'
import './night-garage.css'
import cuts from './garage-cutouts.json'
import {sameGarageSource,curatedGarageSource} from './showroom-source'

// Asset ratios keep each contact shadow proportional to its own cutout.
const cutHeights=[538,562,581,639,568,560,459]
// Wheel-to-floor anchor points are measured per cutout, not per model class.
const contacts=[[47,93,82],[47,93,83],[56,93,81],[61,92,84],[45,91,84],[52,94,83],[54,95,82]]
const clamp=x=>Math.max(0,Math.min(1,x))

export default function NightGarage({vehicles,formatPricing,isPriceVisible,onReserve}){
  const section=useRef(null), rail=useRef(null), stage=useRef(null), current=useRef(0)
  const [active,setActive]=useState(0), [reduced,setReduced]=useState(false), [reflections,setReflections]=useState(()=>matchMedia('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches)
  const [bad,setBad]=useState({})
  const count=vehicles.length, vehicle=vehicles[active] || vehicles[0]
  useEffect(()=>{
    const mq=matchMedia('(prefers-reduced-motion: reduce)'), rq=matchMedia('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)')
    const sync=()=>{setReduced(mq.matches);setReflections(rq.matches)}
    sync();mq.addEventListener('change',sync);rq.addEventListener('change',sync)
    return()=>{mq.removeEventListener('change',sync);rq.removeEventListener('change',sync)}
  },[])
  useEffect(()=>{
    const wrap=section.current,sticky=stage.current,track=rail.current
    if(!wrap||!sticky||!track)return
    let frame=0, needsMeasure=true, span=0, start=0, height=0, last=-999
    function draw(){
      frame=0
      if(reduced){track.style.setProperty('--shift',-current.current*100+'%');return}
      if(needsMeasure){
        height=sticky.offsetHeight
        span=wrap.offsetHeight-height
        start=wrap.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(sticky).top)||0)
        needsMeasure=false
      }
      if(span<=0)return
      const progress=clamp((scrollY-start)/span)
      if(Math.abs(progress-last)<.00015)return
      last=progress
      const v=progress*(count-1),depth=.64*progress+.36*(1-(1-progress)**3)
      // Scroll uses cached bounds. Geometry is measured only on layout changes.
      track.style.setProperty('--shift',(-v*100).toFixed(3)+'%')
      sticky.style.setProperty('--ng-car-rise',(-depth*height*.061).toFixed(2)+'px')
      const next=Math.round(v);if(next!==current.current){current.current=next;setActive(next)}
    }
    const tick=()=>{if(!frame)frame=requestAnimationFrame(draw)}
    const measure=()=>{needsMeasure=true;last=-999;tick()}
    const observer=new ResizeObserver(measure);observer.observe(wrap);observer.observe(sticky)
    draw();window.addEventListener('scroll',tick,{passive:true});window.addEventListener('resize',measure,{passive:true})
    return()=>{observer.disconnect();window.removeEventListener('scroll',tick);window.removeEventListener('resize',measure);if(frame)cancelAnimationFrame(frame)}
  },[count,reduced])
  function move(i){
    const target=Math.max(0,Math.min(i,count-1))
    if(reduced||count<2){current.current=target;setActive(target);rail.current?.style.setProperty('--shift',-target*100+'%');return}
    const start=parseFloat(getComputedStyle(stage.current).top)||0
    const y=scrollY+section.current.getBoundingClientRect().top-start
    const span=section.current.offsetHeight-stage.current.offsetHeight
    scrollTo({top:y+span*target/(count-1),behavior:'smooth'})
  }
  if(!vehicle)return null
  return <section ref={section} className="ng" id="garage" style={{'--laps':Math.max(count-1,0)}} aria-labelledby="ng-title">
    <div ref={stage} className="ng-stage">
      <div className="ng-garage" aria-hidden="true"/>
      <div className="ng-screen" aria-hidden="true"/>
      <div className="ng-floor-light" aria-hidden="true"/>
      <div ref={rail} className="ng-rail" aria-hidden="true">
        {vehicles.map((v,i)=>{
          const auto=!bad[v.id]&&sameGarageSource(v.showroomCutout?.source,v.photos?.[0])?v.showroomCutout:null
          const hand=!bad[v.id]&&curatedGarageSource(v.id,v.photos?.[0])?cuts[v.id]:null
          const cut=Boolean(auto||hand),photo=auto?.url||(hand?'/night-garage/cars/'+hand:v.photos?.[0])
          const index=hand?parseInt(hand,10):-1
          const aspect=auto?Math.max(.7,Math.min(4,auto.width/auto.height)):hand?1250/(cutHeights[index]||568):1.55
          const [front,rear,rearDepth]=auto?[47,88,89]:contacts[index]||contacts[6]
          const composition={'--ng-aspect':aspect,'--contact-front':front+'%','--contact-rear':rear+'%','--contact-depth':rearDepth+'%','--car-grade':index===4?.87:.95}
          return <div key={v.id} className="ng-slide">{photo&&Math.abs(i-active)<=1&&<div className={'ng-vehicle'+(cut?' ng-blended':'')} style={composition}>
            {cut&&<>
              <i className="ng-shadow"/>
              <i className="ng-contact ng-contact-front"/><i className="ng-contact ng-contact-rear"/>
              {reflections&&<img className="ng-reflection" src={photo} alt="" decoding="async" loading="eager"/>}
            </>}
            <img className={cut?'ng-car':'ng-car ng-original'} src={photo} alt="" decoding="async" loading="eager" fetchPriority={i===0?'high':'auto'} onError={()=>cut&&setBad(x=>({...x,[v.id]:true}))}/>
          </div>}</div>
        })}
      </div>
      <div className="ng-hud" aria-hidden="true"><span/> YNR LOCATION / BOX {String(active+1).padStart(2,'0')}</div>
      <div className="ng-depth-rail" aria-hidden="true"><i/></div>
      <div className="ng-head"><p>LOCATION AUTOMOBILE PREMIUM</p><h1 id="ng-title" className="ynr-wordmark" aria-label="YNR Location">Y<span className="ynr-letter">N</span>R <small>Location</small></h1><p className="yd-subtitle">Location de voitures de luxe en Île-de-France.</p></div>
      <div className="ng-bottom">
        <div className="ng-info"><div className="ng-counter" aria-hidden="true">{String(active+1).padStart(2,'0')} <span>/</span> {String(count).padStart(2,'0')}</div>
          <p className="ng-model" aria-live="polite">{vehicle.name}</p>
          <p className="ng-detail">{vehicle.category}{isPriceVisible(vehicle,'weekday24h')&&formatPricing(vehicle).final>0?<> · <strong>{formatPricing(vehicle).final} €</strong> / 24 h semaine</>:null}</p><a className="ng-facts" href={'/vehicle/'+encodeURIComponent(vehicle.id)}>Photos, tarifs et caution</a>
        </div>
        <div className="ng-actions">
          <div className="ng-pager" aria-label="Parcourir les véhicules" onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(active+(e.key==='ArrowLeft'?-1:1))}}}>
            <button type="button" aria-label="Véhicule précédent" aria-disabled={active===0} onClick={()=>move(active-1)}>‹</button><button type="button" aria-label="Véhicule suivant" aria-disabled={active===count-1} onClick={()=>move(active+1)}>›</button>
          </div>
          <button className="ng-link" type="button" onClick={()=>onReserve(vehicle)}>Réserver</button>
          <a className="ng-skip" href="#fleet">Voir la flotte</a>
        </div>
      </div>
      <div className="ng-meter" aria-hidden="true"><span style={{width:100*(active+1)/count+'%'}}/></div>
    </div>
  </section>
}
