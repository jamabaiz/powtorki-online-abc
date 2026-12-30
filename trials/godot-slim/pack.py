# pack.py <web export> <folder of brotli-dec-wasm> <result>: packs an export for a hosting that compresses only text.
import sys,os,shutil,gzip
import brotli
src,dec,out=sys.argv[1:]
here=os.path.dirname(os.path.abspath(__file__));os.makedirs(out,exist_ok=True)
for f in os.listdir(src):
    if f.endswith('.import'): continue
    d=open(f'{src}/{f}','rb').read()
    if f in('index.wasm','index.pck'): open(f'{out}/{f}.br.bin','wb').write(brotli.compress(d,quality=11,lgwin=24))
    elif f=='index.html':
        t=d.decode()
        for old,new in (('<script src="index.js"></script>','<script src="unpack.js"></script>\n\t\t<script src="index.js"></script>'),
                        ('const GODOT_CONFIG = {"args":[],','const GODOT_CONFIG = {"args":meterArgs,')):
            assert t.count(old)==1,old; t=t.replace(old,new)
        open(f'{out}/{f}','w').write(t)
    else: open(f'{out}/{f}','wb').write(d)
shutil.copy(f'{here}/unpack.js',out)
shutil.copy(f'{dec}/pkg/brotli_dec_wasm.js',f'{out}/brotli.js');shutil.copy(f'{dec}/LICENSE-MIT.txt',f'{out}/brotli.LICENSE.txt')
open(f'{out}/brotli.wasm.gz.bin','wb').write(gzip.compress(open(f'{dec}/pkg/brotli_dec_wasm_bg.wasm','rb').read(),9))
