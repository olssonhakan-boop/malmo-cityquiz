from huvud import *
rng=np.random.default_rng(7)
def T(x=0,y=0,z=0,rz=0,rx=0,ry=0,s=1): return Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')@Matrix.Scale(s,4)
HZ=1.43
def ram(w,d,n):
    "hand: x=fingrarnas riktning, z=handflatans normal"
    x=Vector(d).normalized();z=Vector(n);z=(z-x*z.dot(x)).normalized();y=z.cross(x);M=Matrix((x,y,z)).transposed().to_4x4();M.translation=Vector(w);return M
def hand(M,hud,grepp=.8,tumme=1,pek=False):
    def f(P):
        d=ell(P,(.055,0,0),(.055,.044,.024));d=ihop(d,kap(P,(-.032,0,0),(.03,0,0),.027,.031),.03)
        for i in range(4):
            y=-.033+.022*i;g=0 if(pek and i==(3 if tumme>0 else 0)) else grepp;l=.036-.003*abs(i-1.5)
            a=np.array((.092,y,0));p=[a];v=0
            for k in range(3): v+=g*.85;p.append(p[-1]+np.array((math.cos(v),0,math.sin(v)))*l*(1-.12*k))
            d=ihop(d,linje(P,p,[.0125,.0120,.0112,.0100],.004),.008)
        t=tumme;d=ihop(d,linje(P,[(.03,t*.035,.004),(.062,t*.062,.018),(.088,t*.060,.038*grepp+.01)],[.016,.0135,.011],.006),.014);return d
    h=np.array(hud);nat('hand',f,(-.09,-.09,-.05),(.21,.09,.13),.0032,mat('hudh',vert=True,ra=.5,sss=.2,korn=.1,skala=300),lambda v:np.repeat(h[None],len(v),0),M)
def kropp(M,f,lo,hi,m,farg=None,res=.007,namn='kropp'): return nat(namn,f,lo,hi,res,m,farg,M)
def armar(P,arm,r=(.074,.062,.050)):
    d=None
    for a in arm: e=linje(P,a,r,.03);d=e if d is None else np.minimum(d,e)
    return d
def ben(M,farg,sko,hz=.66,sular=(.92,.90,.86),bredd=.092,lagg=0):
    def f(P):
        d=ell(P,(0,0,hz),(.175,.125,.13))
        for s in(-1,1): d=ihop(d,linje(P,[(s*.085,0,hz-.03),(s*bredd,-.012,.36),(s*(bredd+.004),.004,.085)],[.098,.080,.070],.02),.03)
        w=.004*np.sin(P[...,2]*75+4*P[...,0])*np.exp(-((P[...,2]-.13)/.07)**2);return np.maximum(d+w,.062-P[...,2])
    kropp(M,f,(-.24,-.17,.04),(.24,.17,.84),mat('byxa',farg,ra=.9,korn=.35,skala=330,glans=.1))
    skor(M,sko,sular,bredd)
def skor(M,sko,sular,bredd=.092):
    for s in(-1,1):
        X=s*(bredd+.012)
        kropp(M,lambda P:np.maximum(ihop(ell(P,(X,-.075,.030),(.056,.115,.058)),ell(P,(X,.012,.055),(.050,.062,.062)),.03),.018-P[...,2]),(X-.08,-.21,0),(X+.08,.09,.13),mat('sko',sko,ra=.5,korn=.12,glans=.4),res=.005)
        kropp(M,lambda P:np.maximum(np.maximum(ihop(ell(P,(X,-.075,.03),(.060,.120,.07)),ell(P,(X,.012,.03),(.054,.066,.07)),.03),P[...,2]-.020),-P[...,2]),(X-.08,-.21,-.005),(X+.08,.09,.04),mat('sula',sular,ra=.7),res=.005)
def telefon(M):
    kropp(M,lambda P:lada(P,(0,0,0),(.082,.041,.0055),.005),(-.09,-.05,-.012),(.09,.05,.012),mat('tel',(.10,.12,.15),ra=.25,korn=0,glans=.6),res=.0028)
    m=bpy.data.materials.new('sk');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.02,.05,.08,1);b.inputs['Emission Color'].default_value=(.35,.65,.85,1);b.inputs['Emission Strength'].default_value=.7
    kropp(M,lambda P:lada(P,(0,0,.0052),(.076,.036,.001),.001),(-.09,-.05,0),(.09,.05,.01),m,res=.002)

def kvinna(M):
    hud=(.62,.42,.31);H=M@T(0,-.01,HZ,rz=-.22,rx=.06)
    huvud(H,hud,bryn=(.14,.08,.06),brynb=.0072,nasa=.95,blick=(-.12,-.08),kind=.25,lapp=(.72,.30,.28),leende=1.02)
    pts=[];n=430
    for i in range(n):
        z=1-2*(i+.5)/n;r=math.sqrt(1-z*z);a=i*2.39996;p=np.array((r*math.cos(a)*.212,r*math.sin(a)*.215+.022,z*.235+.045))
        if p[1]<-.045 and p[2]<.176-abs(p[0])*.30: continue
        if p[2]<-.16: continue
        pts.append((p*(1+rng.uniform(-.03,.07)),rng.uniform(.036,.050)))
    def har(P):
        d=ell(P,(0,.045,.05),(.205,.19,.215))
        for p,r in pts:
            q=P-p.astype(np.float32);e=np.linalg.norm(q,axis=-1)-r;d=ihop(d,e,.010)
        return d+.0022*np.sin(P[...,2]*210+30*P[...,0])
    def hf(v): return np.repeat(np.array([[.21,.125,.095]]),len(v),0)*(1+.25*np.sin(v[:,2:3]*210+30*v[:,0:1]))
    nat('har',har,(-.31,-.28,-.27),(.31,.32,.37),.0055,mat('har',vert=True,ra=.6,korn=.3,skala=160,glans=.3),hf,H)
    for s in(-1,1): kula('orh',(s*.196,-.03,-.085),.014,mat('guld',(.93,.72,.32),ra=.25,metall=1,korn=0),H)
    # klänning
    arm=[[(-.165,0,1.075),(-.285,-.07,.885),(-.235,-.27,.985)],[(.165,0,1.075),(.27,-.02,.86),(.16,-.165,.985)]]
    def f(P):
        t=np.clip((.86-P[...,2])/.50,0,1);R=.150+.135*t**1.1;a=np.arctan2(P[...,1],P[...,0]);veck=.010*t*np.sin(a*11)
        r=np.sqrt((P[...,0])**2+(P[...,1]/.80)**2);kj=np.maximum(np.maximum((r-R-veck)*.8,P[...,2]-.90),.36-P[...,2])
        d=ihop(kj,ell(P,(0,0,.985),(.178,.128,.175)),.06);d=ihop(d,armar(P,arm,(.066,.056,.047)),.03);return np.maximum(d,-kap(P,(0,-.03,1.10),(0,-.08,1.3),.075,.10))
    blad=[(rng.uniform(-.33,.33),rng.uniform(.38,1.14),rng.uniform(0,3.1)) for _ in range(105)]
    def g(v):
        c=np.repeat(np.array([[.27,.43,.55]]),len(v),0)
        for x,z,a in blad:
            dx=v[:,0]-x;dz=v[:,2]-z;u=dx*math.cos(a)+dz*math.sin(a);w=-dx*math.sin(a)+dz*math.cos(a);h=(u/.027)**2+(w/.0115)**2;k=np.clip((1.15-h)/.45,0,1)[:,None]*(v[:,1:2]*v[:,1:2]<9);c=c*(1-k)+np.array([[.88,.80,.66]])*k
        return c
    kropp(M,f,(-.38,-.36,.33),(.38,.27,1.2),mat('klanning',vert=True,ra=.9,korn=.3,skala=330,glans=.1),g,res=.0055)
    hb=mat('hudb',hud,ra=.5,sss=.2)
    kropp(M,lambda P:np.minimum(*[linje(P,[(s*.075,0,.48),(s*.078,-.008,.27),(s*.080,.008,.06)],[.062,.052,.038],.02) for s in(-1,1)]),(-.15,-.08,.02),(.15,.08,.5),hb);skor(M,(.68,.33,.28),(.93,.88,.8),.070)
    hand(M@ram((-.235,-.27,.985),(.25,-.55,.8),(.5,.75,.4)),hud,.75,1);telefon(M@ram((-.180,-.325,1.095),(.15,-.30,.95),(.5,.85,.25)))
    hand(M@ram((.16,-.165,.985),(-.45,-.15,.85),(-.3,.95,.0)),hud,1.0,-1)
    lb=mat('lader',(.55,.33,.20),ra=.55,korn=.2)
    kropp(M,lambda P:ihop(lada(P,(.02,.205,.93),(.155,.075,.20),.07),lada(P,(.02,.275,.86),(.11,.04,.10),.04),.01),(-.18,.1,.7),(.21,.34,1.16),lb)
    def rem(P):
        x=np.abs(P[...,0]);k=ihop(ell(P,(0,0,.985),(.178,.128,.175)),np.sqrt(P[...,0]**2+(P[...,1]/.80)**2)-(.150+.135*np.clip((.86-P[...,2])/.5,0,1)**1.1),.06)
        return np.maximum(np.maximum(np.abs(k-.006)-.009,np.abs(x-(.098+.10*np.clip(1.0-P[...,2],0,.3)))-.021),.80-P[...,2])
    kropp(M,rem,(-.2,-.2,.78),(.2,.2,1.2),lb,res=.005)

def man(M):
    hud=(.50,.32,.24);H=M@T(0,-.01,HZ+.005,rz=.38,rx=-.05)
    huvud(H,hud,bryn=(.07,.045,.04),brynb=.0098,nasa=1.1,blick=(.16,.02),leende=1.06,lapp=(.50,.25,.22))
    def har(P):
        d=skalle(P,.022);d=ihop(d,ell(P,(.03,-.05,.215),(.150,.150,.062)),.05)
        an=np.minimum(ell(P,(0,-.26,-.030),(.185,.215,.208)),lada(P,(0,-.05,-.30),(.4,.40,.235),.03));an=np.minimum(an,lada(P,(0,-.22,-.05),(.4,.20,.10),.03))
        return bort(d,an,.02)+.0016*np.sin(P[...,0]*330)*np.sin(P[...,1]*330)*np.sin(P[...,2]*330)
    nat('har',har,(-.24,-.26,-.25),(.24,.27,.33),.0045,mat('har2',(.115,.085,.075),ra=.75,korn=.6,skala=150,glans=.3),None,H)
    arm=[[(-.195,0,1.09),(-.275,.02,.86),(-.215,-.10,.70)],[(.195,0,1.09),(.335,-.09,.93),(.345,-.20,1.13)]]
    def f(P):
        d=ell(P,(0,0,.98),(.215,.140,.20));d=ihop(d,ell(P,(0,0,.76),(.195,.142,.20)),.09);d=np.maximum(d,.625-P[...,2]);d=ihop(d,armar(P,arm,(.080,.068,.056)),.03)
        d=np.maximum(d,-kap(P,(0,-.04,1.14),(0,-.10,1.32),.07,.10));d=np.maximum(d,-(np.maximum(np.abs(P[...,0])-.0025,P[...,1]+.10)-.0))if 0 else d
        return d+.003*np.sin(P[...,2]*60+9*P[...,0])*np.exp(-((P[...,2]-.72)/.09)**2)
    sm=mat('skjorta',(.56,.57,.34),ra=.9,korn=.35,skala=330,glans=.1);kropp(M,f,(-.38,-.36,.6),(.52,.2,1.2),sm,res=.0055)
    kr=mat('krage',(.61,.62,.39),ra=.9,korn=.3,skala=330,glans=.1)
    def kf(P):
        z=(P[...,2]-1.105)/.075;R=.128-.026*z;d=np.abs(np.sqrt(P[...,0]**2+(P[...,1]-.012)**2)-R)-.0085;fr=np.clip((-P[...,1]-.03)/.09,0,1)
        d=np.maximum(np.maximum(d,P[...,2]-1.185),(1.115-.060*fr*np.clip(1-np.abs(np.abs(P[...,0])-.058)/.060,0,1))-P[...,2]);v=np.maximum(np.abs(P[...,0])-(.006+.62*np.clip(P[...,2]-1.095,0,1)),P[...,1]);return bort(d,v,.004)*.9
    kropp(M,kf,(-.17,-.17,1.0),(.17,.17,1.21),kr,res=.0035)
    ys=np.linspace(-.25,0,400,dtype=np.float32);knm=mat('knapp',(.40,.39,.22),ra=.3,korn=0)
    for z in(1.02,.94,.86,.78,.70):
        q=f(np.stack([ys*0,ys,ys*0+z],-1));kula('kn',(0,float(ys[np.argmax(q<0)])-.001,z),(.011,.006,.011),knm,M)
    ben(M,(.25,.26,.30),(.16,.14,.14))
    hand(M@ram((-.215,-.10,.70),(.35,-.55,-.65),(.8,.5,.1)),hud,.35,1);hand(M@ram((.345,-.20,1.13),(.12,-.10,.95),(-.55,-.75,.0)),hud,1.55,-1,pek=True)

def farbror(M):
    hud=(.88,.64,.50);H=M@T(0,-.01,HZ,rz=-.34,rx=.05)
    vit=(.93,.91,.88);huvud(H,hud,iris=(.28,.42,.48),bryn=vit,brynb=.0105,nasa=1.25,kind=.05,kinn=.006,leende=.98,brynz=-.010,blick=(-.02,0),lapp=(.72,.36,.32))
    vm=mat('skagg',vit,ra=.85,korn=.55,skala=110,glans=.15)
    w=.066*.98
    def sk(P):
        d=skalle(P,.017);d=ihop(d,ell(P,(0,-.120,-.185),(.092,.080,.072)),.04)
        lin_=-.078+1.5*np.clip(np.abs(P[...,0])-.095,0,1);d=np.maximum(d,P[...,2]-lin_);d=np.maximum(d,P[...,1]+.005)
        x=P[...,0]/w;X=np.clip(np.abs(x),0,1.4);m=np.maximum(np.maximum(P[...,2]-(-.100+.02*X**2),(-.155+.024*X**2)-P[...,2]),(np.abs(x)-1.06)*w);d=bort(d,np.maximum(m,P[...,1]+.09),.008)
        for s in(-1,1): d=ihop(d,linje(P,[(s*.006,-.205,-.074),(s*.045,-.200,-.080),(s*.086,-.168,-.098)],[.020,.021,.010],.01),.012)
        d=bort(d,ell(P,(0,-.235,-.028),(.044,.05,.036)),.008)
        return d+.0022*np.sin(P[...,0]*150+40*P[...,2])*np.sin(P[...,2]*90)
    nat('skagg',sk,(-.25,-.26,-.30),(.25,.06,.10),.0045,vm,None,H)
    nat('nackhar',lambda P:np.maximum(np.maximum(skalle(P,.022),-.02-P[...,1]),np.abs(P[...,2]-.02)-.12),(-.24,-.04,-.12),(.24,.27,.15),.005,vm,None,H)
    # keps
    km=mat('keps',(.62,.43,.28),ra=.9,korn=.5,skala=230,glans=.1)
    def kp(P):
        d=ell(P,(0,.02,.150),(.225,.238,.105),(.10,0,0));d=np.maximum(d,.098-.10*P[...,1]-P[...,2]);d=ihop(d,ell(P,(0,-.075,.165),(.175,.160,.060),(.32,0,0)),.05)
        b=np.maximum(np.abs(ell(P,(0,-.135,.118),(.178,.185,.066),(.24,0,0)))-.0085,.108-P[...,2]+.25*(P[...,1]+.13));return ihop(d,b,.008)
    nat('keps',kp,(-.27,-.33,.05),(.27,.29,.30),.0045,km,None,H);kula('kk',(0,.03,.258),.014,km,H)
    # glasögon
    gm=mat('bage',(.12,.075,.06),ra=.25,korn=0,glans=.6)
    def gl(P):
        d=None
        for s in(-1,1):
            x=np.abs(P[...,0]-s*.077)/.056;z=np.abs(P[...,2]-.030)/.047;r=((x**2.8+z**2.8+1e-9)**(1/2.8)-1)*.050;yy=P[...,1]+.222-.35*np.abs(P[...,0])**1.5;e=np.sqrt(r*r+yy*yy)-.0072;d=e if d is None else np.minimum(d,e)
            d=np.minimum(d,linje(P,[(s*.130,-.202,.040),(s*.176,-.10,.040),(s*.192,.0,.032)],[.006]*3,.003))
        return np.minimum(d,linje(P,[(-.024,-.222,.036),(0,-.226,.043),(.024,-.222,.036)],[.0065]*3,.003))
    nat('glas',gl,(-.22,-.25,-.04),(.22,.05,.10),.0028,gm,None,H)
    arm=[[(-.205,0,1.08),(-.300,-.07,.86),(-.205,-.285,.885)],[(.205,0,1.08),(.300,-.07,.86),(.205,-.285,.885)]]
    def jf(P):
        d=ell(P,(0,0,.97),(.222,.150,.20));d=ihop(d,ell(P,(0,0,.74),(.215,.160,.24)),.09);d=np.maximum(d,.56-P[...,2])
        g=np.maximum(np.abs(P[...,0])-(.012+.095*np.clip((P[...,2]-.70)/.36,0,1.2)),P[...,1]+.02);d=bort(d,g,.012);d=ihop(d,armar(P,arm,(.082,.070,.058)),.02);return np.maximum(d,-kap(P,(0,-.03,1.14),(0,-.08,1.32),.08,.11))
    jm=mat('kavaj',(.62,.33,.25),ra=.9,korn=.4,skala=330,glans=.1);kropp(M,jf,(-.40,-.32,.53),(.40,.2,1.2),jm,res=.0055)
    for s in(-1,1): kropp(M,lambda P:lada(P,(s*.098,-.150,1.00),(.030,.009,.105),.008,(.12,s*.30,s*.35)),(-.24,-.22,.86),(.24,-.05,1.15),mat('slag',(.56,.29,.22),ra=.9,korn=.4,skala=330,glans=.1),res=.0045)
    kropp(M,lambda P:np.maximum(ihop(ell(P,(0,0,.95),(.190,.136,.22)),ell(P,(0,0,.74),(.185,.142,.20)),.08),.60-P[...,2]),(-.21,-.16,.58),(.21,.16,1.18),mat('troja',(.86,.79,.62),ra=.95,korn=.6,skala=150,glans=.1),res=.006)
    sk2=mat('vitskj',(.95,.94,.92),ra=.8,korn=.2)
    def kf(P):
        z=(P[...,2]-1.105)/.075;R=.128-.026*z;d=np.abs(np.sqrt(P[...,0]**2+(P[...,1]-.012)**2)-R)-.0085;fr=np.clip((-P[...,1]-.03)/.09,0,1)
        d=np.maximum(np.maximum(d,P[...,2]-1.185),(1.115-.060*fr*np.clip(1-np.abs(np.abs(P[...,0])-.058)/.060,0,1))-P[...,2]);v=np.maximum(np.abs(P[...,0])-(.006+.62*np.clip(P[...,2]-1.095,0,1)),P[...,1]);return bort(d,v,.004)*.9
    kropp(M,kf,(-.17,-.17,1.0),(.17,.17,1.21),sk2,res=.0035)
    ben(M,(.33,.38,.46),(.38,.24,.16),sular=(.25,.17,.12))
    hand(M@ram((-.205,-.285,.885),(.25,-.9,.30),(.95,.25,.1)),hud,1.25,1);hand(M@ram((.205,-.285,.885),(-.25,-.9,.30),(-.95,.25,.1)),hud,1.25,-1)
    # tidning
    R=M@T(0,-.345,.93,rx=-.45)
    def tb(v):
        c=np.repeat(np.array([[.90,.885,.85]]),len(v),0);x=v[:,0];z=v[:,2]
        for a,b,c0,c1 in((-.165,-.03,.055,.125),(-.165,-.10,-.10,-.02),(.03,.09,-.03,.045),(.105,.165,-.03,.045)): c[(x>a)&(x<b)&(z>c0)&(z<c1)]=(.52,.55,.58)
        rad=(np.mod(z,.017)<.0075);te=((x>.03)&(x<.165)&(z>.06)&(z<.098))|((x>-.09)&(x<-.02)&(z>-.11)&(z<.04))|((x>.03)&(x<.165)&(z>-.125)&(z<-.045))|((x>-.165)&(x<-.105)&(z<.045)&(z>-.01));c[rad&te]=(.45,.45,.46);c[(z>.107)&(z<.127)&(x>.03)&(x<.165)]=(.25,.25,.28);return c
    kropp(R,lambda P:lada(P-np.stack([0*P[...,0],.07*np.abs(P[...,0])**1.2*-1+.0*P[...,0],0*P[...,0]],-1),(0,0,0),(.165,.0045,.145),.004),(-.2,-.05,-.16),(.2,.03,.16),mat('tidning',vert=True,ra=.85,korn=.1),tb,res=.0032)

def tjej(M):
    hud=(.90,.67,.53);H=M@T(0,-.01,HZ-.03,rz=-.50,rx=.03)
    huvud(H,hud,iris=(.30,.40,.25),bryn=(.30,.18,.12),brynb=.0068,nasa=.9,kind=.5,blick=(-.05,0),leende=1.0,lapp=(.82,.38,.36))
    def har(P):
        a=np.arctan2(P[...,0],-P[...,1]+.03);d=skalle(P,.030)
        b=ihop(ell(P,(0,.075,-.09),(.205,.135,.25)),ell(P,(0,.085,-.27),(.175,.105,.15)),.05);d=ihop(d,b,.05)
        an=ell(P,(-.035,-.27,-.075),(.185,.215,.240),(0,-.35,0));an=np.minimum(an,lada(P,(0,-.23,-.25),(.4,.215,.20),.05));d=bort(d,an,.022)
        return d+.0030*np.sin(a*34+7*P[...,2]*4)+.0016*np.sin(a*61)
    nat('har',har,(-.26,-.27,-.44),(.26,.27,.32),.005,mat('har3',(.43,.255,.165),ra=.42,korn=.15,skala=120,glans=.45),None,H)
    v=mat('horl',(.96,.96,.95),ra=.25,korn=0,glans=.5)
    arm=[[(-.170,0,1.055),(-.275,-.06,.85),(-.175,-.235,.935)],[(.170,0,1.055),(.255,.03,.85),(.205,-.07,.69)]]
    def f(P):
        d=ell(P,(0,0,.95),(.188,.135,.19));d=ihop(d,ell(P,(0,0,.74),(.180,.140,.18)),.08);d=np.maximum(d,.60-P[...,2]);d=ihop(d,armar(P,arm,(.078,.068,.056)),.03);d=ihop(d,np.sqrt((np.sqrt(P[...,0]**2+(P[...,1]*1.05)**2)-.092)**2+(P[...,2]-1.115)**2)-.030,.02)
        return d
    kropp(M,f,(-.37,-.32,.57),(.36,.2,1.18),mat('troj',(.86,.70,.42),ra=.95,korn=.55,skala=170,glans=.1),res=.0055)
    kropp(M,lambda P:np.minimum(linje(P,[(-.10,-.115,1.17),(-.075,-.150,1.05),(-.012,-.150,.92)],[.0055]*3,.004),linje(P,[(.12,-.095,1.17),(.085,-.148,1.05),(-.008,-.150,.92),(.05,-.158,.78),(.12,-.12,.66)],[.0055]*5,.004)),(-.14,-.2,.6),(.16,-.06,1.2),v,res=.0035)
    ben(M,(.30,.37,.48),(.95,.94,.92),sular=(.98,.98,.97),bredd=.086)
    hand(M@ram((-.175,-.235,.935),(.55,-.62,.10),(.62,.55,.0)),hud,1.15,-1);hand(M@ram((.205,-.07,.69),(-.15,-.35,-.8),(-.9,.3,0)),hud,.4,-1)
    C=M@T(-.085,-.285,.965)
    k=lambda z0,z1,r0,r1:(lambda P:np.maximum(np.linalg.norm(P[...,:2],axis=-1)-(r0+(r1-r0)*(P[...,2]-z0)/(z1-z0)),np.abs(P[...,2]-(z0+z1)/2)-(z1-z0)/2)*.95)
    B=((-.06,-.06,-.1),(.06,.06,.12))
    kropp(C,k(-.07,.07,.030,.040),*B,mat('mugg',(.96,.95,.92),ra=.6,korn=.05),res=.003);kropp(C,k(-.035,.035,.0355,.0400),*B,mat('hylsa',(.66,.45,.28),ra=.9,korn=.3),res=.003);kropp(C,k(.066,.088,.044,.040),*B,mat('lock',(.17,.14,.13),ra=.4,korn=0),res=.003)
