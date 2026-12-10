import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX, sequences, firstTail, valueText, frameAt, shortTimes, times } from '../model.js';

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

test('the comparisons use the same scale on both sides throughout the film', async () => {
  const { scaleFor } = await import('../world.js');
  for(const n of [1,10,100,1000,10000,MAX]){
    assert.equal(scaleFor(6,n),1);
    assert.equal(scaleFor(2,n),1);
  }
  assert.deepEqual([1,10,100,1000,10000].map(n=>scaleFor(1,n)),[1,1,10,100,1000]);
});
