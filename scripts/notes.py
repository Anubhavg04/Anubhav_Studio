"""Use the original hand, head and spine controls to sketch on a handheld journal."""
from pathlib import Path
src=Path.cwd()/'blender'
exec((src/'studio.py').read_text(encoding='utf8').split("exec((source/('loft.py'")[0])
exec((src/'loft.py').read_text(encoding='utf8').split("if 'nook' in args:")[0])
exec((src/'actors.py').read_text(encoding='utf8').split('for i,keys')[0])
out=Path.cwd()/'.cache'/'afterhours'
root=pad=pivot('Pocket sketchbook',(.046,-.582,.183),h.chest)
pad.rotation_euler.x=rad(-17)
box((0,0,0),(.622,.397,.055),'923e26',.025)
box((0,0,.038),(.599,.385,.044),paper,.014)
for n in range(7):
    box((0,-.145+n*.043,.062),(.486,.006,.003),'b79b8b',.001)
root=pencil=pivot('Drawing pencil',(0,0,0),h.chest)
rod((0,0,0),(-.07,-.05,.079),.005,ash,.022)
rod((-.07,-.05,.079),(-.34,-.22,.4),.022,gold)
rod((-.34,-.22,.4),(-.364,-.235,.43),.023,'ec7044')
for j,(sway,raiseHead,blink) in enumerate([(0,0,0),(.42,0,0),(.85,0,0),(.56,0,0),(.89,0,0),(1,.46,0),(1,1,0),(1,.98,1)]):
    pose(h,'think',sway,blink,.28)
    h.body.rotation_euler.z=rad(-11)
    h.head.rotation_euler=(rad(11-21*raiseHead),.035,rad(-6-15*raiseHead))
    for n,ang in enumerate([(-35,-16,0),(-76,-19,0),(6,12,56)]):
        h.arms[0][n].rotation_euler=tuple(map(rad,ang))
    for n,ang in enumerate([(-33,4,0),(-51,9,0),(-11,16,-60)]):
        h.arms[1][n].rotation_euler=tuple(map(rad,ang))
    h.arms[0][1].rotation_euler.y-=.26*sway
    h.arms[0][1].rotation_euler.x-=.08*raiseHead
    bpy.context.view_layer.update()
    hand=h.chest.matrix_world.inverted() @ h.arms[0][2].matrix_world @ V((.049,-.046,-.122))
    pencil.location=(hand.x+.146,hand.y+.096,.279+.048*raiseHead+.007*sin(j*4))
    render('sketch'+str(j),432,576,4)
