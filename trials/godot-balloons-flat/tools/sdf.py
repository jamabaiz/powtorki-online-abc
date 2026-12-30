# sdf.py <packages/shared/src/letters> <folder for the results>: distance maps of the letters for the fake 3D.
# Red, green and blue hold how far a point is from the edge of the body, the white rim and the navy rim.
import json,sys
import numpy as np
from PIL import Image
RES=96;PAD=0.05;RANGE=[(-0.06,0.06),(-0.03,0.09),(-0.03,0.17)]
def field(polys,X,Y):
    best=np.full(X.shape,9.0);inside=np.zeros(X.shape,bool)
    for rings in polys:
        for r in rings:
            a=np.array(r,float);b=np.roll(a,-1,0)
            for (ax,ay),(bx,by) in zip(a,b):
                dx,dy=bx-ax,by-ay;l=dx*dx+dy*dy
                if l==0: continue
                t=np.clip(((X-ax)*dx+(Y-ay)*dy)/l,0,1)
                best=np.minimum(best,np.hypot(X-ax-t*dx,Y-ay-t*dy))
                c=(ay>Y)!=(by>Y)
                if dy: inside^=c&(X<(Y-ay)*dx/dy+ax)
    return np.where(inside,-best,best)
places={}
for name in ['fredoka','block','slab','plump']:
    d=json.load(open(f'{sys.argv[1]}/outlines.json' if name=='fredoka' else f'{sys.argv[1]}/shapes/{name}.json'))
    cells=[]
    for ch in 'ABCDEFGHIJKLMNOPRSTUWYZ':
        o=d[ch];p=np.array([q for poly in o['navy'] for r in poly for q in r])
        lo=p.min(0)-PAD;n=np.ceil((p.max(0)+PAD-lo)*RES).astype(int)
        Y,X=np.mgrid[0:n[1],0:n[0]];X=lo[0]+(X+.5)/RES;Y=lo[1]+(n[1]-Y-.5)/RES
        px=np.dstack([np.clip((field(o[l],X,Y)-a)/(b-a),0,1) for l,(a,b) in zip(['body','white','navy'],RANGE)])
        cells.append((ch,lo,(px*255).round().astype(np.uint8),o['width']))
    W=1024;x=y=h=0;at={}
    for c in cells:
        ph,pw=c[2].shape[:2]
        if x+pw>W: x=0;y+=h;h=0
        at[c[0]]=(x,y);x+=pw;h=max(h,ph)
    im=np.full((y+h,W,3),255,np.uint8);places[name]={}
    for ch,lo,px,w in cells:
        x,y=at[ch];im[y:y+px.shape[0],x:x+px.shape[1]]=px
        # Left and lower edge in units of the letter, and the place in the picture.
        places[name][ch]=[w,float(lo[0]),float(lo[1]),x,y,px.shape[1],px.shape[0]]
    Image.fromarray(im).save(f'{sys.argv[2]}/{name}.webp',lossless=True,quality=100,method=6);print(name,im.shape)
open(f'{sys.argv[2]}/places.gd','w').write('## Written by tools/sdf.py. For each letter: its width, the left and lower edge of its map in units of the letter, and the place of the map in the picture.\nclass_name Places\n\nconst RESOLUTION := %s.0\nconst LETTERS := {\n%s}\n'%(RES,''.join('\t%s = {\n%s\t},\n'%(f,''.join('\t\t%s = %s,\n'%(c,json.dumps([round(v,5) for v in d])) for c,d in l.items())) for f,l in places.items())))
