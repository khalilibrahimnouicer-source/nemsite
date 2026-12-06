import React,{useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Archive,RotateCcw,ArrowUpRight,CalendarDays,Check,ChevronDown,ChevronLeft,ChevronRight,Eye,EyeOff,ImagePlus,LogIn,LogOut,Menu,MessageCircle,Plus,Settings,ShieldCheck,Trash2,X} from 'lucide-react'
import './styles.css'
import NightGarage from './NightGarage'
import {DescentBackdrop,GalleryDeck,BookingLevel,ContactLevel} from './SiteDescent'
import {previewMode, previewApi} from './previewApi'
import ReservationForm from './ReservationForm'
import VehicleDetailGallery from './VehicleDetailGallery'
import {FleetOrder,SaleLab} from './FleetTools'
import { AddToCart, CartWidget, MotionDialog } from './CartAndDialog'
import './scroll-fleet.css'
import './ynr-brand.css'
import {sameGarageSource, curatedGarageSource} from './showroom-source'

const WA='https://wa.me/33746389931',PHONE='07 46 38 99 31'
async function api(path,options={}){if(previewMode)return previewApi(path,options);const r=await fetch('/api'+path,{credentials:'include',cache:'no-store',...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||`Erreur ${r.status}`);return d}
function Logo(){return <img className="logo" src="/ynr-luxury-new.jpg" alt="YNR Location — YNR Luxury, location de voitures de luxe"/>}
function normalizeClientStore(value){const source=value&&typeof value==='object'?value:{};return {settings:source.settings&&typeof source.settings==='object'?source.settings:{},vehicles:Array.isArray(source.vehicles)?source.vehicles:[],requests:Array.isArray(source.requests)?source.requests:[],blocked:Array.isArray(source.blocked)?source.blocked:[]}}
function formatPricing(vehicle){const p=vehicle?.pricing||{};const discount=Math.max(0,Number(p.discount)||0);const base=Number(p.weekday24h??vehicle?.price)||0;const final=Math.round(base*(1-discount/100));return {base,final,discount,weekend48h:Number(p.weekend48h)||base*2,weekend72h:Number(p.weekend72h)||base*3,week7d:Number(p.week7d)||base*7,month30d:Number(p.month30d)||base*30}}
function isPriceVisible(vehicle,key){return vehicle?.visiblePrices?.[key]!==false}function PriceDisplay({vehicle,compact=false}){const p=formatPricing(vehicle);if(!isPriceVisible(vehicle,'weekday24h'))return null;return <div className="price-display"><strong>{p.final} €</strong>{p.discount>0&&<><del>{p.base} €</del><small>-{p.discount}%</small></>}{!compact&&<span>/ 24h semaine</span>}</div>}
const CutoutPreview=React.lazy(()=>import('./CutoutPreview'))
function App(){if(previewMode&&location.pathname.startsWith('/detourage'))return <React.Suspense fallback={<p>Chargement…</p>}><CutoutPreview/></React.Suspense>;if(location.pathname.startsWith('/admin'))return <Admin/>;const productMatch=location.pathname.match(/^\/vehicle\/([^/]+)/);return <><CartWidget renderCheckout={(items,onClose,onSent)=><RequestModal vehicles={items} onClose={onClose} onSent={onSent}/>} renderConfirmation={()=><ConfirmationModal/>}/>{productMatch?<ProductPage id={decodeURIComponent(productMatch[1])}/>:<Public/>}</>}
const vehicleRates=[['weekend48h','48 h week-end'],['weekend72h','72 h week-end'],['week7d','7 jours'],['month30d','30 jours']]
function ProductPage({id}){
  const [sent,setSent]=useState(false),[vehicle,setVehicle]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[selected,setSelected]=useState(null)
  useEffect(()=>{
    let live=true
    setLoading(true);setError('');setVehicle(null)
    async function load(){
      try{
        const result=await api('/vehicles/'+encodeURIComponent(id))
        if(live)setVehicle(result)
      }catch(e){
        let match
        try{
          const catalog=await api('/public')
          match=(catalog.vehicles||[]).find(item=>String(item.id)===String(id))
        }catch{}
        if(live){if(match)setVehicle(match);else setError(e.message)}
      }finally{if(live)setLoading(false)}
    }
    load()
    return()=>{live=false}
  },[id])
  useEffect(()=>{
    if(!vehicle)return
    function openReservation(){
      if(location.hash!=='#reservation')return
      setSelected(vehicle)
      history.replaceState(history.state,'',location.pathname+location.search)
    }
    openReservation()
    window.addEventListener('hashchange',openReservation)
    return()=>window.removeEventListener('hashchange',openReservation)
  },[vehicle])
  if(sent)return <ConfirmationModal/>
  const pricing=vehicle?formatPricing(vehicle):null
  const rates=vehicle?vehicleRates.filter(([key])=>isPriceVisible(vehicle,key)):[]
  const photos=Array.isArray(vehicle?.photos)?[...new Set(vehicle.photos.filter(Boolean))]:[]
  const deposit=vehicle?.deposit>0&&isPriceVisible(vehicle,'deposit')
  return <div className="product-page yv-page">
    <div className="yv-garage" aria-hidden="true"/>
    <header className="yv-nav">
      <a href="/"><Logo/></a><a href="/#fleet" className="yv-back"><ChevronLeft size={18} aria-hidden="true"/> Retour à la flotte</a>
      <a href={WA} className="yv-nav-wa" target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true"/> WhatsApp</a>
    </header>
    {previewMode&&<p className="yv-preview">Aperçu privé · aucune demande réelle ne sera envoyée</p>}
    {loading?<main className="yv-wrap"><p role="status">Chargement de la fiche…</p></main>
      :error||!vehicle?<main className="yv-wrap"><h1>Véhicule indisponible</h1><p role="status">{error||'Cette fiche n’existe plus.'}</p><a className="yv-back" href="/#fleet">Voir la flotte</a></main>
      :<main className="yv-wrap">
        <div className="yv-heading">
          <p className="yv-kicker">COLLECTION YNR <span>·</span> {vehicle.category||'VÉHICULE PREMIUM'}</p>
          <h1>{vehicle.name}<span aria-hidden="true">.</span></h1>
          <p className="yv-location">Location en Île-de-France</p>
        </div>
        <div className="yv-grid">
          <VehicleDetailGallery key={id} photos={photos} name={vehicle.name}/>
          <aside className="yv-booking" aria-labelledby="yv-reserve-title">
            <p className="yv-kicker">RÉSERVATION YNR</p>
            <h2 id="yv-reserve-title">Tarifs et conditions</h2>
            <PriceDisplay vehicle={vehicle}/>
            {rates.length>0&&<dl className="yv-rates">{rates.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{pricing[key]} €</dd></div>)}</dl>}
            {deposit&&<p className="yv-deposit"><span>Caution</span><strong>{vehicle.deposit} €</strong></p>}
            <button type="button" className="yv-primary" onClick={()=>setSelected(vehicle)}>Demander ce véhicule <ArrowUpRight size={17} aria-hidden="true"/></button>
            <p className="yv-reassure">Sans engagement ni paiement en ligne.</p>
            <div className="yv-options"><AddToCart vehicle={vehicle}/><a href={WA} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true"/> Parler à YNR</a></div>
          </aside>
        </div>
        <article className="yv-description"><p className="yv-kicker">LE VÉHICULE</p><h2>À propos de ce modèle</h2><p>{vehicle.description||'Un véhicule premium sélectionné pour offrir une expérience de conduite exceptionnelle.'}</p></article>
      </main>}
    {selected&&<RequestModal vehicle={selected} onClose={()=>setSelected(null)} onSent={()=>{setSelected(null);setSent(true)}}/>}
  </div>
}
function ConfirmationModal() {
  const finish = () => { location.href='/#fleet' }
  return <MotionDialog variant="success" titleId="confirmation-title" onClose={finish}>{() =>
    <div className="modal confirmation-modal"><div className="confirmation-icon"><Check size={42}/></div>
      <h2 id="confirmation-title">{previewMode?"Simulation terminée":"Demande reçue"}</h2>
      <p>{previewMode?"Aucune donnée ni aucun justificatif n’a été envoyé.":"YNR vous recontactera par e-mail ou par téléphone pour confirmer les disponibilités."}</p>
      <button className="btn" onClick={finish}>Retourner à la flotte</button>
    </div>}
  </MotionDialog>
}
function Public(){const [data,setData]=useState({settings:{},vehicles:[]}),[loading,setLoading]=useState(true),[selected,setSelected]=useState(null),[menu,setMenu]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');useEffect(()=>{api('/public').then(result=>setData(result&&typeof result==='object'?result:{settings:{},vehicles:[]})).catch(e=>{setError(e.message);setData({settings:{},vehicles:[]})}).finally(()=>setLoading(false))},[]);const vehicles=Array.isArray(data?.vehicles)?data.vehicles:[];const [sort,setSort]=useState('manual');const [direction,setDirection]=useState('asc');const sortedVehicles=useMemo(()=>[...vehicles].sort((a,b)=>{if(sort==='manual')return 0;if(sort==='price')return (Number(a.price||0)-Number(b.price||0))*(direction==='asc'?1:-1);if(sort==='name')return String(a.name||'').localeCompare(String(b.name||''),'fr',{sensitivity:'base'})*(direction==='asc'?1:-1);return (new Date(b.createdAt||b.updatedAt||0)-new Date(a.createdAt||a.updatedAt||0))*(direction==='asc'?1:-1)}),[vehicles,sort,direction]);const featured=vehicles.find(v=>v.featured&&v.photos?.[0])||vehicles.find(v=>v.photos?.[0])||vehicles[0];const garageVehicles=featured?[featured,...vehicles.filter(v=>v.id!==featured.id)]:vehicles;if(sent)return <ConfirmationModal/>;return <div className="public classic-scroll yd-home"><DescentBackdrop/><header><a href="#top"><Logo/></a><nav id="site-navigation" aria-label="Navigation principale" className={menu?'open':''}><a href="#fleet" onClick={()=>setMenu(false)}>La flotte</a><a href="#garage" onClick={()=>setMenu(false)}>Showroom</a><a href="#process" onClick={()=>setMenu(false)}>Réserver</a><a href="#contact" onClick={()=>setMenu(false)}>Contact</a></nav><a className="header-wa" href={WA} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp</a><button className="menu-btn" type="button" aria-label={menu?"Fermer le menu de navigation":"Ouvrir le menu de navigation"} aria-expanded={menu} aria-controls="site-navigation" onClick={()=>setMenu(!menu)}>{menu?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}</button></header><main id="top">{previewMode&&<p className="ng-preview-tag">Aperçu privé · aucune demande réelle ne sera envoyée</p>}<NightGarage vehicles={garageVehicles} onReserve={setSelected} formatPricing={formatPricing} isPriceVisible={isPriceVisible}/><GalleryDeck onReserve={setSelected} vehicles={sortedVehicles} formatPricing={formatPricing} isPriceVisible={isPriceVisible} total={vehicles.length} loading={loading} error={error} sort={sort} setSort={setSort} direction={direction} setDirection={setDirection} whatsapp={data.settings?.whatsapp||WA}/><BookingLevel whatsapp={data.settings?.whatsapp||WA}/><ContactLevel settings={data.settings} whatsapp={data.settings?.whatsapp||WA} phone={data.settings?.phone||PHONE}/></main><footer id="footer"><div className="footer-social-intro"><p className="eyebrow">REJOIGNEZ-NOUS</p><h2>Suivez <i>YNR</i></h2><p>Suivez nos réseaux pour découvrir la flotte YNR et nos dernières actualités.</p></div><div className="footer-social-cards"><a className="footer-social-card instagram-card" href="https://www.instagram.com/ynr_location/" target="_blank" rel="noreferrer"><span className="social-logo instagram-logo"><img src="https://cdn.simpleicons.org/instagram/1579FF" alt="" loading="lazy"/></span><span className="social-copy"><small>INSTAGRAM</small><strong>Instagram</strong></span><span className="social-arrow">→</span></a><a className="footer-social-card snapchat-card" href="https://snapchat.com/t/TMt4xEoz" target="_blank" rel="noreferrer"><span className="social-logo snapchat-logo"><img src="https://cdn.simpleicons.org/snapchat/1579FF" alt="" loading="lazy"/></span><span className="social-copy"><small>SNAPCHAT</small><strong>Snapchat</strong></span><span className="social-arrow">→</span></a><a className="footer-social-card whatsapp-card" href={WA} target="_blank" rel="noreferrer"><span className="social-logo whatsapp-logo"><img src="https://cdn.simpleicons.org/whatsapp/1579FF" alt="" loading="lazy"/></span><span className="social-copy"><small>CONTACT DIRECT</small><strong>WhatsApp</strong></span><span className="social-arrow">→</span></a><a className="footer-social-card email-card" href="mailto:ynr.location@gmail.com"><span className="social-logo email-logo">✉</span><span className="social-copy"><small>ÉCRIVEZ-NOUS</small><strong>E-mail</strong></span><span className="social-arrow">→</span></a></div><div className="footer-bottom"><Logo/><span>© {new Date().getFullYear()} YNR Luxury · Location premium Île-de-France</span></div></footer>{selected&&<RequestModal vehicle={selected} onClose={()=>setSelected(null)} onSent={()=>{setSelected(null);setSent(true)}}/>}{sent&&<div className="toast"><Check size={16}/> Demande envoyée. YNR vous recontactera.</div>}</div>}
function RequestModal({vehicle,vehicles,onClose,onSent}) {
  function prices(v) {
    const rates = formatPricing(v)
    const labels = [['weekend48h','48 h week-end'],['weekend72h','72 h week-end'],['week7d','7 jours'],['month30d','30 jours']]
    const amounts = labels.filter(([key]) => isPriceVisible(v,key)).map(([key,label]) => label+' : '+rates[key]+' €')
    if (v.deposit && isPriceVisible(v,'deposit')) amounts.push('Caution : '+v.deposit+' €')
    return <><PriceDisplay vehicle={v}/><p className="modal-prices">{amounts.join(' · ')}</p></>
  }
  return <ReservationForm vehicles={vehicles || [vehicle]} api={api} renderPrices={prices} onClose={onClose} onSent={onSent}/>
}
function Admin(){
  const [logged,setLogged]=useState(false),[checking,setChecking]=useState(true),[data,setData]=useState({settings:{},vehicles:[],requests:[],blocked:[]}),[tab,setTab]=useState('vehicles'),[error,setError]=useState(''),[menuOpen,setMenuOpen]=useState(false)
  useEffect(()=>{api('/auth/session').then(()=>{setLogged(true);return api('/admin')}).then(result=>setData(normalizeClientStore(result))).catch(e=>setError(e.message)).finally(()=>setChecking(false))},[])
  if(checking)return <div className="admin-loading">Chargement…</div>
  if(!logged)return <Login onLogin={async()=>{try{const result=await api('/admin');setData(normalizeClientStore(result));setLogged(true);setError('')}catch(e){setError(e.message);throw e}}}/>
  const archiveCount=data.vehicles.filter(v=>Boolean(v.archivedAt)).length
  const menu=[['vehicles','Flotte'],['order','Ordre de la flotte'],['archives','Archives'],...(import.meta.env.DEV ? [['sale','Vente test']] : []),['requests','Demandes'],['settings','Réglages']]
  return <div className="admin"><button className="admin-menu-toggle" type="button" aria-label="Ouvrir le menu administrateur" onClick={()=>setMenuOpen(value=>!value)}><Menu/></button><aside className={menuOpen?'open':''}><a href="/"><Logo/></a><p>ESPACE PROPRIÉTAIRE</p>{menu.map(([id,label])=><button className={tab===id?'active':''} onClick={()=>{setTab(id);setMenuOpen(false)}} key={id}>{id==='vehicles'?<CalendarDays/>:id==='archives'?<Archive/>:id==='requests'?<MessageCircle/>:<Settings/>}{label}{id==='archives'&&archiveCount>0?<span className="archive-nav-count">{archiveCount}</span>:null}</button>)}<button className="logout" onClick={async()=>{await api('/auth/logout',{method:'POST'});location.reload()}}><LogOut/> Déconnexion</button></aside><main><header className="admin-head"><div><p className="eyebrow">YNR LUXURY · ADMIN</p><h1>{tab==='vehicles'?'Votre flotte':tab==='archives'?'Archives':tab==='requests'?'Demandes reçues':tab==='order'?'Ordre de la flotte':tab==='sale'?'Vente test':'Réglages'}</h1></div><a href="/" target="_blank" rel="noreferrer">Voir le site <ArrowUpRight size={15}/></a></header>{error&&<div className="notice">{error}</div>}{(tab==='vehicles'||tab==='archives')?<VehicleAdmin key={tab} archived={tab==='archives'} data={data} setData={setData}/>:tab==='order'?<FleetOrder vehicles={data.vehicles} api={api} onSaved={async()=>setData(normalizeClientStore(await api('/admin')))}/>:import.meta.env.DEV&&tab==='sale'?<SaleLab vehicles={data.vehicles} api={api}/>:tab==='requests'?<RequestsAdmin data={data} setData={setData}/>:<SettingsAdmin data={data} setData={setData}/>}</main></div>
}
function Login({onLogin}){const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPassword,setShowPassword]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);async function submit(e){e.preventDefault();setBusy(true);setError('');try{await api('/auth/login',{method:'POST',body:JSON.stringify({email,password})});await onLogin()}catch(e){setError(e.message||'Connexion impossible. Vérifiez vos identifiants.')}finally{setBusy(false)}}return <div className="login"><div className="login-art"><Logo/><p>YNR LUXURY</p><h1>Le contrôle<br/><i>de votre flotte.</i></h1></div><form onSubmit={submit} className="login-card"><Logo/><p className="eyebrow">ESPACE PROPRIÉTAIRE</p><h2>Connexion</h2><label>E-mail<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} /></label><label>Mot de passe<div className="password-field"><input required type={showPassword?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" aria-label={showPassword?'Masquer le mot de passe':'Afficher le mot de passe'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="btn" disabled={busy}>{busy?'Connexion…':'Se connecter'} <LogIn size={16}/></button><a href="/">← Retour au site</a></form></div>}
function VehicleAdmin({data,setData,archived=false}){
  const [editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[workingId,setWorkingId]=useState(null)
  const all=Array.isArray(data?.vehicles)?data.vehicles:[]
  const vehicles=all.filter(v=>archived?Boolean(v.archivedAt):!v.archivedAt)
  async function reload(){const refreshed=normalizeClientStore(await api('/admin',{cache:'no-store'}));setData(refreshed);return refreshed}
  async function save(v){
    if(workingId||busy)return
    setBusy(true);setNotice('')
    try{
      const source=v.photos?.[0]
      let showroomCutout=source&&sameGarageSource(v.showroomCutout?.source,source)?v.showroomCutout:null
      let cutoutFallback=false
      if(source&&!showroomCutout&&!curatedGarageSource(v.id,source)){
        setNotice('Préparation de la voiture pour le showroom…')
        try{
          const {makeShowroomCutout}=await import('./showroom-cutout')
          const image=await makeShowroomCutout(source)
          const upload=await api('/uploads',{method:'POST',body:JSON.stringify({data:image.data,purpose:'showroom'})})
          showroomCutout={source,url:upload.url,width:image.width,height:image.height}
        }catch{cutoutFallback=true}
      }
      setNotice('Enregistrement du véhicule…')
      const result=await api('/vehicles',{method:'POST',body:JSON.stringify({...v,showroomCutout})})
      const refreshed=await reload()
      const saved=refreshed.vehicles.find(item=>item.id===result.id&&!item.archivedAt)
      if(!saved)throw new Error('Enregistrement non confirmé après actualisation.')
      const selectedPhotos=[...new Set((v.photos||[]).filter(Boolean))]
      if(JSON.stringify(saved.photos||[])!==JSON.stringify(selectedPhotos))throw new Error('Les photos enregistrées ne correspondent pas à votre sélection. Vérifiez avant de fermer.')
      setEditing(null)
      setNotice(cutoutFallback?'Véhicule enregistré. Le showroom utilise la photo d’origine : le détourage n’a pas abouti.':'Véhicule enregistré et vérifié.'+(result.photoCleanupWarning?' Certaines anciennes photos restent dans le stockage.':''))
    }catch(error){setNotice('Enregistrement non confirmé : '+error.message)}
    finally{setBusy(false)}
  }
  async function runAction(vehicle,action){
    if(busy||workingId)return
    const id=String(vehicle.id)
    if(action==='archive'&&!confirm('Archiver « '+vehicle.name+' » ? Le véhicule sera retiré du site, mais les photos, tarifs et informations resteront sauvegardés.'))return
    if(action==='permanent'){
      const answer=prompt('Supprimer DÉFINITIVEMENT « '+vehicle.name+' » et ses photos non utilisées ? Cette opération est irréversible. Tapez SUPPRIMER pour confirmer :','')
      if(answer!=='SUPPRIMER')return
    }
    setWorkingId(id);setNotice(action==='archive'?'Archivage en cours…':action==='restore'?'Remise en ligne en cours…':'Suppression définitive en cours…')
    try{
      const suffix=action==='archive'?'':action==='restore'?'/restore':'/permanent'
      const options=action==='restore'?{method:'PATCH'}:action==='permanent'?{method:'DELETE',body:JSON.stringify({confirmation:'SUPPRIMER'})}:{method:'DELETE'}
      const result=await api('/vehicles/'+encodeURIComponent(id)+suffix,options)
      const expected=action==='archive'?'archived':action==='restore'?'restored':'permanentlyDeleted'
      if(!result?.ok||result.id!==id||result[expected]!==true)throw new Error('Réponse du serveur non confirmée.')
      const refreshed=await reload()
      const stored=refreshed.vehicles.find(item=>String(item.id)===id)
      if(action==='archive'&&!stored?.archivedAt)throw new Error('Le véhicule ne figure pas dans les archives.')
      if(action==='restore'&&(!stored||stored.archivedAt||stored.active===false))throw new Error('Le véhicule n’est pas encore remis en ligne.')
      if(action==='permanent'&&stored)throw new Error('Le véhicule figure encore dans les archives.')
      setEditing(null)
      setNotice(action==='archive'?'Véhicule archivé. Ses données et photos sont conservées.':action==='restore'?'Véhicule remis en ligne avec ses informations et photos.':result.photoCleanupWarning?'Véhicule définitivement supprimé. Certaines photos inutilisées n’ont pas pu être effacées du stockage.':'Véhicule définitivement supprimé et absence confirmée.')
    }catch(error){
      try{await reload()}catch{}
      setNotice('Opération non confirmée : '+(error.message||'Erreur inconnue'))
    }finally{setWorkingId(null)}
  }
  async function setFeatured(vehicle){
    if(busy||workingId)return
    setNotice('Mise à jour du véhicule à l’affiche…')
    try{await api('/vehicles/'+encodeURIComponent(vehicle.id)+'/featured',{method:'PATCH'});await reload();setNotice('Véhicule à l’affiche mis à jour.')}
    catch(error){setNotice('Erreur : '+error.message)}
  }
  return <section className="admin-section"><div className="admin-toolbar"><div><p>{vehicles.length} véhicule(s) {archived?'archivé(s)':'dans la flotte'}</p>{archived&&<small className="archive-explain">Les véhicules archivés sont masqués sur le site. Leurs photos et leurs tarifs sont conservés.</small>}</div>{!archived&&<button className="btn" disabled={busy||Boolean(workingId)} onClick={()=>setEditing({name:'',category:'',price:'',deposit:'',description:'',photos:[],active:true})}><Plus size={16}/> Ajouter</button>}</div>{notice&&<div className="notice" role="status" aria-live="polite">{notice}</div>}{editing&&!archived&&<VehicleForm initial={editing} busy={busy} onCancel={()=>setEditing(null)} onSave={save}/>}<div className="admin-cars">{vehicles.map(v=><article key={v.id}><div className="admin-car-img">{v.photos?.[0]?<img src={v.photos[0]} alt=""/>:<span>YNR</span>}</div><div><p>{v.category}</p><h3>{v.name}</h3><PriceDisplay vehicle={v} compact/>{archived&&<span className="archive-date">Archivé le {new Date(v.archivedAt).toLocaleDateString('fr-FR')}</span>}</div><div className="admin-actions">{archived?<><button type="button" className="archive-restore" disabled={busy||Boolean(workingId)} onClick={()=>runAction(v,'restore')}><RotateCcw size={15}/> {workingId===v.id?'Restauration…':'Remettre en ligne'}</button><button type="button" className="archive-danger" disabled={busy||Boolean(workingId)} onClick={()=>runAction(v,'permanent')}><Trash2 size={15}/> {workingId===v.id?'Traitement…':'Supprimer définitivement'}</button></>:<><button disabled={busy||Boolean(workingId)} onClick={()=>setFeatured(v)}>{v.featured?'À l’affiche':'Mettre à l’affiche'}</button><button disabled={busy||Boolean(workingId)} onClick={()=>setEditing(v)}>Modifier</button><button type="button" className="archive-soft" disabled={busy||Boolean(workingId)} aria-label={`Archiver ${v.name}`} onClick={()=>runAction(v,'archive')}><Archive size={15}/> {workingId===v.id?'Archivage…':'Archiver'}</button></>}</div></article>)}</div>{vehicles.length===0&&<div className="empty-state">{archived?'Aucun véhicule dans les archives.':'Aucun véhicule dans la flotte.'}</div>}</section>
}
function cropImage(file,mode='cover'){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Lecture du fichier impossible'));reader.onload=()=>{const image=new Image();image.onerror=()=>reject(new Error('Image invalide'));image.onload=()=>{const size=1200,target=mode==='square'?1:4/3;let sx=0,sy=0,sw=image.width,sh=image.height;if(mode==='cover'){if(image.width/image.height>target){sw=Math.round(image.height*target);sx=Math.round((image.width-sw)/2)}else{sh=Math.round(image.width/target);sy=Math.round((image.height-sh)/2)}}const canvas=document.createElement('canvas');canvas.width=size;canvas.height=mode==='cover'?900:Math.round(size/image.width*image.height);const ctx=canvas.getContext('2d');ctx.fillStyle='#111';ctx.fillRect(0,0,canvas.width,canvas.height);if(mode==='cover')ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);else{const scale=Math.min(canvas.width/image.width,canvas.height/image.height);const w=image.width*scale,h=image.height*scale;ctx.drawImage(image,0,0,image.width,image.height,(canvas.width-w)/2,(canvas.height-h)/2,w,h)}resolve(canvas.toDataURL('image/jpeg',.82));};image.src=reader.result;};reader.readAsDataURL(file);})}
function VehicleForm({initial,onCancel,onSave,busy}){const [v,setV]=useState({...initial,featuredPhoto:initial.photos?.[0]||''}),[removedPhotos,setRemovedPhotos]=useState([]),[uploading,setUploading]=useState(false),[error,setError]=useState(''),[cropMode,setCropMode]=useState('cover');async function upload(files){const images=Array.from(files||[]).filter(file=>file.type.startsWith('image/'));if(!images.length)return;setUploading(true);setError('');try{const uploaded=[];for(const file of images.slice(0,8-(v.photos?.length||0))){const data=await cropImage(file,cropMode);if(data.length>11_000_000)throw new Error('Image trop volumineuse après compression. Choisissez une autre image.');const result=await api('/uploads',{method:'POST',body:JSON.stringify({data})});uploaded.push(result.url)}setV(current=>{const photos=[...(current.photos||[]),...uploaded];return {...current,photos,featuredPhoto:photos[0]||''}})}catch(e){setError(e.message)}finally{setUploading(false)}}async function removePhoto(photo){setError('');setRemovedPhotos(current=>current.includes(photo)?current:[...current,photo]);setV(current=>{const photos=(current.photos||[]).filter(item=>item!==photo);return {...current,photos,featuredPhoto:photos[0]||''}})}return <div className="editor"><div className="editor-head"><div><p className="eyebrow">{initial.id?'MODIFIER':'NOUVEAU'}</p><h2>{initial.id?initial.name:'Ajouter un véhicule'}</h2></div><button type="button" onClick={onCancel}><X/></button></div><div className="crop-choice" role="group" aria-labelledby="crop-choice-label"><span id="crop-choice-label">Cadrage des images</span><label><input type="radio" name="crop-mode" value="cover" checked={cropMode==='cover'} onChange={()=>setCropMode('cover')}/> 4:3 recadré</label><label><input type="radio" name="crop-mode" value="contain" checked={cropMode==='contain'} onChange={()=>setCropMode('contain')}/> Original avec marge</label><label><input type="radio" name="crop-mode" value="square" checked={cropMode==='square'} onChange={()=>setCropMode('square')}/> Carré</label></div>{v.photos?.length>0&&<div className="photo-order" aria-label="Ordre des photos"><strong>Ordre des photos</strong><small>La première photo est affichée en vedette.</small><div className="photo-order-strip">{v.photos.map((photo,index)=><div className="photo-order-item" key={`${photo}-${index}`}><img src={photo} alt={`Photo ${index+1}`}/><span>#{index+1}</span><div><button type="button" disabled={index===0} aria-label="Déplacer vers la gauche" onClick={()=>setV(current=>{const photos=[...(current.photos||[])];[photos[index-1],photos[index]]=[photos[index],photos[index-1]];return {...current,photos,featuredPhoto:photos[0]}})}><ChevronLeft size={14}/></button><button type="button" disabled={index===v.photos.length-1} aria-label="Déplacer vers la droite" onClick={()=>setV(current=>{const photos=[...(current.photos||[])];[photos[index+1],photos[index]]=[photos[index],photos[index+1]];return {...current,photos,featuredPhoto:photos[0]}})}><ChevronRight size={14}/></button></div></div>)}</div></div>}<div className="editor-grid"><label>Nom<input required value={v.name} onChange={e=>setV({...v,name:e.target.value})}/></label><label>Catégorie<input value={v.category} onChange={e=>setV({...v,category:e.target.value})}/></label><label className="price-field"><span className="price-field-head">Prix 24h semaine<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.weekday24h!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),weekday24h:e.target.checked}})}/> Afficher</span></span><input min="0" required type="number" value={v.pricing?.weekday24h ?? v.price} onChange={e=>setV({...v,price:e.target.value,pricing:{...(v.pricing||{}),weekday24h:e.target.value}})}/></label><label className="price-field"><span className="price-field-head">48h week-end<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.weekend48h!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),weekend48h:e.target.checked}})}/> Afficher</span></span><input min="0" type="number" value={v.pricing?.weekend48h ?? ''} onChange={e=>setV({...v,pricing:{...(v.pricing||{}),weekend48h:e.target.value}})}/></label><label className="price-field"><span className="price-field-head">72h week-end<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.weekend72h!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),weekend72h:e.target.checked}})}/> Afficher</span></span><input min="0" type="number" value={v.pricing?.weekend72h ?? ''} onChange={e=>setV({...v,pricing:{...(v.pricing||{}),weekend72h:e.target.value}})}/></label><label className="price-field"><span className="price-field-head">7 jours<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.week7d!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),week7d:e.target.checked}})}/> Afficher</span></span><input min="0" type="number" value={v.pricing?.week7d ?? ''} onChange={e=>setV({...v,pricing:{...(v.pricing||{}),week7d:e.target.value}})}/></label><label className="price-field"><span className="price-field-head">30 jours<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.month30d!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),month30d:e.target.checked}})}/> Afficher</span></span><input min="0" type="number" value={v.pricing?.month30d ?? ''} onChange={e=>setV({...v,pricing:{...(v.pricing||{}),month30d:e.target.value}})}/></label><label>Réduction (%)<input min="0" max="100" type="number" value={v.pricing?.discount ?? 0} onChange={e=>setV({...v,pricing:{...(v.pricing||{}),discount:e.target.value}})}/></label><label className="price-field"><span className="price-field-head">Caution<span className="price-visibility"><input type="checkbox" checked={v.visiblePrices?.deposit!==false} onChange={e=>setV({...v,visiblePrices:{...(v.visiblePrices||{}),deposit:e.target.checked}})}/> Afficher</span></span><input min="0" type="number" value={v.deposit} onChange={e=>setV({...v,deposit:e.target.value})}/></label><div className="wide media-uploader"><div className="upload-head"><label className="crop-choice">Format<select value={cropMode} onChange={e=>setCropMode(e.target.value)}><option value="cover">Recadrer en 4:3</option><option value="contain">Conserver l’image</option></select></label><span>Photos du véhicule</span><small>{v.photos?.length||0}/8</small></div><div className="photo-grid">{(v.photos||[]).map(photo=><div className="photo-thumb" key={photo}><img src={photo} alt="Photo du véhicule"/><button type="button" onClick={()=>removePhoto(photo)} aria-label="Supprimer la photo"><X size={14}/></button></div>)}<label className="upload-card"><ImagePlus size={20}/><span>{uploading?'Téléversement…':'Ajouter des photos'}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading||(v.photos?.length||0)>=8} onChange={e=>upload(e.target.files)}/></label></div><small className="upload-help">JPEG, PNG ou WEBP · 8 Mo maximum par image · Les photos retirées disparaissent du site après avoir cliqué sur « Enregistrer ».</small></div><label className="wide">Description<textarea rows="4" value={v.description} onChange={e=>setV({...v,description:e.target.value})}/></label><label className="check"><input type="checkbox" checked={v.active!==false} onChange={e=>setV({...v,active:e.target.checked})}/> Visible sur le site</label></div>{error&&<p className="form-error">{error}</p>}<div className="editor-actions"><button type="button" onClick={onCancel}>Annuler</button><button className="btn" disabled={busy||uploading} onClick={()=>onSave({...v,featuredPhoto:v.photos?.[0]||'',removedPhotos})}><Check size={16}/> {busy?'Enregistrement…':'Enregistrer'}</button></div></div>}
function RequestsAdmin({data,setData}){return <section className="admin-section"><div className="admin-toolbar"><p>{data.requests.length} demande(s)</p></div>{data.requests.length?<div className="requests">{data.requests.map(r=>{const status=r.status||'nouvelle';const statusLabel={nouvelle:'📥 Nouvelle',contacted:'📞 Contacté',confirmed:'✅ Confirmée',declined:'❌ Refusée'}[status];return <article key={r.id}><div className="request-header"><div><span className="request-date">{new Date(r.createdAt).toLocaleDateString('fr-FR')}</span><h3>{r.name}</h3><p className="request-contact">{r.email}</p><p className="request-contact">{r.phone}</p></div><div className="request-status">{r.vehicles?.length>1?<div><strong>{r.vehicles.length} véhicules</strong><ul>{r.vehicles.map(v=><li key={v.id}>{v.name}</li>)}</ul></div>:<strong>{r.vehicle}</strong>}<small>{r.start} → {r.end}</small></div></div>{r.documents&&<div className="request-documents">{[['identity','CNI'],['license','Permis'],['address','Domicile']].map(([type,label])=>r.documents[type]&&<a key={type} href={`/api/request-document/${r.id}/${type}`} target="_blank" rel="noreferrer">{label}</a>)}</div>}<div className="request-actions"><select value={status} onChange={async e=>{const newStatus=e.target.value;await api('/requests/'+r.id,{method:'PATCH',body:JSON.stringify({status:newStatus})});setData(d=>({...d,requests:d.requests.map(x=>x.id===r.id?{...x,status:newStatus}:x)}))}}><option value="nouvelle">📥 Nouvelle</option><option value="contacted">📞 Contacté</option><option value="confirmed">✅ Confirmée</option><option value="declined">❌ Refusée</option></select></div></article>})}</div>:<div className="empty-state">Aucune demande pour le moment.</div>}</section>}
function SettingsAdmin({data,setData}){const [s,setS]=useState(data.settings||{});return <section className="admin-section"><div className="settings-form"><label>Nom de marque<input value={s.brand||''} onChange={e=>setS({...s,brand:e.target.value})}/></label><label>Accroche<textarea value={s.tagline||''} onChange={e=>setS({...s,tagline:e.target.value})}/></label><label>Téléphone<input value={s.phone||''} onChange={e=>setS({...s,phone:e.target.value})}/></label><label>E-mail<input value={s.email||''} onChange={e=>setS({...s,email:e.target.value})}/></label><button className="btn" onClick={async()=>setData({...data,settings:await api('/settings',{method:'PUT',body:JSON.stringify(s)})})}>Enregistrer</button></div></section>}

const rootElement=document.getElementById('root');const appRoot=window.__ynrRoot||(window.__ynrRoot=createRoot(rootElement));appRoot.render(<App/>)
