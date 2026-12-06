import {carMask,dimension} from './showroom-mask.js'
self.onmessage=async({data})=>{
 try{
  const path='/showroom-model/ort.wasm.min.mjs'
  const ort=await import(/* @vite-ignore */ path)
  ort.env.wasm.simd=true;ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=location.origin+'/showroom-model/'
  const session=await ort.InferenceSession.create('/showroom-model/u2netp.onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'})
  try{
    const N=dimension*dimension,pixels=data.pixels,x=new Float32Array(N*3)
    const means=[.485,.456,.406],stds=[.229,.224,.225]
    for(let i=0;i<N;i++)for(let c=0;c<3;c++)x[c*N+i]=(pixels[i*4+c]/255-means[c])/stds[c]
    const tensor=new ort.Tensor('float32',x,[1,3,dimension,dimension])
    const out=await session.run({[session.inputNames[0]]:tensor},[session.outputNames[0]])
    const alpha=carMask(out[session.outputNames[0]].data,dimension,dimension)
    self.postMessage({alpha},[alpha.buffer])
  }finally{await session.release()}
 }catch(e){self.postMessage({error:e.message||'Détourage indisponible'})}
}
