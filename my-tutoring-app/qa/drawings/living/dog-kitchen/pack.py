# Cuts the drawings off their night background and packs them for the dog-kitchen player.
#   python3 pack.py <folder of drawings> <app>/public/live-scenes/dog-kitchen.bin     (numpy, scipy, pillow; the drawings: README.md)
# then: node scripts/live-canvas.mjs dog-kitchen
import io,json,struct,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
SRC,OUT=sys.argv[1:3]; pics,blob=[],b''
def cut(name,box=None):
    """The drawing with its glow, without the navy. Inside the outline it is solid; outside, only light brighter than the navy stays."""
    a=np.asarray(Image.open(f'{SRC}/{name}.jpg').convert('RGB').crop(box) if box else Image.open(f'{SRC}/{name}.jpg').convert('RGB')).astype('f4')/255
    edge=np.concatenate([a[:12].reshape(-1,3),a[-12:].reshape(-1,3),a[:,:12].reshape(-1,3),a[:,-12:].reshape(-1,3)]); bg=np.median(edge,0)
    d=a-bg; far=np.abs(d).max(2); lab,_=nd.label(far<.30); out=np.isin(lab,np.setdiff1d(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]],[0]))
    inside=nd.binary_opening(~out,iterations=2); lab,n=nd.label(inside); size=np.bincount(lab.ravel()); size[0]=0; inside=np.isin(lab,np.flatnonzero(size>size.max()*.05))
    glow=np.clip((d/(1-bg)).max(2)-.035,0,1)/.965; glow*=nd.distance_transform_edt(~inside)<26
    al=np.maximum(nd.gaussian_filter(inside.astype('f4'),.7),glow); rgb=np.where(inside[...,None],a,np.clip(bg+d/np.maximum(al,.02)[...,None],0,1))
    return Image.fromarray((np.dstack([rgb,al])*255+.5).astype('u1'))
def put(name,im,x,y,w,q=86):
    """x, y, w: where the picture stands on the 680 by 440 stage. Kept at twice that size, for sharp screens."""
    global blob
    box=im.getbbox() if im.mode=='RGB' else im.getchannel('A').point(lambda v:255*(v>3)).getbbox(); k=w/im.width; im=im.crop(box); s=(max(1,round(im.width*k*2)),max(1,round(im.height*k*2)))
    f=io.BytesIO(); im.resize(s,Image.LANCZOS).save(f,'WEBP',quality=q,method=6,alpha_quality=90); b=f.getvalue()
    pics.append(dict(name=name,at=len(blob),n=len(b),type='image/webp',x=round(x+box[0]*k,2),y=round(y+box[1]*k,2),w=s[0]/2,h=s[1]/2)); blob+=b
HEAD=[(158,193),(180,175),(210,168),(240,175),(262,190),(283,215),(292,240),(290,262),(283,280),(272,295),(271,306),(266,309),(258,303),(253,290),(252,282),(243,296),(237,310),(230,325),(223,331),(222,340),(215,345),(205,345),(199,339),(197,331),(192,322),(188,312),(180,298),(171,283),(167,290),(163,305),(156,308),(151,303),(149,288),(138,270),(129,255),(127,240),(135,220),(150,198)]
room=Image.open(f'{SRC}/room.jpg').convert('RGB'); put('room',room,-0.0,-6.7,680,82)
D=(28,-10,364)
for n in ('lie','blink','watch','more','happy','full','half','eat','eat2'):
    im=cut('m_'+n if n!='lie' else 'lie'); put('wait' if n=='lie' else n,im,*D)
    if n.startswith('eat'):  # the head again on its own, to lie over the bowl
        m=Image.new('L',im.size); k=im.width/400
        ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in HEAD],fill=255)
        h=im.copy(); h.putalpha(Image.fromarray((np.asarray(im.getchannel('A')).astype('f4')*np.asarray(m.filter(ImageFilter.GaussianBlur(1.8))).astype('f4')/255).astype('u1'))); put('head'+n[3:],h,*D)
def thing(name,src,box,x,y,w,q=88):
    im=cut(src,box); solid=im.getchannel('A').point(lambda v:255*(v>200)).getbbox(); k=w/(solid[2]-solid[0]); put(name,im,x-(solid[0]+solid[2])/2*k,y-(solid[1]+solid[3])/2*k,im.width*k,q)
W3=Image.open(f'{SRC}/props2.jpg').width/880
thing('bowl','props2',[int(v*W3) for v in (10,110,385,375)],223,366.5,204)
thing('biscuit','props2',[int(v*W3) for v in (315,375,565,480)],100,100,58)
thing('tray','tray',None,492,362,288)
h=json.dumps(pics,separators=(',',':')).encode(); open(OUT,'wb').write(struct.pack('<I',len(h))+h+blob); print(len(pics),'pictures',round((4+len(h)+len(blob))/1e6,2),'MB'); print(*[(p['name'],p['x'],p['y'],p['w'],p['h']) for p in pics],sep='\n')
