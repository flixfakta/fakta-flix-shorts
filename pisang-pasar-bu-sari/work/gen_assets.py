import math, os
os.makedirs('assets-src',exist_ok=True)
def banana_bunch(color, dark, name):
    lines=[]
    # stem
    lines.append(f'batang = cyl(0.09,0.55, segs=10, at=(0,0,1.05), rot=(18,0,0)) | mat("batang", color={dark}, roughness=0.9)')
    for i in range(7):
        ang=(i-3)*0.34; x=math.sin(ang)*0.55; y=(abs(i-3)*-0.06)
        # curved banana: points from stem top curving down-out then tip up
        pts=[]
        for k in range(7):
            t=k/6
            px=x*t + math.sin(ang)*0.35*t*t
            py=y*t - 0.12*math.sin(t*math.pi)
            pz=1.15-1.05*t+0.55*t*t  # down then tip curls up
            pts.append(f"({px:.2f},{py:.2f},{pz:.2f})")
        r=0.16-abs(i-3)*0.012
        lines.append(f'p{i} = tube([{",".join(pts)}], r={r:.3f}) | mat("pisang", color={color}, roughness=0.55)')
        # ridge line darker thin tube offset front
        pts2=[]
        for k in range(7):
            t=k/6; px=x*t+math.sin(ang)*0.35*t*t; py=y*t-0.12*math.sin(t*math.pi)-r*0.92; pz=1.15-1.05*t+0.55*t*t
            pts2.append(f"({px:.2f},{py:.2f},{pz:.2f})")
        lines.append(f'r{i} = tube([{",".join(pts2)}], r=0.022) | mat("garis", color={dark}, roughness=0.7)')
    open(f'assets-src/{name}.sculta','w').write("\n".join(lines)+"\n")

banana_bunch("(0.45,0.78,0.25)","(0.25,0.5,0.15)","pisang-hijau")
banana_bunch("(0.99,0.8,0.12)","(0.75,0.52,0.08)","pisang-kuning")

karung='''badan = revolve([(0.02,0),(0.72,0.02),(0.92,0.35),(0.98,0.85),(0.9,1.35),(0.68,1.7),(0.5,1.92),(0.55,2.05)], segs=24) | mat("goni", color=(0.72,0.58,0.38), roughness=0.95)
bibir = torus(0.53,0.09, at=(0,0,2.05)) | mat("goni2", color=(0.62,0.48,0.3), roughness=0.95)
tali = torus(0.6,0.045, at=(0,0,1.78)) | mat("tali", color=(0.85,0.25,0.18), roughness=0.8)
simpul = sphere(0.11, at=(0.6,0,1.78)) | mat("tali", color=(0.85,0.25,0.18), roughness=0.8)
tambal = box(0.55,0.06,0.5, at=(0.35,-0.88,0.75), rot=(0,0,12)) | mat("tambal", color=(0.55,0.68,0.6), roughness=0.95)
'''
open('assets-src/karung.sculta','w').write(karung)

def lapak(name, canopy, canopy2):
    L=[]
    # table top planks
    for i in range(5):
        L.append(f'papan{i} = box(4.6,0.34,0.12, at=(0,{-0.72+i*0.36:.2f},1.55)) | mat("kayu", color=(0.66,0.48,0.3), roughness=0.9)')
    for i,(x,y) in enumerate([(-2.1,-0.75),(2.1,-0.75),(-2.1,0.75),(2.1,0.75)]):
        L.append(f'kaki{i} = box(0.16,0.16,1.55, at=({x},{y},0.78)) | mat("kayu2", color=(0.52,0.36,0.2), roughness=0.9)')
    L.append('palang = box(4.4,0.12,0.12, at=(0,-0.75,0.45)) | mat("kayu2", color=(0.52,0.36,0.2), roughness=0.9)')
    L.append('palang2 = box(4.4,0.12,0.12, at=(0,0.75,0.45)) | mat("kayu2", color=(0.52,0.36,0.2), roughness=0.9)')
    # canopy posts (taller back)
    for i,(x,y,h) in enumerate([(-2.25,-0.95,3.1),(2.25,-0.95,3.1),(-2.25,0.95,3.7),(2.25,0.95,3.7)]):
        L.append(f'tiang{i} = cyl(0.07,{h}, segs=10, at=({x},{y},{h/2:.2f})) | mat("bambu", color=(0.76,0.62,0.38), roughness=0.85)')
    # striped canopy: angled slats front low (y=-) to back high
    for i in range(9):
        x=-2.4+i*0.6; col=canopy if i%2==0 else canopy2
        L.append(f'atap{i} = box(0.6,2.7,0.06, at=({x:.2f},0,3.42), rot=(-13,0,0)) | mat("terpal{i%2}", color={col}, roughness=0.8)')
    open(f'assets-src/{name}.sculta','w').write("\n".join(L)+"\n")
lapak('lapak-merah',"(0.88,0.25,0.2)","(0.98,0.94,0.86)")
lapak('lapak-biru',"(0.15,0.45,0.85)","(0.98,0.94,0.86)")
lapak('lapak-hijau',"(0.16,0.62,0.35)","(0.98,0.85,0.3)")

timbangan='''alas = box(0.9,0.7,0.18, z0=0) | mat("besi", color=(0.2,0.45,0.5), roughness=0.5, metallic=0.4)
tiang = cyl(0.06,1.0, segs=10, at=(0,0.18,0.68)) | mat("besi2", color=(0.35,0.4,0.42), roughness=0.4, metallic=0.7)
dial = cyl(0.42,0.16, segs=28, axis=y, at=(0,0.1,1.35)) | mat("dial", color=(0.98,0.96,0.9), roughness=0.4)
ring = torus(0.42,0.045, at=(0,-0.02,1.35), rot=(90,0,0)) | mat("ring", color=(0.85,0.2,0.15), roughness=0.5)
jarum = box(0.05,0.05,0.62, at=(0.1,-0.05,1.42), rot=(0,28,0)) | mat("jarum", color=(0.15,0.15,0.15), roughness=0.5)
piring = cyl(0.55,0.1, segs=24, at=(0,-0.15,1.98)) | mat("piring", color=(0.8,0.83,0.85), roughness=0.3, metallic=0.8)
leher = cyl(0.05,0.35, segs=8, at=(0,0.1,1.82)) | mat("besi2", color=(0.35,0.4,0.42), roughness=0.4, metallic=0.7)
'''
open('assets-src/timbangan.sculta','w').write(timbangan)

keranjang='''badan = revolve([(0.05,0),(0.55,0.02),(0.72,0.3),(0.82,0.7),(0.88,1.0)], segs=22) | mat("anyaman", color=(0.78,0.6,0.35), roughness=0.95)
bibir = torus(0.88,0.07, at=(0,0,1.0)) | mat("anyaman2", color=(0.62,0.45,0.24), roughness=0.95)
pita1 = torus(0.8,0.035, at=(0,0,0.62)) | mat("anyaman2", color=(0.62,0.45,0.24), roughness=0.95)
pita2 = torus(0.68,0.035, at=(0,0,0.3)) | mat("anyaman2", color=(0.62,0.45,0.24), roughness=0.95)
gagang = arc_tube(center=(0,0,1.0), rx=0.85, rz=0.75, start=0, end=180, r=0.045) | mat("gagang", color=(0.55,0.4,0.2), roughness=0.9)
'''
open('assets-src/keranjang.sculta','w').write(keranjang)

payung='''tiang = cyl(0.06,3.6, segs=10, at=(0,0,1.8)) | mat("bambu", color=(0.7,0.55,0.32), roughness=0.85)
kanopi = cone(2.3,0.15,0.85, at=(0,0,3.75)) | mat("payung", color=(0.95,0.55,0.12), roughness=0.8)
puncak = sphere(0.14, at=(0,0,4.25)) | mat("puncak", color=(0.85,0.2,0.15), roughness=0.6)
'''
open('assets-src/payung.sculta','w').write(payung)
print("ok")
