import test from 'node:test';
import assert from 'node:assert/strict';
import {followUp,period,readings,shiftMonth} from '../static/body.js';
import {writeCopy,readCopy,clearCopy} from '../static/offline.js';

test('15 and 30 days are elapsed calendar days, including leap day',()=>{
  assert.equal(period('2024-03-10','15').start,'2024-02-24');
  assert.equal(period('2024-03-10','30').start,'2024-02-09');
  assert.deepEqual(period('2024-03-10','month','2024-02'),{start:'2024-02-01',end:'2024-02-29'});
  assert.equal(shiftMonth('2025-01',-1),'2024-12');
});
test('a monthly series needs a real measurement and only uses the last available prior-month baseline',()=>{
  const items=[
    {date:'2025-01-03',kg:72,muscle:26},
    {date:'2025-01-21',kg:73,muscle:27},
    {date:'2025-02-07',kg:74},
    {date:'2025-02-16',kg:74.2,muscle:27.5},
    {date:'2025-03-13',kg:74}
  ];
  const feb=period('2025-03-15','month','2025-02');
  assert.deepEqual(readings(items,'muscle',feb,true).map(m=>m.value),[27,27.5]);
  assert.deepEqual(readings(items,'muscle',feb,false).map(m=>m.value),[27.5]);
  assert.deepEqual(readings(items,'muscle',period('2025-03-15','month','2025-03'),true),[]);
  assert.deepEqual(readings(items,'fat',feb,true),[]);
});
test('check-in dates ignore photo-only uploads and handle month ends',()=>{
  const items=[{date:'2025-01-01',kg:70},{date:'2025-01-12',photo:true}];
  assert.equal(followUp(items),'2025-01-16');
  items.push({date:'2025-01-16',kg:71});
  assert.equal(followUp(items),'2025-01-31');
  items.push({date:'2025-01-31',kg:72});
  assert.equal(followUp(items),'2025-02-28');
});
test('private measurements and height stay out of the offline journal',()=>{
  let copy;
  globalThis.localStorage={setItem:(key,value)=>{copy=JSON.parse(value)}};
  writeCopy({},{height:178,measurements:[{muscle:25,kg:70}],days:{}},[]);
  assert.equal(copy.data.height,null);
  assert.deepEqual(copy.data.measurements,[]);
  delete globalThis.localStorage;
});
test('offline journal copies are separated by account and cleared at logout',()=>{
  const saved=new Map();
  globalThis.localStorage={
    setItem:(key,value)=>saved.set(key,value),
    getItem:key=>saved.get(key)||null,
    removeItem:key=>saved.delete(key)
  };
  writeCopy({username:'alice'},{days:{'2026-01-01':{plan:'legs'}}},[]);
  writeCopy({username:'bob'},{days:{'2026-01-02':{plan:'chest'}}},[]);
  assert.equal(readCopy('alice').data.days['2026-01-01'].plan,'legs');
  assert.equal(readCopy('bob').data.days['2026-01-01'],undefined);
  clearCopy('alice');
  assert.equal(readCopy('alice'),null);
  assert.equal(readCopy('bob').data.days['2026-01-02'].plan,'chest');
  delete globalThis.localStorage;
});
