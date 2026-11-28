from pathlib import Path
from zlib import crc32
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from catalog import BASE, PALETTE, FAMILIES, write_data

A = BASE / 'assets'
W, H = 432, 288
GRID_Y, GRID_X = np.mgrid[0:H,0:W].astype('f')
PITCH = {'crepe':3.2,'twill':4.3,'flannel':4.4,'linen':5.9,'herringbone':4.1,'birdseye':4.2,'hopsack':5.4,'glen':4.4,'pinstripe':4.0,'houndstooth':3.8,'poplin':3.2,'satin':3.4,'cord':2.8,'seersucker':3.8}
STRENGTH = {'crepe':.36,'twill':.62,'flannel':.42,'linen':.60,'herringbone':.70,'birdseye':.63,'hopsack':.77,'glen':.53,'pinstripe':.52,'houndstooth':.68,'poplin':.40,'satin':.23,'cord':.24,'seersucker':.47}
ANGLE = {'crepe':9,'twill':18,'flannel':18,'linen':14,'herringbone':8,'birdseye':12,'hopsack':13,'glen':7,'pinstripe':7,'houndstooth':14,'poplin':14,'satin':13,'cord':12,'seersucker':8}

def noise(shape,rng,s):
    n = rng.normal(size=shape).astype('f')
    n = gaussian_filter(n,s) if np.any(np.asarray(s)>0) else n
    return n / max(n.std(), 1e-6)

def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],dtype='f')
def swatch(fam,colour,seed):
    rng=np.random.default_rng(seed)
    x,y=GRID_X,GRID_Y
    grain=rng.normal(size=x.shape).astype('f')
    haze=noise(x.shape,rng,1.35)
    soft=gaussian_filter(haze,3.1); soft/=soft.std()
    angle=np.deg2rad(ANGLE[fam]+rng.uniform(-1.3,1.3)); c,s=np.cos(angle),np.sin(angle)
    p=PITCH[fam]*rng.uniform(.97,1.04)
    u=(x*c-y*s)/p+50;v=(x*s+y*c)/(p*(1.14 if fam in ['linen','poplin'] else .98))+20
    u+=.12*np.sin(v*.119+np.sin(u*.045))+.05*np.sin(v*.55+2)+.023*soft
    v+=.11*np.sin(u*.141+.3*np.sin(v*.08))+.05*np.sin(u*.39)+.024*soft
    if fam=='seersucker':
        stripe=(np.sin(u*np.pi/3.7)+1)*.5
        v+=.43*stripe*np.sin(v*.53+u*.05)+.32*stripe*np.sin(v*.22+u*.11)
        u+=.22*stripe*np.sin(.44*v)
    i=np.floor(u).astype('i'); j=np.floor(v).astype('i'); a=u-i-.5;b=v-j-.5
    hw=np.maximum(0,np.cos(np.pi*a))**.67; hf=np.maximum(0,np.cos(np.pi*b))**.66
    medium=0.; add=0.; chroma=np.zeros((*x.shape,3),'f')
    variations={'crepe':.009,'poplin':.012,'satin':.006,'cord':.013,'birdseye':.015,'twill':.02}.get(fam,.032)
    if fam in ['twill','flannel','houndstooth','glen','pinstripe']:
        top=(i+j)%4<2
    elif fam=='herringbone':
        direction=(i//7)%2
        k = np.where(direction==0, i%7, 6-i%7)
        top=(k+j)%4<2
        medium = .068*np.cos(2*np.pi*(np.where(direction==0,u%7,6.99-u%7)+v)/4)+.045*(direction-.5)
    elif fam=='birdseye':
        d1=np.abs((i%6)-2.5);d2=np.abs((j%6)-2.5)
        top=(d1+d2<=2.5)^(i%2==0)
        d=np.hypot((u%6)-3,(v%6)-3)
        medium=.10*np.exp(-((d-.45)/.61)**2)-.042*np.exp(-((d-1.1)/.81)**2)
    elif fam=='hopsack':
        top=(i//2+j//2)%2==0
        medium=.04*np.cos(np.pi*(u+v)/2)
    elif fam=='satin':
        top=(i+2*j)%5!=0
    elif fam=='crepe':
        tile=rng.integers(0,2,size=(256,256)); top=tile[i%256,j%256]==0
        medium=.012*soft+.022*haze
    else:
        top=(i+j)%2==0
    warp=1/(1+np.exp(-8*(hw-hf+np.where(top,.46,-.46))))
    h=(hw+.22*top)*warp+(hf+.22*(~top))*(1-warp)
    hy,hx=np.gradient(h)
    spin = warp*np.sin(1.7*np.pi*v+9*a)+(1-warp)*np.cos(1.8*np.pi*u+8*b)
    relief=((h-.72)*.42+(.62*hy+.69*hx)*.89+spin*.040)*STRENGTH[fam]
    warpDye=rng.normal(0,1,512)[i%512]; weftDye=rng.normal(0,1,512)[j%512]
    dyemix= warp*warpDye+(1-warp)*weftDye
    if fam=='linen':
        variations=.077
        t1=noise(x.shape,rng,(6,.62));t2=noise(x.shape,rng,(.65,11))
        medium+=np.maximum(0,t1-1.05)*.048+np.maximum(0,t2-1.28)*.065
    elif fam=='flannel':
        medium+=.052*haze+.029*soft+.033*spin
        relief=gaussian_filter(relief,.50)
        variations=.054
    elif fam=='twill':
        medium+=.052*np.sin(2*np.pi*(u+v+.08)/4)
    elif fam=='hopsack':
        medium-=.082*((1-hw)*(1-hf))
    elif fam=='houndstooth':
        # Four light and four dark yarns on a two-over, two-under twill.
        wp=(i%8<4).astype(float);wt=(j%8<4).astype(float)
        two_tone=warp*wp+(1-warp)*wt
        medium+=(two_tone-.5)*.31
        add += np.maximum(0,two_tone-.28)*30
    elif fam=='glen':
        def stripes(a):
            n=a%32
            return np.where(n<16,(n%4<2)*.46, (n%8<4)*.69)-.29
        medium+=.46*(warp*stripes(i)+(1-warp)*stripes(j))
        over=(i%32==3)*warp+(j%32==3)*(1-warp)
        chroma[:,:,0]+=over*4.5;chroma[:,:,2]-=over*2.
        add+=np.maximum(0,medium)*25
    elif fam=='pinstripe':
        line=np.exp(-(((u+3.5)%10.5-5.25)/.23)**2)
        fuzzy=np.exp(-(((u+3.5)%10.5-5.25)/.49)**2)
        add+=line*(39.5+7*np.sin(v*3))+fuzzy*8.5
    elif fam=='cord':
        ridge=(.5+.5*np.cos((u+.08*np.sin(.22*v))*2*np.pi/3.6))**.55
        medium+=(ridge-.54)*.31+(.028*haze)*ridge
        medium-=.064*(np.cos(u*2*np.pi/3.6+.62)>.82)
        add+=(ridge-.4)*8.5
    elif fam=='seersucker':
        medium+=.048*stripe*np.sin(v*.59+u*.10)+.066*stripe*np.sin(v*.33+u*.11)
        add+=np.maximum(0,stripe-.48)*24
    elif fam=='satin':
        medium+=.038*np.sin((x/W+y/H*.42)*5.1)+.031*np.cos((x/W+y/H*.46)*9.4)
        add+=np.maximum(0,np.sin((x/W+y/H*.44)*6.3-.45))**3*10
    lighting=.036*(.5-x/W)+.025*(.5-y/H)+.017*np.sin(x/W*3.2+y/H*2.2+.3)
    detail=relief+medium+dyemix*variations+grain*.013+lighting
    base=rgb(colour)
    # The same dye appears slightly more luminous on the top of each round yarn.
    out=base*(1+detail[:,:,None])+np.maximum(0,detail[:,:,None])*17+chroma
    out+=np.asarray(add)[...,None]
    out=np.clip(out,0,255).astype('uint8')
    return Image.fromarray(out)

def button(material):
    size=400
    y,x=np.mgrid[0:size,0:size].astype(float)
    x=(x-size*.5)/(size*.463);y=(y-size*.5)/(size*.463)
    z=np.sqrt(x*x+y*y); t=np.arctan2(y,x)
    rng=np.random.default_rng(crc32(material.encode()))
    def bump(mu,w,h): return h*np.exp(-((z-mu)/w)**2)
    elev=.18*np.sqrt(np.maximum(0,1-z*z))-.15*np.exp(-(z/.70)**5)+bump(.83,.095,.10)-bump(.975,.02,.023)
    elev+=bump(.695,.012,.016)+bump(.91,.015,.009)
    holepoints=[]
    for a in [-.19,.19]:
        for b in [-.19,.19]:
            d=np.hypot(x-a,y-b);holepoints.append(d)
            elev-=.17*np.exp(-(d/.097)**4);elev+=.019*np.exp(-((d-.11)/.024)**2)
    hy,hx=np.gradient(elev,2/size,2/size)
    L=(-.34,-.51,.790); nx,ny,nz=-hx,-hy,np.ones_like(hx)
    length=np.sqrt(nx**2+ny**2+1);nx/=length;ny/=length;nz/=length
    ndotl=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0.,1.)
    nzv=np.clip(nx*(-.18)+ny*(-.31)+nz*.93,0.,1.)
    rand=noise(z.shape,rng,0);mid=noise(z.shape,rng,3); coarse=noise(z.shape,rng,10)
    if material=='horn':
        wave=x*9+y*5+2.4*np.sin(y*3.3+x+.45*np.sin(x*4))+1.6*np.sin(x*4-y)+.48*coarse
        mar=np.sin(wave)+.52*np.sin(wave*2.4+y)+.20*np.sin(wave*5+mid*.12)
        f=.47+.34*np.tanh(mar*.96+.1)+.10*coarse+.05*np.sin(wave*4.5)+.03*mid
        dark=np.array([52,36,26]);pale=np.array([141,91,52]);col=dark+(pale-dark)*f[...,None]
        spec=41; metalness=0
    elif material=='corozo':
        wave=x*9+y*11+np.sin(y*7+x*3)*1.7+.22*coarse
        f=.5+.26*np.sin(wave)+mid*.074+.045*np.sin(wave*4)
        dark=np.array([49,39,32]);pale=np.array([112,76,52]);col=dark+(pale-dark)*f[...,None]
        spec=29;metalness=0
    elif material=='shell':
        wave=x*5-y*6+2*np.sin(x*3-y*3)+.31*coarse
        col=np.stack([207+18*np.sin(wave)+8*np.sin(wave*1.75+2),198+15*np.sin(wave+.8)+4*np.cos(wave*2),181+21*np.sin(wave+2)+8*np.cos(wave*1.75)],axis=-1)
        spec=48;metalness=0
    else:
        # Radial machining and anisotropic reflections on aged brass.
        envi=.48+.26*np.cos(t+2.25)+.18*np.cos(2*t-1.3)+.1*np.sin(4*t+.3)
        col=np.array([127,99,56])+(envi[...,None]-.45)*np.array([53,50,39])+coarse[...,None]*2
        spec=78;metalness=1
    machining=np.sin(z*(580 if material=='metal' else 480)+.1*mid)*((.85 if material=='metal' else .35)+.57*(z>.7))
    out=col*(.57+.61*ndotl[...,None])+spec*(nzv[...,None]**(26 if metalness else 31))
    out+=(rand*1.65+machining)[...,None]
    for d in holepoints:
        deep=np.clip((.079-d)/.025,0,1)
        out=out*(1-.92*deep[...,None])+np.array([17.,13.,12.])*deep[...,None]
    alpha=np.clip((.996-z)*size*.45,0,1)
    arr=np.dstack((np.clip(out,0,255),255*alpha)).astype('uint8')
    return Image.fromarray(arr).resize((306,306),Image.Resampling.LANCZOS)

def lining():
    w,h=620,430;y,x=np.mgrid[0:h,0:w].astype('f');xx=x/w; yy=y/h
    # Silk folds radiate from the seam. Lit crests and their long adjacent shadows
    # remain continuous when tinted in the browser.
    q=xx+.25*yy+.16*yy*yy
    heights=.28*np.sin(q*6.1+.74*yy)+.26*np.exp(-((q-.60)/(.11+.06*yy))**2)-.19*np.exp(-((q-.72)/(.075+.02*yy))**2)+.16*np.exp(-((q-1.14)/(.09+.08*yy))**2)-.13*np.exp(-((q-1.03)/(.10+.06*yy))**2)
    normals=np.gradient(heights,axis=1)*w
    diffuse=np.tanh(normals*.62)
    line=normals*.34+.27
    luster=np.exp(-(line/.38)**2)
    rng=np.random.default_rng(8772)
    yarn=.7*np.sin((x*.53+y*1.82))+noise(x.shape,rng,.35)*.85
    out=132-38*diffuse+43*luster+yarn
    return Image.fromarray(np.clip(out,0,255).astype('uint8'))

if __name__=='__main__':
    A.mkdir(exist_ok=True);write_data()
    for family in FAMILIES:
        fam=family[0]
        for key in family[-1].split():
            id=f'{fam}-{key}'
            im=swatch(fam,PALETTE[key][1],crc32(id.encode()))
            im.save(A/(id+'.webp'),'WEBP',quality=74,method=4)
    for material in ['horn','corozo','shell','metal']:
        button(material).save(A/('button-'+material+'.webp'),'WEBP',quality=86,method=5)
    lining().save(A/'silk-relief.webp','WEBP',quality=85,method=4)
