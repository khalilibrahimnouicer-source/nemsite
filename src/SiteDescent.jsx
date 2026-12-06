import React,{useEffect,useRef,useState} from 'react'
import {ArrowUpRight,CalendarDays,MessageCircle} from 'lucide-react'
import {AddToCart} from './CartAndDialog'
import FleetPhotos from './FleetPhotos'
import './site-descent.css'
import './fleet-gallery.css'

const stops=[['garage','Showroom'],['fleet','Flotte'],['process','Réserver'],['contact','Contact']]
const clamp=x=>Math.max(0,Math.min(1,x))
const start=['07','46','38','99','31'].join(' ')
export function DescentBackdrop(){
  const scene=useRef(null)
  const [chapter,setChapter]=useState(0)
  useEffect(()=>{
    const root=scene.current?.closest('.yd-home')
    if(!root)return
    let frame=0,last=-1,dirty=true,chapters=[],beats=[],vh=0,rootTop=0,total=1,lastProgress=-999
    const mq=matchMedia('(prefers-reduced-motion: reduce)')
    function measure(){
      vh=innerHeight;const y=scrollY
      rootTop=root.getBoundingClientRect().top+y;total=Math.max(1,root.scrollHeight-vh)
      chapters=stops.map(([id])=>{const el=root.querySelector('#'+id);return el?el.getBoundingClientRect().top+y:Infinity})
      beats=[...root.querySelectorAll('[data-yd-beat]')].map(node=>{
        const box=node.getBoundingClientRect()
        const previous=parseFloat(node.style.getPropertyValue('--yd-beat'))||0
        return {node,top:box.top+y-(mq.matches?0:previous),height:box.height}
      })
      dirty=false;lastProgress=-999
    }
    function draw(){
      frame=0
      if(dirty)measure()
      const y=scrollY
      let i=0
      chapters.forEach((top,j)=>{if(top<=y+vh*.46)i=j})
      if(i!==last){last=i;setChapter(i)}
      if(mq.matches)return
      const g=clamp((y-rootTop)/total)
      if(Math.abs(g-lastProgress)<.0001)return
      lastProgress=g
      const eased=.48*g+.52*(1-(1-g)**2)
      const vars=scene.current?.style
      if(!vars)return
      vars.setProperty('--yd-camera',(vh*eased*-.142).toFixed(2)+'px')
      vars.setProperty('--yd-foreground',(vh*eased*-.21).toFixed(2)+'px')
      vars.setProperty('--yd-zoom',(1+eased*.22).toFixed(4))
      vars.setProperty('--yd-travel',g.toFixed(5))
      vars.setProperty('--yd-depth',eased.toFixed(5))
      if(innerWidth>=900)for(const {node,top,height} of beats){
        if(top+height<y-vh||top>y+2*vh)continue
        const local=clamp((y+vh-top)/(vh+Math.min(vh,height)))
        node.style.setProperty('--yd-beat',((.52-local)*39).toFixed(2)+'px')
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
    function reflow(){dirty=true;schedule()}
    const observer=new ResizeObserver(reflow)
    observer.observe(root);observer.observe(root.querySelector('main')||root)
    const mutations=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&r.target===root.querySelector('main')))reflow()})
    mutations.observe(root.querySelector('main')||root,{childList:true})
    reflow();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',reflow,{passive:true});mq.addEventListener('change',reflow)
    return()=>{observer.disconnect();mutations.disconnect();removeEventListener('scroll',schedule);removeEventListener('resize',reflow);mq.removeEventListener('change',reflow);cancelAnimationFrame(frame)}
  },[])
  return <><div ref={scene} className="yd-world">
    <div className="yd-world-photo" aria-hidden="true"/>
    <div className="yd-architecture" aria-hidden="true"><div className="yd-frame"><i/><b/><span/></div></div>
    <div className="yd-world-light" aria-hidden="true"/>
    <div className="yd-world-shade" aria-hidden="true"/>
    <div className="yd-depth" aria-hidden="true"><i/></div>
  </div>
    <nav className="yd-levels" aria-label="Étapes de la descente">
      {stops.map(([id,label],i)=><a key={id} href={'#'+id} aria-current={i===chapter?'location':undefined} aria-label={label}><span aria-hidden="true"/><small>{label}</small></a>)}
    </nav>
  </>
}
export function GalleryDeck({vehicles,formatPricing,isPriceVisible,sort,setSort,direction,setDirection,loading,error,total,whatsapp,onReserve}){
  return <section id="fleet" className="yd-gallery yd-chapter">
    <div className="yd-inner">
      <div className="yd-break" aria-hidden="true"><span/> COLLECTION YNR <span/></div>
      <div className="yd-heading" data-yd-beat>
        <div><p className="yd-kicker">LA COLLECTION <span>·</span> {String(total).padStart(2,'0')} VÉHICULES</p><h2>Choisissez<br/> <em>votre voiture.</em></h2></div>
        <div className="yd-gallery-controls"><p>Retrouvez les photos, les tarifs et les conditions sur chaque fiche.</p><div className="catalog-sort" aria-label="Trier les véhicules"><label htmlFor="vehicle-sort">Trier par</label><select id="vehicle-sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="manual">Sélection YNR</option><option value="recent">Nouveautés</option><option value="price">Prix</option><option value="name">Nom</option></select><button type="button" disabled={sort==='manual'} onClick={()=>setDirection(v=>v==='asc'?'desc':'asc')} aria-label={direction==='asc'?'Ordre croissant':'Ordre décroissant'}>{direction==='asc'?'↑':'↓'}</button></div></div>
      </div>
      {error&&<p className="notice" role="status">{error}</p>}
      {loading?<p role="status">Chargement de la flotte…</p>:vehicles.length?<div className="yd-car-grid">
        {vehicles.map(v=>{const url='/vehicle/'+encodeURIComponent(v.id);const price=formatPricing(v);return <article className="yd-car" key={v.id}>
          <FleetPhotos vehicle={v} href={url}/>
          <div className="yd-card-body"><p>{v.category||'Collection YNR'}</p><h3><a href={url}>{v.name}</a></h3>
            {isPriceVisible(v,'weekday24h')&&price.base>0&&<div className="yd-price"><strong>{price.final} €</strong>{price.discount>0&&<del>{price.base} €</del>}<span> / 24 h semaine</span></div>}
            <div className="yd-card-actions"><button type="button" className="yd-primary" onClick={()=>onReserve(v)}>Demander</button><a className="yd-secondary" href={url}>Fiche et tarifs</a><AddToCart vehicle={v}/></div>
          </div>
        </article>})}
      </div>:<p>La flotte est en cours de mise à jour. <a href={whatsapp}>Contacter YNR</a>.</p>}
    </div>
  </section>
}
export function BookingLevel({whatsapp}){
  return <section id="process" className="yd-booking yd-chapter">
    <span id="experience" className="yd-anchor" aria-hidden="true"/>
    <div className="yd-inner">
      <div className="yd-break" aria-hidden="true"><span/> SERVICE YNR <span/></div>
      <div className="yd-book-grid">
        <div className="yd-heading" data-yd-beat><p className="yd-kicker">COMMENT ÇA MARCHE</p><h2>De la flotte<br/> <em>à la route.</em></h2><p>Une sélection exigeante, un interlocuteur direct et aucun paiement en ligne.</p><a className="yd-primary" href="#fleet">Choisir mon véhicule <ArrowUpRight size={18}/></a></div>
        <ol className="yd-steps" data-yd-beat><li><span>01</span><div><h3>Choisissez</h3><p>Consultez les photos, tarifs et conditions de votre véhicule.</p></div></li><li><span>02</span><div><h3>Faites votre demande</h3><p>Choisissez vos dates et ajoutez vos justificatifs. La demande ne vous engage pas.</p></div></li><li><span>03</span><div><h3>Échangez avec YNR</h3><p>YNR vous contacte pour confirmer la disponibilité et les modalités.</p><a href={whatsapp} target="_blank" rel="noreferrer">Parler à YNR sur WhatsApp</a></div></li></ol>
      </div>
    </div>
  </section>
}
export function ContactLevel({settings,whatsapp,phone=start}){
  const email=settings?.email||'ynr.location@gmail.com'
  return <section id="contact" className="yd-contact yd-chapter">
    <div className="yd-inner">
      <div className="yd-break" aria-hidden="true"><span/> CONTACT DIRECT <span/></div>
      <div className="yd-contact-grid"><div className="yd-heading" data-yd-beat><p className="yd-kicker">YNR LOCATION · ÎLE-DE-FRANCE</p><h2>Prêt à<br/><em>partir ?</em></h2><p>Une disponibilité, une question ou une demande particulière ? Échangez directement avec YNR.</p></div>
      <div className="yd-contact-links" data-yd-beat><a className="yd-primary" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Écrire sur WhatsApp</a><a className="yd-secondary" href={'tel:'+phone.replace(/[^+0-9]/g,'')}>{phone}</a><a className="yd-secondary" href={'mailto:'+email}>{email}</a></div></div>
    </div>
  </section>
}
