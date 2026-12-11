# Draws public/nb/sally-room.svg: the sally used on ropes inside the painted room.
import random, math
random.seed(21)
W,H=80,228; w=34; x0,x1=40-w/2,40+w/2; top,bot=20,208; r=16; cx=40; n=5; bh=(bot-top)/n; sl=16
cols=['#a5382f','#e6d9bd','#34507c','#e6d9bd','#a5382f']
shade={'#a5382f':['#a5382f','#b5463b','#8f2f27'],'#e6d9bd':['#e6d9bd','#f2e8d0','#d6c8a8'],'#34507c':['#34507c','#42608f','#2a4268']}
def band(x,y):
    t=(y-top+(x-cx)/w*sl)/(bot-top); return cols[int(max(0,min(n-.001,t*n)))]
polys=''
for i,c in enumerate(cols):
    ya=top+i*bh; yb=ya+bh
    polys+=f'<polygon points="{x0-4},{ya+sl/2+4:.1f} {x1+4},{ya-sl/2-4:.1f} {x1+4},{yb-sl/2-4:.1f} {x0-4},{yb+sl/2+4:.1f}" fill="{c}"/>'
fib=[]; pts=[]
straight=(bot-top)-2*r; per=2*straight+2*math.pi*r; N=270
for k in range(N):
    d=k/N*per
    if d<straight: pts.append((x1,top+r+d,0))
    elif d<straight+math.pi*r:
        a=(d-straight)/r; pts.append((cx+r*math.cos(a)*(w/2)/r,bot-r+r*math.sin(a),a))
    elif d<2*straight+math.pi*r: pts.append((x0,bot-r-(d-straight-math.pi*r),math.pi))
    else:
        a=math.pi+(d-2*straight-math.pi*r)/r; pts.append((cx+r*math.cos(a)*(w/2)/r,top+r+r*math.sin(a),a))
for x,y,a in pts:
    for _ in range(2):
        L=random.uniform(2.5,5.2); aa=a+random.uniform(-.5,.5)
        sx=x-math.cos(aa)*1.5; sy=y-math.sin(aa)*1.5
        col=random.choice(shade[band(min(max(x,x0+1),x1-1),min(max(y,top+1),bot-1))])
        fib.append(f'<path d="M{sx:.1f} {sy:.1f}l{math.cos(aa)*L:.1f} {math.sin(aa)*L:.1f}" stroke="{col}" stroke-width="{random.uniform(1.1,1.8):.1f}"/>')
for _ in range(620):
    y=random.uniform(top+3,bot-3); x=cx+random.uniform(-.9,.9)*w/2
    col=random.choice(shade[band(x,y)]); a=random.uniform(0,6.28); L=random.uniform(2,4)
    fib.append(f'<path d="M{x:.1f} {y:.1f}l{math.cos(a)*L:.1f} {math.sin(a)*L:.1f}" stroke="{col}" stroke-width="1.3" stroke-opacity=".85"/>')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" stroke-linecap="round" fill="none">
<defs><clipPath id="c"><rect x="{x0}" y="{top}" width="{w}" height="{bot-top}" rx="{r}"/></clipPath>
<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#1a0f08" stop-opacity=".42"/><stop offset=".32" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0f08" stop-opacity=".48"/></linearGradient>
<filter id="b"><feGaussianBlur stdDeviation="1.6"/></filter></defs>
<g clip-path="url(#c)"><g filter="url(#b)">{polys}</g></g>
{"".join(fib)}
<rect x="{x0-5}" y="{top-5}" width="{w+10}" height="{bot-top+10}" rx="{r+5}" fill="url(#g)" opacity=".8"/></svg>'''
open('public/nb/sally-room.svg','w').write(svg)
