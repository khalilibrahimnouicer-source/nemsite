import React, {useRef, useState} from 'react'
import { ArrowUpRight, Check, Paperclip, X } from 'lucide-react'
import { MotionDialog } from './CartAndDialog'

const documentTypes = [
  ['identity','Carte nationale d’identité'],
  ['license','Permis de conduire'],
  ['address','Justificatif de domicile de moins de 3 mois'],
]

const maxDocumentBytes = 3_150_000
const formats = {
  pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp',
}
const acceptedFormats = Object.values(formats)
const acceptDocuments = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp'

function documentMime(file) {
  const mime = file.type.toLowerCase()
  if (acceptedFormats.includes(mime)) return mime
  if (mime && mime !== 'application/octet-stream') return ''
  const extension = file.name.split('.').pop()?.toLowerCase()
  return Object.hasOwn(formats,extension) ? formats[extension] : ''
}

function documentError(file) {
  if (file.size < 100) return 'Fichier vide ou illisible. Sélectionnez-en un autre.'
  if (!documentMime(file)) return 'Format non accepté. Choisissez un PDF, JPEG, PNG ou WEBP.'
  if (file.size > maxDocumentBytes) return 'Ce fichier dépasse à lui seul la limite de 3 Mo.'
  return ''
}

const sizeMo = new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})
function formatSize(bytes) {
  return bytes >= 1024*1024 ? sizeMo.format(bytes/(1024*1024))+' Mo' : Math.max(1,Math.round(bytes/1024))+' Ko'
}

function readDocument(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({name:file.name, data:reader.result})
    reader.onerror = () => reject(new Error('Impossible de lire le fichier '+file.name+'.'))
    reader.onabort = reader.onerror
    reader.readAsDataURL(file.slice(0,file.size,documentMime(file)))
  })
}

export default function ReservationForm({vehicles,api,renderPrices,onClose,onSent}) {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [start,setStart] = useState('')
  const [selected,setSelected] = useState({})
  const [stage,setStage] = useState('')
  const inputs = useRef({})
  const files = documentTypes.map(([type]) => selected[type] || null)
  const total = files.reduce((sum,file) => sum+(file?.size || 0),0)
  const readyCount = files.filter(file => file && !documentError(file)).length
  const overLimit = total > maxDocumentBytes
  const documentsReady = readyCount === documentTypes.length && !overLimit

  function selectDocument(type,file) {
    setSelected(current => ({...current,[type]:file}))
    setError('')
    key.current = ''
  }

  function removeDocument(type) {
    const input = inputs.current[type]
    if (input) input.value = ''
    selectDocument(type,null)
    input?.focus()
  }
  const pending = useRef(false)
  const key = useRef('')
  const grouped = vehicles.length > 1

  async function submit(event) {
    event.preventDefault()
    if (pending.current || !documentsReady) return
    pending.current = true
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setStage('Préparation des justificatifs…')
    setError('')
    try {
      const documents = Object.fromEntries(await Promise.all(documentTypes.map(async ([type],i) => [type,await readDocument(files[i])])))
      const details = Object.fromEntries(['name','email','phone','start','end','message'].map(field => [field,fields.get(field)]))
      if (!key.current) key.current = crypto.randomUUID()
      setStage('Envoi de la demande…')
      await api('/requests',{method:'POST',body:JSON.stringify({...details,vehicleIds:vehicles.map(v=>v.id),requestKey:key.current,documents})})
      onSent()
    } catch (failure) {
      setError(failure.message || 'Envoi impossible. Réessayez.')
    } finally {
      pending.current = false
      setBusy(false)
      setStage('')
    }
  }

  return <MotionDialog variant="order" titleId="request-title" onClose={onClose} busy={busy}>{dismiss =>
    <form className="modal yn-request-modal" onSubmit={submit} onChange={() => {key.current=''}}>
      <button type="button" className="close" aria-label="Fermer la demande" disabled={busy} onClick={dismiss}><X/></button>
      <p className="eyebrow">DEMANDE DE RÉSERVATION</p>
      <h2 id="request-title">{grouped ? 'Réserver '+vehicles.length+' véhicules' : vehicles[0].name}</h2>
      {grouped && <p>Les dates et les justificatifs s’appliquent à toute votre sélection.</p>}
      {vehicles.map(v => <div key={v.id} className="yn-request-vehicle">{grouped && <h3>{v.name}</h3>}{renderPrices(v)}</div>)}
      <fieldset disabled={busy} className="yn-request-fields">
        <div className="form-grid">
          <label>Nom<input name="name" autoComplete="name" required maxLength={100}/></label>
          <label>E-mail<input name="email" type="email" autoComplete="email" required/></label>
          <label>Téléphone<input name="phone" type="tel" autoComplete="tel" required/></label>
          <label>Date de départ<input name="start" type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label>
          <label>Date de retour<input name="end" type="date" required min={start||undefined}/></label>
          <label className="wide">Message<textarea name="message" rows="3" maxLength={2000}/></label>
        </div>
        <div className="documents-upload wide" role="group" aria-labelledby="yn-documents-title" aria-describedby="yn-documents-help yn-documents-total">
          <h3 id="yn-documents-title">Justificatifs</h3>
          <p id="yn-documents-help">PDF, JPEG, PNG ou WEBP. 3 Mo maximum pour les trois fichiers. Ils ne sont envoyés qu’avec la demande.</p>
          {documentTypes.map(([type,label]) => {
            const file = selected[type]
            const issue = file && documentError(file)
            return <div key={type} className="yn-doc-row">
              <strong className="yn-doc-title">{label}</strong>
              <div className="yn-doc-actions">
                <label className="yn-doc-picker">
                  <Paperclip aria-hidden="true" size={16}/>
                  <span>{file ? 'Remplacer' : 'Choisir un fichier'}</span>
                  <input ref={el => {inputs.current[type]=el}} name={type} type="file" accept={acceptDocuments}
                    aria-label={(file ? 'Remplacer : ' : 'Choisir un fichier pour : ')+label}
                    aria-describedby={'yn-doc-'+type+' yn-documents-help'}
                    aria-invalid={Boolean(issue)}
                    onChange={event => {
                      const file = event.currentTarget.files?.[0]
                      if (file) selectDocument(type,file)
                    }}/>
                </label>
                {file && <button className="yn-doc-remove" type="button" aria-label={'Retirer : '+label} onClick={() => removeDocument(type)}>
                  <X aria-hidden="true" size={16}/> <span>Retirer</span>
                </button>}
              </div>
              <div id={'yn-doc-'+type} className="yn-doc-feedback" aria-live="polite">
                {file ? <>
                  <p className="yn-doc-filename" title={file.name}>{!issue && <Check aria-label="Prêt" size={15}/>}<span>{file.name}</span> <small>{formatSize(file.size)}</small></p>
                  {issue && <p className="yn-doc-error">{issue}</p>}
                </> : <p>Aucun fichier sélectionné</p>}
              </div>
            </div>
          })}
          <div className="yn-doc-total" id="yn-documents-total" role="status">
            <span>{readyCount} sur 3 justificatifs prêts</span><span>{total ? formatSize(total) : '0 Ko'} / 3 Mo</span>
            {overLimit && <p className="yn-doc-error">Les fichiers dépassent 3 Mo au total. Remplacez-en un par une version plus légère.</p>}
          </div>
        </div>
      </fieldset>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <p className="yn-submit-status" role="status">{stage}</p>
      <button className="btn wide-btn" aria-busy={busy} disabled={busy || !documentsReady}>{busy?'Envoi en cours…':'Envoyer ma demande'} {busy?<span className="yn-submit-spinner" aria-hidden="true"/>:<ArrowUpRight size={17} aria-hidden="true"/>}</button>
      <small className="privacy">YNR vous recontactera pour confirmer la disponibilité. Aucun paiement en ligne.</small>
    </form>}
  </MotionDialog>
}
