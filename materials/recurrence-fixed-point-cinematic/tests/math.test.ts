import {describe,expect,it} from 'vitest';
import {cue, describe as behavior, distances, blockExample, blockTotal, blockResult, example, fixedPoint, terms, timeline} from '../src/model';

describe('固定点からの差',()=>{
  it('例の最初の項と一般項を一致させる',()=>{
    expect(terms(example,4)).toEqual([6,14,38,110]);
    expect(fixedPoint(3,-4)).toEqual({kind:'one',value:2});
    expect(distances).toEqual([4,12,36,108]);
    expect(terms(example,12)).toEqual(Array.from({length:12},(_,i)=>4*3**i+2));
  });
  it('固定点を持たない場合とすべてが固定点の場合を区別する',()=>{
    expect(fixedPoint(1,3)).toEqual({kind:'none'});
    expect(fixedPoint(1,0)).toEqual({kind:'all'});
  });
  it('減衰・振動・定数列を区別する',()=>{
    expect(behavior(0,.5,2)).toContain('近づ');
    expect(behavior(0,-.5,2)).toContain('近づ');
    expect(behavior(0,-2,2)).toContain('遠ざか');
    expect(behavior(2,3,2)).toContain('同じ位置');
    expect(behavior(0,0,2)).toContain('第2項');
  });
  it('ブロックの3組と残りが元の数列に一致する',()=>{
    expect(blockExample).toEqual({start:6,groups:3,removed:4});
    expect(blockTotal).toBe(18);
    expect(blockResult).toBe(terms(example,2)[1]);
    expect(cue(1,.92,false).tex).toBe('18-4=14');
  });
  it('短編は独立したカット割りを使う',()=>{
    expect(timeline(8,false).scene).toBe(1);
    expect(timeline(8,true).scene).toBe(3);
    expect(timeline(29,true).scene).toBe(7);
    expect(cue(4,.95,false).tex).toBe('38-2=36');
    expect(cue(6,.9,true).tex).toContain('4\\cdot3^{n-1}');
  });
});
