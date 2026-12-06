import curated from './garage-sources.json'
function key(value){
  if(typeof value!=='string'||!value)return ''
  try{
    const u=new URL(value,'https://www.ynr-location.com')
    if(!/^https?:$/.test(u.protocol))return ''
    if(['www.ynr-location.com','ynr-location.com',globalThis.location?.hostname].includes(u.hostname)&&u.pathname.startsWith('/api/media/'))return u.pathname
    return u.href
  }catch{return ''}
}
export function sameGarageSource(a,b){const x=key(a);return Boolean(x)&&x===key(b)}
export function curatedGarageSource(id,source){return sameGarageSource(curated[id],source)}
