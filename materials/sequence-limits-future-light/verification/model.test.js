import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX, sequences, firstTail, valueText, frameAt, shortTimes, times, scaleFor } from '../model.js';

test('both film timelines select all eight chapters and retain the conclusion', () => {
  for(const [portrait, cuts] of [[false,times],[true,shortTimes]]) {
    for(let i=0;i<8;i++) assert.equal(frameAt(cuts[i],portrait).scene,i);
    assert.equal(frameAt(cuts.at(-1),portrait).progress,1);
  }
  assert.equal(frameAt(34.9).n,MAX);
});
test('epsilon thresholds are strict and hold for the entire tail', () => {
  for(const i of [0,1,7,8,11]) for(const e of [.1,.01,.001]){
    const s=sequences[i], n=firstTail(s,e,0);
    assert(s.gap(n)<e);
    assert(s.gap(MAX)<e);
    if(n>1) assert(s.gap(n-1)>=e);
  }
});
test('arbitrary thresholds give the first subsequent term beyond the bound', () => {
  for(const i of [2,3,4,5,9]) for(const bound of [-100,0,1,16,100,100.005]){
    const s=sequences[i], n=firstTail(s,.1,bound);
    const past = value => s.kind==='positive' ? value>bound : value<bound;
    assert(past(s.value(n)));
    assert(past(s.value(n+125)));
    if(n>1) assert(!past(s.value(n-1)));
  }
});
test('parity and symbolic powers remain correct at large n', () => {
  assert.equal(sequences[6].value(MAX),1);
  assert.equal(sequences[6].value(MAX-1),-1);
  assert.equal(sequences[7].value(MAX),1/MAX);
  assert.equal(valueText(sequences[8],MAX),'2^-1000000');
  assert.equal(valueText(sequences[10],MAX-1),'−2^999999');
});

test('the comparisons use the same scale on both sides throughout the film', () => {
  for(const n of [1,10,100,1000,10000,MAX]){
    assert.equal(scaleFor(6,n),1);
    assert.equal(scaleFor(2,n),1);
  }
  assert.deepEqual([1,10,100,1000,10000].map(n=>scaleFor(1,n)),[1,1,10,100,1000]);
});

test('the cinematic camera pushes in, climbs and dives at the scripted beats', async () => {
  const {cameraAt}=await import('../film-camera.js');
  assert(cameraAt(1,.53).distance<cameraAt(1,0).distance/2);
  assert(cameraAt(3,.54).y>cameraAt(3,.41).y+5);
  assert(cameraAt(4,.56).y<cameraAt(4,.44).y-5);
  assert(cameraAt(1,.42).x-cameraAt(1,.4199).x>2);
  for(let scene=1;scene<=6;scene++){
    for(let step=0;step<=100;step++){
      const camera=cameraAt(scene,step/100);
      assert(Object.values(camera).every(Number.isFinite));
      assert(camera.distance>=3 && camera.zoom>0);
    }
  }
});

test('visual examples show equality before crossing each signed threshold', async () => {
  const {explanationAt}=await import('../visual-explanation.js');
  for(const scene of [3,4]){
    const sign=scene===3?1:-1;
    const a=explanationAt({scene,progress:.23});
    const b=explanationAt({scene,progress:.29});
    const c=explanationAt({scene,progress:.76});
    assert.equal(a.n,10);
    assert.equal(sign*a.n*a.n,sign*a.bound);
    assert.equal(b.n,11);
    assert(sign*b.n*b.n*sign>b.bound);
    assert.equal(c.bound,1000);
    assert(c.n*c.n>c.bound);
  }
  assert.equal(explanationAt({scene:2,progress:.98}).n,1000000);
});
