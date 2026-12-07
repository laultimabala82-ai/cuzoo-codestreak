import fs from 'node:fs';
const f=process.argv[2]||'results8.json';
const r=JSON.parse(fs.readFileSync(new URL('./'+f,import.meta.url)));
const P=x=>(100*x).toFixed(0).padStart(4)+'%';
console.log(`${r.sims} sims × ${r.people} personas, ${r.elapsed_s}s`);
console.log('cond'.padEnd(20),'CQR100:14d 21d 28d 35d 42d','| 300:35d 42d | med.d','| activos35','aburr.','otros','| cumple1h','noCumple:aburr','otros','| min/día','CQRmed');
for(const [k,c] of Object.entries(r.conditions)){
 const m=x=>c[x].mean;
 console.log(k.padEnd(20),P(m('r100_14')),P(m('r100_21')),P(m('r100_28')),P(m('r100_35')),P(m('r100_42')),'|',P(m('r300_35')),P(m('r300_42')),'|',(m('medDays')||0).toFixed(0).padStart(4),'|',P(m('activos_35')),P(m('quit_aburrido_35')),P(m('quit_otros_35')),'|',P(m('cumple_hora_35')),P(m('no_cumple_por_aburrimiento_35')),P(m('no_cumple_por_otros_35')),'|',m('min_dia').toFixed(0).padStart(4),m('cqr_med').toFixed(0).padStart(5));
}
