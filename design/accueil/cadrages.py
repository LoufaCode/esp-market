import cv2,numpy as np

a=cv2.imread('accueil.jpg');H,W=a.shape[:2]

# dÃ©faut gris entre les jambes de Jaay

m=np.zeros((H,W),np.uint8);g=a.astype(int);z=(slice(835,925),slice(1262,1318))

hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV)[z];m[z]=((hsv[...,1]<70)&(hsv[...,2]>25)&(hsv[...,2]<150)).astype(np.uint8)*255

cv2.imwrite('blob.png',np.hstack([cv2.resize(a[800:1000,1200:1400],None,fx=4,fy=4),cv2.resize(cv2.cvtColor(m,cv2.COLOR_GRAY2BGR)[800:1000,1200:1400],None,fx=4,fy=4)]))

# lÃ©ger adoucissement du grain en trame, contours gardÃ©s

m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),np.ones((3,3),np.uint8));f=a.copy()
for y,x in zip(*np.where(m)): f[y,x]=a[928+(y-835)*55//90,min(1302,max(1280,x))]
s=cv2.GaussianBlur(m,(0,0),.8)[...,None]/255;a=(a*(1-s)+f*s).astype(np.uint8);cv2.imwrite('blob.png',a[750:1050,1130:1450])
a=cv2.fastNlMeansDenoisingColored(a,None,2,2,5,15)

np.save('base.npy',a)

def ciel(b,n):

    top=cv2.GaussianBlur(b[:16].mean(0,keepdims=True).astype(np.float32),(601,1),0,borderType=cv2.BORDER_REPLICATE)

    d=np.clip((a[:16,:600].mean((0,1))-a[60:76,:600].mean((0,1)))/60,-.3,0)[None,None];k=np.arange(n,0,-1,dtype=np.float32)[:,None,None];k=n*.8*(1-np.exp(-k/(n*.8)))

    s=top+d*k+np.random.default_rng(1).normal(0,.8,(n,b.shape[1],3));r=np.linspace(0,1,24)[:,None,None]

    o=np.vstack([s,b.astype(np.float32)]);o[n:n+24]=(top+0*r)*(1-r)+b[:24]*r;return np.clip(o,0,255).astype(np.uint8)

# PC : le cÃ´tÃ© gauche s'Ã©tire en douceur, les personnages ne bougent pas

E=440;L=790;S=L+E;D=300.

# vitesse 1 au bord des personnages, puis constante : l'étirement ne se voit pas

x=np.arange(W+E,dtype=np.float32);s=np.clip(S-x,0,None)

q=E/(S-D/2);dep=np.where(s<D,s-q*s*s/(2*D),s-q*D/2-q*(s-D))

src=np.where(x<S,L-dep,x-E).astype(np.float32)

mx=np.repeat(src[None],H,0);my=np.repeat(np.arange(H,dtype=np.float32)[:,None],W+E,1)

pc=ciel(cv2.remap(a,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),110);cv2.imwrite('pc.png',pc)

tel=ciel(a[:,790:1830],470);cv2.imwrite('tel.png',tel);print(pc.shape,tel.shape,src[0],src[-1])

