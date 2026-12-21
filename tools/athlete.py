"""Bake YFit's athletic mesh. Only needed to regenerate static/athlete.bin.

Run python3 tools/athlete.py /path/to/asset-cache. CC0 sources are fetched
from the pinned MakeHuman revision if missing. See static/athlete-LICENSE.txt.
"""
import json
import math
from pathlib import Path
import struct
import sys
import urllib.request

CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True, parents=True)
REV = "a8bc2d54ff0ac92e78ff71431b1023eda42bf482"


def asset(path):
    dest = CACHE / Path(path).name
    if not dest.exists():
        url = f"https://raw.githubusercontent.com/makehumancommunity/makehuman/{REV}/makehuman/data/{path}"
        urllib.request.urlretrieve(url, dest)
    data = dest.read_text()
    assert "CC0" in data, path
    return data


vertices, faces = [], []
body = False
for line in asset("3dobjs/base.obj").splitlines():
    if line.startswith("v "):
        vertices.append(list(map(float, line.split()[1:])))
    elif line.startswith("g "):
        body = line == "g body"
    elif body and line.startswith("f "):
        a,b,c,d = [int(x.split('/')[0])-1 for x in line.split()[1:]]
        faces.extend([a,b,c,a,c,d])

targets = {
    "macrodetails/caucasian-male-young": 1,
    "macrodetails/universal-male-young-maxmuscle-averageweight": 1.24,
    "torso/torso-muscle-pectoral-incr": .51,
    "torso/torso-muscle-dorsi-incr": .65,
    "stomach/stomach-tone-incr": 1.05,
}
for prefix in ["l", "r"]:
    for part, factor in [("upperarm",.5),("upperarm-shoulder",.75),("lowerarm",.4),
                         ("upperleg",.32),("lowerleg",.26)]:
        targets[f"armslegs/{prefix}-{part}-muscle-incr"] = factor
for path, factor in targets.items():
    for line in asset("targets/"+path+".target").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        i,*delta = line.split()
        for axis, value in enumerate(delta):
            vertices[int(i)][axis] += float(value)*factor

rig = json.loads(asset("rigs/default.mhskel"))
weights = json.loads(asset("rigs/default_weights.mhw"))["weights"]
count = max(faces)+1
influences = [{} for _ in range(count)]


def bone(name):
    offset = 3 if name.endswith('.L') else 8
    for i, prefix in enumerate(['upperarm','lowerarm','upperleg','lowerleg',('foot','toe')]):
        if name.startswith(prefix):
            return offset+i
    if name.startswith(('finger','metacarpal','wrist')):
        return offset+1
    if name.startswith(('root','pelvis','spine05','spine04')):
        return 0
    if name.startswith(('clavicle','shoulder','neck','spine','breast')):
        return 1
    return 2


for name, values in weights.items():
    index = bone(name)
    for i, w in values:
        if i < count:
            influences[i][index] = influences[i].get(index,0)+w

def xyz(point):
    x,y,z = point
    return [x*.106,(y-1.152)*.111,(z-.19)*.104]


def joint(name):
    ids = rig['joints'][rig['bones'][name]['head']]
    return xyz([sum(vertices[i][axis] for i in ids)/len(ids) for axis in range(3)])


def smooth(a,b,n):
    t = max(0,min(1,(n-a)/(b-a)))
    return t*t*(3-2*t)


def gauss(n, center, width):
    return math.exp(-((n-center)/width)**2)


def shape(i):
    x,y,z = vertices[i]
    side = 1 if x>0 else -1
    x = abs(x)
    w = influences[i]
    body_weight = w.get(0,0)+w.get(1,0)
    intensity = 1
    if y>6.85 and x<1.1:
        # Cropped hairline, sideburns, brows and lips.
        boundary = 7.59 + .95*smooth(.28,1.08,z)+.13*smooth(.3,.74,x)
        if y>boundary and not (x>.734 and y<8.34 and z>.23):
            y += .065
            x *= 1.026
            z += (z-.5)*.032
        else:
            intensity -= .65*gauss(y,8.35,.052)*gauss(x,.33,.23)*smooth(1,1.2,z)
            intensity -= .42*gauss(y,8.20,.12)*smooth(1.05,1.28,z)
            intensity -= .38*gauss(y,7.53,.06)*smooth(1.3,1.55,z)
    if body_weight>.32 and x<2 and 1.8<y<6.45:
        # Enhance definition across the sternum, abs and serratus.
        front=smooth(.3,1,z)
        definition=0
        for row in [2.41,3,3.54,4.05]:
            definition+=gauss(y,row-.095*x,.29)*gauss(x,.39,.32)
        z+=front*(.09*definition-.065*gauss(x,0,.105))
        intensity+=front*(.22*definition-.22*gauss(x,0,.085))
        intensity-=front*.23*gauss(y,4.46-.11*x,.09)
        intensity-=.22*gauss(x,0,.14)*smooth(.05,-.5,z)
    if x>1.8 and y>2.42:
        # Keep the joint axis fixed while giving the biceps and forearm more volume.
        along=.67*(x-1.882)-.742*(y-5.815)
        across=.742*(x-1.882)+.67*(y-5.815)
        bulk=.3*gauss(along,1.58,.76)+.09*gauss(along,.55,.72)
        x+=.742*across*bulk
        y+=.67*across*bulk
        z+=(z-.18)*bulk
    if x>4.53 and z>1.98:
        # Curl each finger around the bar once, in the bind pose.
        u,v,d=x-4.882,y-2.634,z-2.068
        length=.448*u-.508*v+.736*d
        bend=max(0,length-.81)
        if bend:
            angle=min(4.5,bend*4.85)
            along=.207*math.sin(angle)-bend
            inward=.207*(1-math.cos(angle))
            x+=.448*along-.86*inward
            y+=-.508*along-.51*inward
            z+=.736*along+.124*inward
    # Fitted opaque compression shorts and ankle shoes.
    if -1.02<y<2.11 and x<2.5:
        if z>0:
            z+=.075*smooth(1.5,.4,x)*gauss(y,.53,.78)
    if y< -7.82:
        y=max(-8.24,y-.08)
        z+=.078
    return xyz((x*side,y,z)), [round(155*intensity)]


# Add closed athletic shoe uppers around the feet, weighted to each ankle.
def shoes():
    for side in (-1,1):
        bone_id = 7 if side==1 else 12
        rings = [(-.081,.002,.001,-.043),(-.07,.041,.041,-.04),(-.03,.055,.072,-.018),
                 (.012,.059,.073,-.019),(.062,.063,.056,-.035),(.108,.07,.043,-.047),
                 (.16,.074,.036,-.052),(.20,.067,.031,-.052),(.227,.041,.024,-.047),(.24,.002,.002,-.046)]
        count=20
        for n,(z,rx,ry,mid) in enumerate(rings):
            start=len(vertices)
            for i in range(count):
                a=math.tau*i/count
                xx=.208*side+math.cos(a)*rx
                yy=-.95568+max(-.091,mid+math.sin(a)*ry)
                vertices.append((xx,yy,z))
                influences.append({bone_id:1})
                if n:
                    j=start+i
                    k=start+(i+1)%count
                    faces.extend([j-count,k-count,k,k,j,j-count])


joints = [joint(n+'.L') for n in ('upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot','eye')]
vertices=vertices[:count]
shoes()
out = bytearray(struct.pack('<II',len(vertices),len(faces)))
for j in joints:
    out.extend(struct.pack('<3f',*j))
for i in range(len(vertices)):
    pos, color = shape(i) if i<count else (vertices[i],[155])
    blend = sorted(influences[i].items(),key=lambda x:-x[1])[:4] or [(1,1)]
    total = sum(w for _,w in blend)
    blend.extend([(0,0)]*(4-len(blend)))
    out.extend(struct.pack('<3h9B',*[round(x*16000) for x in pos],
                           *[k for k,_ in blend],*[round(w*255/total) for _,w in blend],*color))
if len(out)%2: out.append(0)
out.extend(struct.pack(f'<{len(faces)}H',*faces))
Path('static/athlete.bin').write_bytes(out)
print(len(vertices), 'vertices', len(faces)//3, 'triangles', len(out), 'bytes')
