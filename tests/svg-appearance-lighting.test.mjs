import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDarkness} from '../src/darkness.js';
import {makeMaterial,mergeMetalRegions} from '../src/geometry.js';
import {disposeRenderPipeline} from '../src/render-pipeline.js';
test('SVG pigment texture retains spatial color/alpha and reuses geometry during light updates',()=>{
 const model=new THREE.Group(),mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshPhysicalMaterial({color:0xffffff}));mesh.material.userData.svgAppearance=true;mesh.userData.role='enamel';model.add(mesh);
 const pixels=new Float32Array(512*512*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=.2;pixels[i+1]=.6;pixels[i+2]=.8;pixels[i+3]=.5;}model.svgAppearance={pixels};
 const darkness=createDarkness(),geometry=mesh.geometry;darkness.update(model,[]);const map=mesh.material.map;
 assert.ok(Math.abs(THREE.DataUtils.fromHalfFloat(map.image.data[0])-.2)<.001);assert.equal(THREE.DataUtils.fromHalfFloat(map.image.data[3]),.5);
 darkness.update(model,[{kind:'dark',enabled:true,power:.3,azimuth:40,elevation:45,distance:2,softness:2,richness:0,blendMode:'neutral'}]);assert.equal(mesh.geometry,geometry);assert.equal(mesh.material.map,map);
 let disposed=0;map.addEventListener('dispose',()=>disposed++);darkness.dispose();assert.equal(disposed,1);disposeRenderPipeline(model);
});
test('solid SVG enamel preserves exact hue in neutral shadows',()=>{
 const model=new THREE.Group(),mat=makeMaterial({role:'enamel',solidSvgFill:true,color:{r:139/255,g:255/255,b:214/255}},{enamelSaturation:1.25,enamelBrightness:1.15,roughness:.5,gloss:.4});
 assert.equal(mat.color.getHexString(),'8bffd6');
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),mat);mesh.userData={role:'enamel',solidSvgFill:true};model.add(mesh);const base=mat.color.clone(),darkness=createDarkness();
 darkness.update(model,[{kind:'light',enabled:true,power:1,azimuth:-25,elevation:45,distance:3,softness:2,blendMode:'screen',richness:.8},{kind:'dark',enabled:true,power:.4,azimuth:160,elevation:30,distance:2,softness:2,blendMode:'neutral',richness:.8}]);
 assert.deepEqual(mat.color.toArray(),base.toArray());assert.equal(mat.userData.screenBase,undefined);assert.ok(mat.map);
 const pixel=mat.map.image.data;assert.equal(THREE.DataUtils.fromHalfFloat(pixel[0]),THREE.DataUtils.fromHalfFloat(pixel[1]));assert.equal(THREE.DataUtils.fromHalfFloat(pixel[1]),THREE.DataUtils.fromHalfFloat(pixel[2]));
 darkness.dispose();disposeRenderPipeline(model);
});
test('gradient metallic regions are not merged with unpainted metal',()=>{
 const loop=[[{X:0,Y:0},{X:100,Y:0},{X:100,Y:100},{X:0,Y:100}]];
 const groups=mergeMetalRegions([{id:'a',role:'rim',loops:loop},{id:'b',role:'rim',loops:loop,svgAppearance:true,gradient:{id:'g'}}]);assert.equal(groups.length,2);
 const mat=makeMaterial(groups.find(g=>g.gradient),{roughness:.4});assert.equal(mat.userData.svgAppearance,true);mat.dispose();
});
test('default metal outline uses a neutral gray base instead of pale silver',()=>{
 const mat=makeMaterial({role:'rim'},{roughness:.5});
 assert.equal(mat.color.getHexString(),'7c7e7b');mat.dispose();
});

test('shadow richness favours dominant solid enamel channels only in the shade',()=>{
 const model=new THREE.Group(),darkness=createDarkness();
 const mat=makeMaterial({role:'enamel',solidSvgFill:true,color:{r:1,g:.5,b:.2}},{roughness:.5,gloss:.4});
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),mat);mesh.userData={role:'enamel',solidSvgFill:true};model.add(mesh);
 const base=mat.color.clone(),source={kind:'dark',enabled:true,power:.8,azimuth:180,elevation:30,distance:1,softness:1,blendMode:'multiply',richness:0};
 darkness.update(model,[source]);
 const neutral=mat.map.image.data.slice();
 darkness.update(model,[{...source,richness:1}]);
 const rich=mat.map.image.data;
 assert.ok(rich[0]>neutral[0]&&rich[0]>rich[1]&&rich[1]>rich[2]);
 assert.deepEqual(rich.slice(-4),neutral.slice(-4));
 assert.deepEqual(mat.color.toArray(),base.toArray());
 darkness.update(model,[{...source,richness:1,blendMode:'neutral'}]);
 assert.deepEqual(mat.map.image.data,neutral);
 darkness.dispose();disposeRenderPipeline(model);
});
