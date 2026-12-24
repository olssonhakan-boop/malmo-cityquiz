from lera import *
OX,OZ,OY=.074,.035,-.150
def skalle(P,u=0): return ihop(ell(P,(0,.012,.03),(.186+u,.194+u,.226+u)),ell(P,(0,-.012,-.085),(.146+u,.160+u,.142+u)),.09)
def huvud(M,hud,iris=(.32,.19,.1),leende=1.0,blick=(0,0),nasa=1.0,bryn=(.1,.06,.05),brynb=.0085,kind=.0,kinn=0,lapp=None,tander=True,oppen=1.0,brynz=0):
    hud=np.array(hud);lapp=np.array(lapp if lapp is not None else hud*np.array([.86,.6,.58]))
    w=.066*leende
    def munf(P):
        x=P[...,0]/w;X=np.clip(np.abs(x),0,1.3)
        top=-.108+.020*X**2;bot=-.108-.038*oppen*(1-X**2)+.018*X**2-.002
        return np.maximum(np.maximum(P[...,2]-top,bot-P[...,2]),(np.abs(x)-1)*w)
    def f(P):
        d=ell(P,(0,.012,.03),(.186,.194,.226));d=ihop(d,ell(P,(0,-.012,-.085),(.146+kinn,.160,.142)),.09)
        for s in(-1,1):
            d=ihop(d,ell(P,(s*.092,-.120,-.050),(.062,.055,.048)),.05)          # kind
            d=bort(d,ell(P,(s*OX,-.225,OZ+.006),(.050,.036,.036)),.03)           # ögonhåla
            e=ell(P,(s*.190,.02,-.01),(.022,.040,.056),(0,0,s*.35));e=bort(e,ell(P,(s*.212,.004,-.004),(.014,.022,.034),(0,0,s*.35)),.01);d=ihop(d,e,.012)
        d=ihop(d,kap(P,(0,-.185,.045),(0,-.212,-.018),.015,.022*nasa),.03)
        d=ihop(d,ell(P,(0,-.222,-.030),(.030*nasa,.030*nasa,.025*nasa)),.012)
        for s in(-1,1):
            d=ihop(d,ell(P,(s*.024*nasa,-.206,-.036),(.017*nasa,.020*nasa,.015*nasa)),.010)
            d=bort(d,ell(P,(s*.013*nasa,-.219,-.056),(.0075,.011,.008)),.006)
        d=ihop(d,ell(P,(0,-.150,-.168),(.050,.038,.032)),.04)                    # haka
        d=ihop(d,ell(P,(0,-.172,-.152),(.040,.016,.012)),.02)                    # underläpp
        for s in(-1,1):
            c=(s*OX,OY,OZ);k=ell(P,c,(.0455,)*3)
            x=(P[...,0]-c[0])/.0375;z=(P[...,2]-c[2]);z=np.where(z>0,z/.0225,z/.0200)
            hal=np.maximum((np.sqrt(x*x+z*z)-1)*.026,P[...,1]-(OY-.004))
            d=ihop(d,k,.010);d=bort(d,hal,.005);d=np.maximum(d,-ell(P,c,(.0392,)*3))
        m=np.maximum(munf(P),P[...,1]+.128);d=bort(d,m,.009)
        return ihop(d,kap(P,(0,.03,-.10),(0,.035,-.33),.082,.088),.03)
    def farg(v):
        c=np.repeat(hud[None],len(v),0).astype(float)
        mu=munf(v);y=v[:,1]
        l=np.exp(-(np.maximum(mu,0)/.0085)**2)*(y<-.10)*(mu>-.003);c=c*(1-l[:,None]*.8)+lapp*l[:,None]*.8
        inne=((mu<.0015)&(y<-.05)&(y>-.172));c[inne]=(.42,.10,.11)
        for s in(-1,1):
            g=np.exp(-(((v[:,0]-s*.108)/.045)**2+((v[:,2]+.045)/.036)**2))*(y<-.05)*(.32+kind);c[:,0]*=1+.10*g;c[:,1]*=1-.30*g;c[:,2]*=1-.28*g
            r=np.linalg.norm(v-np.array([s*OX,OY,OZ]),axis=1);z=v[:,2]-OZ;k=np.exp(-((r-.043)/.0045)**2)*np.clip(z/.012,0,1)*(y<-.165);c*=(1-.72*k)[:,None]
        g=np.exp(-((v[:,0]/.03)**2+((v[:,2]+.032)/.026)**2))*(y<-.19)*.5;c[:,1]*=1-.2*g;c[:,2]*=1-.22*g
        return np.clip(c,0,1)
    hm=mat('hud',vert=True,ra=.48,sss=.22,korn=.10,skala=300,glans=.4)
    nat('huvud',f,(-.24,-.27,-.36),(.24,.24,.27),.0038,hm,farg,M)
    om=ogonmat(iris)
    for s in(-1,1): kula('oga',(s*OX,OY,OZ),.039,om,M,Matrix.Rotation(blick[0]-s*.03,4,'Z')@Matrix.Rotation(blick[1],4,'X'))
    if tander:
        tf=lambda P:np.maximum(np.maximum(munf(P)-.004,(-.108+.020*np.clip(np.abs(P[...,0]/w),0,1.3)**2-.0135)-P[...,2]),np.abs(P[...,1]-(-.158+1.6*P[...,0]**2+.0))-.006)
        nat('tander',lambda P:tf(P)-.0015,(-.09,-.19,-.17),(.09,-.12,-.07),.002,mat('tand',(.95,.92,.86),ra=.2,korn=0,glans=.5),None,M)
    kula('tunga',(0,-.132,-.158),(.036*leende,.032,.017),mat('tunga',(.74,.30,.29),ra=.35,sss=.2),M)
    bm=mat('bryn',bryn,ra=.8,korn=.4,skala=220)
    def bf(P):
        d=None
        for s in(-1,1):
            T=np.linspace(0,1,12);p=[(s*(.040+.074*t),-.1975+.040*t**1.7,OZ+.076+.013*math.sin(math.pi*min(t*1.05,1))-.005*t+brynz) for t in T]
            e=linje(P,p,[brynb*(.8+.5*math.sin(math.pi*min(t+.12,1))) for t in T],.004);d=e if d is None else np.minimum(d,e)
        return d
    nat('bryn',bf,(-.14,-.22,.04),(.14,-.12,.14),.003,bm,None,M)
