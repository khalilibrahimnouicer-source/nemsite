import React,{useState} from 'react'
import {makeShowroomCutout} from './showroom-cutout'
import './cutout-preview.css'
export default function CutoutPreview(){
 const [busy,setBusy]=useState(false),[result,setResult]=useState(null),[error,setError]=useState('')
 async function run(source){
   if(busy)return
   setBusy(true);setResult(null);setError('')
   try{setResult(await makeShowroomCutout(source))}catch(e){setError('Détourage non confirmé : '+e.message+'. Essaie une photo où la voiture se détache bien du fond.')}
   finally{setBusy(false)}
 }
 return <main className="yc-demo">
   <a href="/">Retour à YNR Location</a>
   <div className="yc-pane"><p className="yc-tag">YNR LOCATION · APERÇU PRIVÉ</p><h1>Détourage automatique</h1>
   <p>Le fond est retiré dans le navigateur. Cet essai ne publie rien et ne modifie pas les photos du catalogue.</p>
   <button type="button" disabled={busy} onClick={()=>run('/showroom-model/exemple-ynr.jpg')}>Tester avec une photo YNR</button>
   <label>Ou tester une photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void run(f);e.target.value=''}}/></label>
   {busy&&<p role="status">Analyse de la voiture en cours…</p>}{error&&<p role="alert">{error}</p>}
   {result&&<figure><img id="yc-result" src={result.data} alt="Voiture avec fond transparent"/><figcaption>Fond transparent · {result.width} × {result.height}</figcaption></figure>}
   </div>
 </main>
}
