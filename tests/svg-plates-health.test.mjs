import test from 'node:test';
import assert from 'node:assert/strict';
import {isSolidPlatePaint} from '../src/svg.js';
import {isBlackInterior} from '../src/render-health.js';
const rect=(x,y,w,h)=>[{X:x,Y:y},{X:x+w,Y:y},{X:x+w,Y:y+h},{X:x,Y:y+h}];
test('broad plates and inner dark areas are distinct from thin expanded outlines',()=>{
 const bounds={minX:0,minY:0,maxX:1000,maxY:1000};
 assert.ok(isSolidPlatePaint({role:'fill',loops:[rect(0,0,1000,1000)]},bounds));
 assert.ok(isSolidPlatePaint({role:'fill',loops:[rect(300,300,300,400)]},bounds));
 assert.equal(isSolidPlatePaint({role:'fill',loops:[rect(0,0,1000,1000),rect(10,10,980,980).reverse()]},bounds),false);
});
test('thin white contours do not hide failed black surfaces',()=>{
 const size=128,pixels=new Uint8Array(size*size*4);
 for(let y=8;y<120;y++)for(let x=8;x<120;x++){
  const i=(y*size+x)*4;pixels[i+3]=255;
  if(x===8||x===119||y===8||y===119||x===64)pixels.fill(200,i,i+3);
 }
 assert.ok(isBlackInterior(pixels,size,size));
 for(let y=30;y<98;y++)for(let x=30;x<98;x++)pixels[(y*size+x)*4+2]=80;
 assert.equal(isBlackInterior(pixels,size,size),false);
 // A genuinely dark painted surface still has a visible reflected value.
 for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])pixels.fill(18,i,i+3);
 assert.equal(isBlackInterior(pixels,size,size),false);
});
