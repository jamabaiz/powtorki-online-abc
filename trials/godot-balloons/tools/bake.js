// node bake.js <folder for the results>. Needs bake.html in site/ of the web game, and there: npx vite --port 5199 --host 127.0.0.1
const {chromium}=require('playwright'),fs=require('fs'),z=require('zlib'),{execFileSync}=require('child_process');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto('http://127.0.0.1:5199/bake.html');await p.waitForFunction('window.ready');const o=process.argv[2];fs.mkdirSync(o,{recursive:true});
for(const f of ['fredoka','block','plump','slab']){const d=await p.evaluate(n=>bakeFont(n),f);fs.writeFileSync(`${o}/${f}.json`,JSON.stringify(d));console.log(f,'vertices per letter',Math.round(Object.values(d).reduce((a,l)=>a+l.navy.v+l.white.v+l.body.v,0)/23))}
fs.writeFileSync(`${o}/pieces.json`,JSON.stringify(await p.evaluate(()=>bakePieces())));
fs.writeFileSync(`${o}/room.f32`,Buffer.from(await p.evaluate(()=>bakeRoom()),'base64'));
const enc=(n,s,to)=>{fs.writeFileSync(`${o}/t.f32`,Buffer.from(s,'base64'));execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar','44100','-ac','1','-i',`${o}/t.f32`,...to,n])};
for(const t of ['pastoral','disco','space','underwater'])enc(`${o}/music_${t}.ogg`,await p.evaluate(n=>bakeMusic(n),t),['-c:a','libvorbis','-q:a','2']);
for(const [n,s] of Object.entries(await p.evaluate(()=>bakeEffects())))enc(`${o}/${n}.wav`,s,['-ar','22050','-c:a','pcm_s16le']);
await b.close()})();
