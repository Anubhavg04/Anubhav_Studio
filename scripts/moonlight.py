"""Local art pipeline. Invoke from the root with Blender -b --factory-startup -P scripts/moonlight.py -- loft ROOM_INDEX."""
from pathlib import Path
base = Path.cwd()
src = base/'blender'
# Reuse the exact set, room seed and orthographic projection without exporting over the masters.
exec((src/'studio.py').read_text(encoding='utf8').split("exec((source/('loft.py'")[0])
exec((src/'loft.py').read_text(encoding='utf8').split("if 'nook' in args:")[0])
i=int(args[1])
out=base/'.cache'/'afterhours'
out.mkdir(exist_ok=True)
if i==2:
    # Match the chair and keyboard to the new mark left of the monitor's active area.
    code=(src/'interior.py').read_text(encoding='utf8')
    for old,new in [('-1.858','-2.51'),('-1.282','-1.934'),('-1.79+k','-2.442+k'),('-.446,.256','-1.098,.256'),('-2.837,.825','-3.019,.825')]:code=code.replace(old,new)
    exec(code)
stage(i)
aim(i)
if i==2:render('desk-day',1600,900,5)
def hinge(light):
    doorObject=bpy.data.objects['Entry door']
    s.render.use_border=s.render.use_crop_to_border=True
    s.render.border_min_x=.5625
    s.render.border_max_x=.75
    s.render.border_min_y=.16666
    s.render.border_max_y=1
    for n,angle in enumerate((66,69,72,75,78,81)):
        doorObject.rotation_euler.z=rad(angle)
        render('door-'+light+str(n),1280,720,3)
if 'door' in args:hinge('day')
s.world.color=(.018,.035,.10)
s.cycles.max_bounces=2
s.cycles.diffuse_bounces=1
for ob in s.objects:
    if ob.type!='LIGHT':continue
    l=ob.data
    if ob.name.startswith('Late afternoon'):
        l.color=color('7ba5ff')[:3]
        l.energy*=.44
    elif ob.name.startswith('Cool fill'):
        l.color=color('6a82e9')[:3]
        l.energy*=.58
    elif ob.name.startswith('Skylight rim'):
        l.color=color('68b5ff')[:3]
        l.energy*=.8
    elif ob.name.startswith('Filament'):
        l.energy*=1.3
# Midnight indigo, cool horizon, lit apartments. The moon uses the original disc.
for element,c in zip(mats['fec386'].node_tree.nodes['Horizon'].color_ramp.elements,
                     ['714464','424a91','232e68','151c4b','080e2d']):
    element.color=color(c)
def recoat(h,c,strength=0):
    if h not in mats:return
    sh=mats[h].node_tree.nodes['Principled BSDF']
    sh.inputs[0].default_value=color(c)
    sh.inputs['Emission Color'].default_value=color(c)
    sh.inputs['Emission Strength'].default_value=strength
recoat('ff8c2a','ffb258',4)
recoat('924d55','29305b',.27)
recoat('473344','11152a',.16)
recoat('fff1a6','badfff',4)
for ob in list(s.objects):
    if ob.type=='MESH' and ob.active_material==mats.get('473344') and len(ob.data.vertices)==8:
        # Real window boxes sit on the near facades, behind the window frames.
        for r in range(3):
            if ob.location.z < .25 or random.random()<.42:continue
            a,b,c=ob.location
            root=ob.parent
            box((a+.051,b-.025,c+.12*r),(.042,.01,.047),'ff8c2a',.002)
            root=None
if i==0:bulb(.35,.3,2.9,28)
if i==1:bulb(6.9,.65,2.1,32)
if i==3:bulb(31.85,.58,2.3,22)
if i==5:bulb(50.7,.94,2.45,32)
if 'door' in args:
    hinge('night')
    sys.exit(0)
render(names[i]+'-night',1280,720,4)
# An unlit object-ID pass for true occlusion by door, plants, bookcases and glazing bars.
def matte(name,rgb):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    e=tree.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value=(*rgb,1)
    tree.links.new(e.outputs[0],tree.nodes['Material Output'].inputs[0])
    return m
inkMask=matte('foreground',(0,0,0))
skyMask=matte('glass',(1,0,0))
leafMask=matte('plant',(0,1,0))
townMask=matte('city',(0,0,1))
for ob in s.objects:
    if ob.type not in ['MESH','CURVE','FONT']:continue
    if not ob.active_material:continue
    h=ob.active_material.name
    ob.active_material=skyMask if h in ('fec386','fff1a6') else leafMask if ob.name.startswith('Folded leaf') else townMask if h in ('924d55','473344','ff8c2a') else inkMask
s.view_settings.view_transform='Standard'
s.view_settings.look='None'
s.cycles.use_denoising=False
s.cycles.max_bounces=0
render(names[i]+'-mask',960,540,2)
