import test from 'node:test'
import assert from 'node:assert/strict'
import {carMask} from '../src/showroom-mask.js'
test('the main car survives and a separated wall logo is excluded',()=>{
 const w=30,h=30,input=new Float32Array(w*h)
 for(let y=13;y<26;y++)for(let x=5;x<27;x++)input[y*w+x]=1
 for(let y=2;y<5;y++)for(let x=11;x<19;x++)input[y*w+x]=1
 const a=carMask(input,w,h)
 assert.equal(a[20*w+17],255)
 assert.equal(a[3*w+15],0)
 assert.equal(a[29*w+29],0)
})
test('unreliable mattes fall back',()=>assert.throws(()=>carMask(new Float32Array(400).fill(.8),20,20)))
