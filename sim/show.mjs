import fs from 'node:fs';
const r=JSON.parse(fs.readFileSync(new URL('./results.json',import.meta.url)));
const f=(x,d=1)=>x.toFixed(d);
console.log('cond'.padEnd(12),'dominio','compr','prod','min/día','días','>60min','jugó d7','diversión','arena','conceptos');
for(const [k,v] of Object.entries(r.summary)) console.log(k.padEnd(12),f(v.total.mean).padStart(7),f(v.rec.mean).padStart(5),f(v.prod.mean).padStart(5),f(v.minutes.mean).padStart(7),f(v.days.mean).padStart(5),f(100*v.beyond60.mean,0).padStart(6),f(100*v.played_d7.mean,0).padStart(7),f(v.fun.mean,2).padStart(9),f(v.arena.mean).padStart(5),f(v.concepts_seen.mean,0).padStart(9));
console.log('\nvs v6:',JSON.stringify(r.pairs,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
console.log('\nablation:',JSON.stringify(r.ablation,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
console.log('\nsens:',r.sensitivity.map(s=>s.param+':'+s.corr_with_gain_v7_vs_v6.toFixed(2)).join(' '));
