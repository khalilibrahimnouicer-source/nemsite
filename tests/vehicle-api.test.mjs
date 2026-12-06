import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import bcrypt from 'bcryptjs'

test('API: login, archive, hidden listing, restore, guarded permanent deletion and persistence', async t => {
  // Never connect tests to the real Vercel Blob store or bundled production data.
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ynr-archives-test-'))
  const file = path.join(dir, 'store.json')
  const initial = {
    settings: { brand: 'YNR API TEST' },
    vehicles: [
      { id: 'test-a', name: 'Véhicule test A', active: true, featured: true, price: 240, pricing: { weekday24h: 240 }, description: 'Description à conserver', photos: ['https://example.test/photo-a.jpg'], featuredPhoto: 'https://example.test/deleted-photo.jpg', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'test-b', name: 'Véhicule test B', active: true, featured: false, price: 390, photos: ['https://example.test/photo-b.jpg'] }
    ],
    requests: [{ id: 'fake-request', name: 'Private test record' }],
    blocked: []
  }
  await fs.writeFile(file, JSON.stringify(initial))
  process.env.NODE_ENV = 'test'
  process.env.YNR_TEST_DATA_FILE = file
  process.env.OWNER_EMAIL = 'admin@test.invalid'
  process.env.OWNER_PASSWORD_HASH = bcrypt.hashSync('temporary-local-test-password', 4)
  process.env.SESSION_SECRET = 'test-only-session-secret-never-used-in-production'
  for (const name of ['VERCEL', 'BLOB_READ_WRITE_TOKEN', 'VERCEL_BLOB_READ_WRITE_TOKEN', 'BLOB_TOKEN', 'VERCEL_BLOB_TOKEN']) process.env[name] = ''

  const { default: app } = await import('../server.mjs')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    await fs.rm(dir, { recursive: true, force: true })
  })
  const base = 'http://127.0.0.1:' + server.address().port
  let cookie = ''
  async function req(endpoint, options = {}) {
    const response = await fetch(base + endpoint, { ...options, headers: { ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json', ...(options.headers || {}) } })
    const raw = await response.text()
    let body
    try { body = raw ? JSON.parse(raw) : null } catch { body = raw }
    return { status: response.status, body, headers: response.headers }
  }

  // All admin mutations require a valid administrator session.
  let response = await req('/api/admin')
  assert.equal(response.status, 401)
  response = await req('/api/vehicles/test-a', { method: 'DELETE' })
  assert.equal(response.status, 401)

  assert.equal((await req('/api/fleet-order',{method:'PUT',body:'{"ids":[]}'})).status,401)
  assert.equal((await req('/api/sale-lab')).status,401)

  response = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin@test.invalid', password: 'temporary-local-test-password' }) })
  assert.equal(response.status, 200)
  cookie = response.headers.get('set-cookie')?.split(';')[0] || ''
  assert.match(cookie, /^ynr_session=/)

  const reorder = ids => req('/api/fleet-order', {method:'PUT',body:JSON.stringify({ids})})
  assert.equal((await reorder(['test-a','test-a'])).status,400)
  assert.equal((await reorder(['test-b'])).status,409)
  assert.equal((await reorder(['test-b','test-a'])).status,200)
  assert.deepEqual((await req('/api/public')).body.vehicles.map(v=>v.id),['test-b','test-a'])
  assert.deepEqual((await req('/api/admin')).body.vehicles.map(v=>v.id),['test-b','test-a'])

  const unchanged = await fs.readFile(file,'utf8')
  const offerResponse = await req('/api/sale-lab/offers', {method:'PUT',body:JSON.stringify({vehicleId:'test-a',price:50000})})
  assert.equal(offerResponse.status,200)
  const offerId = offerResponse.body.offers[0].id
  const orderResponse = await req('/api/sale-lab/orders', {method:'POST',body:JSON.stringify({offerId})})
  assert.equal(orderResponse.status,200)
  assert.equal(orderResponse.body.orders[0].price,50000)
  assert.equal((await req('/api/sale-lab')).body.orders.length,1)
  assert.equal(await fs.readFile(file,'utf8'),unchanged)

  // A cutout supplements the original gallery and is invalidated on a main-photo change.
  const source='https://example.test/photo-b.jpg'
  const cutout={source,url:'/api/media/vehicles/showroom/2b945b60-ed10-45fb-89a6-68f598fc0411.webp',width:900,height:410}
  response=await req('/api/vehicles/test-b',{method:'PATCH',body:JSON.stringify({photos:[source],showroomCutout:cutout})})
  assert.equal(response.status,200)
  assert.deepEqual(response.body.showroomCutout,cutout)
  assert.deepEqual(response.body.photos,[source])
  response=await req('/api/vehicles/test-b',{method:'PATCH',body:JSON.stringify({photos:['https://example.test/photo-b-new.jpg']})})
  assert.equal(response.status,200)
  assert.equal(response.body.showroomCutout,undefined)
  await req('/api/vehicles/test-b',{method:'PATCH',body:JSON.stringify({photos:[source]})})

  // Regression: the live store once had a featuredPhoto that had already
  // been removed from photos. Neither APIs nor galleries must resurrect it.
  response = await req('/api/public')
  const beforeArchive = response.body.vehicles.find(v => v.id === 'test-a')
  assert.deepEqual(beforeArchive.photos, ['https://example.test/photo-a.jpg'])
  assert.equal(beforeArchive.featuredPhoto, 'https://example.test/photo-a.jpg')
  response = await req('/api/admin')
  assert.equal(response.body.vehicles.find(v => v.id === 'test-a').featuredPhoto, 'https://example.test/photo-a.jpg')

  response = await req('/api/vehicles/test-a', { method: 'DELETE' })
  assert.equal(response.status, 200)
  assert.equal(response.body.archived, true)
  response = await req('/api/public')
  assert.deepEqual(response.body.vehicles.map(v => v.id), ['test-b'])
  response = await req('/api/vehicles/test-a')
  assert.equal(response.status, 404)
  response = await req('/api/vehicles')
  assert.equal(response.status, 200)
  assert.equal(Object.hasOwn(response.body, 'requests'), false)
  assert.deepEqual(response.body.vehicles.map(v => v.id), ['test-b'])

  response = await req('/api/admin')
  assert.equal(response.status, 200)
  const archived = response.body.vehicles.find(v => v.id === 'test-a')
  assert.ok(archived.archivedAt)
  assert.equal(archived.active, false)
  assert.equal(archived.price, 240)
  assert.equal(archived.description, 'Description à conserver')
  assert.deepEqual(archived.photos, ['https://example.test/photo-a.jpg'])
  assert.equal(response.body.vehicles.find(v => v.id === 'test-b').active, true)

  response = await req('/api/vehicles/test-a', { method: 'DELETE' })
  assert.equal(response.status, 409)
  response = await req('/api/vehicles', { method: 'POST', body: JSON.stringify({ id: 'test-a', name: 'Should not overwrite archived data' }) })
  assert.equal(response.status, 409)

  response = await req('/api/vehicles/test-a/restore', { method: 'PATCH' })
  assert.equal(response.status, 200)
  assert.equal(response.body.restored, true)
  response = await req('/api/public')
  assert.deepEqual(new Set(response.body.vehicles.map(v => v.id)), new Set(['test-a', 'test-b']))
  response = await req('/api/admin')
  assert.equal(response.body.vehicles.find(v => v.id === 'test-a').archivedAt, undefined)
  assert.deepEqual(response.body.vehicles.find(v => v.id === 'test-a').photos, ['https://example.test/photo-a.jpg'])

  // Removing all photos must clear the old main image too, even if an
  // outdated client submits a stale featuredPhoto value.
  response = await req('/api/vehicles', { method: 'POST', body: JSON.stringify({
    id: 'test-a', name: 'Véhicule test A', price: 240, photos: [], featuredPhoto: 'https://example.test/deleted-photo.jpg'
  }) })
  assert.equal(response.status, 201)
  assert.deepEqual(response.body.photos, [])
  assert.equal(response.body.featuredPhoto, '')
  response = await req('/api/admin')
  assert.deepEqual(response.body.vehicles.find(v => v.id === 'test-a').photos, [])
  assert.equal(response.body.vehicles.find(v => v.id === 'test-a').featuredPhoto, '')
  response = await req('/api/public')
  assert.deepEqual(response.body.vehicles.find(v => v.id === 'test-a').photos, [])
  assert.equal(response.body.vehicles.find(v => v.id === 'test-a').featuredPhoto, '')

  // PATCH also accepts gallery edits but never reintroduces photos via an
  // independent featuredPhoto reference.
  response = await req('/api/vehicles/test-a', { method: 'PATCH', body: JSON.stringify({
    photos: ['https://example.test/new-photo.jpg'], featuredPhoto: 'https://example.test/deleted-photo.jpg'
  }) })
  assert.equal(response.status, 200)
  assert.deepEqual(response.body.photos, ['https://example.test/new-photo.jpg'])
  assert.equal(response.body.featuredPhoto, 'https://example.test/new-photo.jpg')
  response = await req('/api/vehicles/test-a', { method: 'PATCH', body: JSON.stringify({
    photos: [], featuredPhoto: 'https://example.test/new-photo.jpg'
  }) })
  assert.equal(response.status, 200)
  assert.deepEqual(response.body.photos, [])
  assert.equal(response.body.featuredPhoto, '')
  response = await req('/api/vehicles/test-a')
  assert.deepEqual(response.body.photos, [])
  assert.equal(response.body.featuredPhoto, '')

  response = await req('/api/vehicles/test-a/permanent', { method: 'DELETE', body: JSON.stringify({ confirmation: 'SUPPRIMER' }) })
  assert.equal(response.status, 409)
  response = await req('/api/vehicles/test-a', { method: 'DELETE' })
  assert.equal(response.status, 200)
  response = await req('/api/vehicles/test-a/permanent', { method: 'DELETE', body: JSON.stringify({ confirmation: 'no' }) })
  assert.equal(response.status, 400)
  response = await req('/api/vehicles/test-a/permanent', { method: 'DELETE', body: JSON.stringify({ confirmation: 'SUPPRIMER' }) })
  assert.equal(response.status, 200)
  assert.equal(response.body.permanentlyDeleted, true)
  response = await req('/api/admin')
  assert.deepEqual(response.body.vehicles.map(v => v.id), ['test-b'])
  const disk = JSON.parse(await fs.readFile(file, 'utf8'))
  assert.deepEqual(disk.vehicles.map(v => v.id), ['test-b'])
  assert.equal(disk.vehicles[0].photos[0], 'https://example.test/photo-b.jpg')
})
