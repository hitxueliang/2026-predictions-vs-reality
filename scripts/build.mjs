// Validates data/*.json, then regenerates data.js and the README tables. No dependencies.
import {readFileSync as r,writeFileSync as w} from "node:fs";
const root=new URL("../",import.meta.url),J=f=>JSON.parse(r(new URL(f,root),"utf8"));
const P=J("data/predictions.json"),S=J("data/surprises.json"),N=J("data/2027.json"),V=["hit","miss","partial","disputed"];
const bad=[],url=u=>{try{return new URL(u).protocol==="https:"}catch{return false}},date=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d)),ids=new Set();
for(const p of P){const e=m=>bad.push(`${p.id}: ${m}`);
 for(const k of["id","who","role","topic","claim","outcome","zh","zhOutcome"])if(!p[k])e(`missing ${k}`);
 if(ids.has(p.id))e("duplicate id");ids.add(p.id);
 if(!V.includes(p.verdict))e("bad verdict");if(typeof p.quote!=="boolean")e("quote must be true or false");
 if(!date(p.made)||p.made>"2026-01-31")e("prediction must be dated before February 2026");
 if(!url(p.source))e("bad source");if(!p.evidence?.length||!p.evidence.every(url))e("needs evidence URLs");
 if(p.confidence!=null&&!(p.confidence>0&&p.confidence<=100))e("bad confidence")}
for(const x of[...S,...N])if(!url(x.source))bad.push(`bad source: ${x.title||x.claim}`);
const nid=new Set();for(const x of N){for(const k of["id","who","claim","zh","test"])if(!x[k])bad.push(`2027 ${x.id}: missing ${k}`);if(nid.has(x.id))bad.push(`2027 duplicate id ${x.id}`);nid.add(x.id)}
for(const x of N)if(!date(x.made)||!date(x.due))bad.push(`bad date: ${x.claim}`);
if(bad.length){console.error(bad.join("\n"));process.exit(1)}
const c=s=>s.replaceAll("|","\\|"),names={en:{hit:"✅ Happened",miss:"❌ Didn't",partial:"🟡 Partly",disputed:"⚖️ Disputed"},zh:{hit:"✅ 成真",miss:"❌ 落空",partial:"🟡 部分成真",disputed:"⚖️ 有争议"}};
const ev=(p,x)=>p.evidence.map((u,i)=>`[${x}${p.evidence.length>1?i+1:""}](${u})`).join(" ");
const table=z=>[z?"| 结果 | 谁 | 预测 | 实际情况 |":"| Result | Who | Prediction | What happened |","|---|---|---|---|",...V.flatMap(v=>P.filter(p=>p.verdict===v)).map(p=>`| ${names[z?"zh":"en"][p.verdict]} | ${p.who} | [${c(z?p.zh:p.claim)}](${p.source})${p.confidence?` (${p.confidence}%)`:""} | ${c(z?p.zhOutcome:p.outcome)} ${ev(p,z?"证据":"evidence")} |`)].join("\n");
const next=z=>[z?"| 谁 | 预测 | 判定标准（英文） |":"| Who | Prediction | Counts if |","|---|---|---|",...N.map(x=>`| ${x.who} | [${c(z?x.zh:x.claim)}](${x.source}) | ${c(x.test)} |`)].join("\n");
const outs={"data.js":"const DATA="+JSON.stringify({predictions:P,surprises:S,next:N})+";\n"};
for(const[f,z]of[["README.md",false],["README.zh.md",true]])outs[f]=r(new URL(f,root),"utf8").replace(/(<!-- table -->)[\s\S]*(<!-- \/table -->)/,(_,a,b)=>`${a}\n${table(z)}\n${b}`).replace(/(<!-- next -->)[\s\S]*(<!-- \/next -->)/,(_,a,b)=>`${a}\n${next(z)}\n${b}`);
for(const[f,s]of Object.entries(outs)){if(process.argv.includes("--check")){let old="";try{old=r(new URL(f,root),"utf8")}catch{}if(old!==s){console.error(`${f} is stale: run node scripts/build.mjs`);process.exitCode=1}}else w(new URL(f,root),s)}
console.log(`${P.length} predictions: `+V.map(v=>`${P.filter(p=>p.verdict===v).length} ${v}`).join(", ")+`; ${N.length} due in 2027`);
