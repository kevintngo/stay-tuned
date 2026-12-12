"""Run Blender in background mode from the project root with --python art/cast.py."""
import bpy, math, json, pathlib
from mathutils import Vector, Matrix
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
out=pathlib.Path(__file__).resolve().parent
inks={'ink':'161119','shoes':'332025','paper':'efcf91','milk':'fae6bd','cuff':'967647','red':'b9241e','velvet':'69172a','gold':'f3a139','clay':'db4a25','sea':'317575','face':'151217'}
mats={}
for k,v in inks.items():
 m=bpy.data.materials.new(k)
 m.diffuse_color=[(int(v[j:j+2],16)/255)**2.2 for j in [0,2,4]]+[1]
 mats[k]=m
cast={}
def mesh(name,co,ix,mat):
 global pivot
 a=bpy.data.meshes.new(name)
 a.from_pydata(co,[],ix); a.update()
 for poly in a.polygons: poly.use_smooth=True
 ob=bpy.data.objects.new(name,a); coll.objects.link(ob); ob.data.materials.append(mats[mat])
 ob.location=(origin[0]+pivot[0],-pivot[2],pivot[1])
 ob.rotation_euler.x=pi/2
 group=cast[char][part]['data'].setdefault(mat,{'v':[],'n':[],'i':[]})
 offset=len(group['v'])//3
 for v in a.vertices:
  group['v'].extend([round(n*10000) for n in v.co])
  group['n'].extend([round(n*127) for n in v.normal])
 for tri in a.loop_triangles:
  group['i'].extend([k+offset for k in tri.vertices])
def limb(name,p):
 global pivot,part
 pivot=p;part=name
 cast[char][part]={'pivot':p,'data':{}}
def egg(x,y,z,w,h,d,mat,tilt=0,s=16,t=10):
 co=[];ix=[]
 for j in range(t+1):
  v=(j/t-.5)*pi
  for i in range(s):
   a=i*2*pi/s
   X=w*sin(a)*cos(v);Y=h*sin(v)
   co.append((x+X*cos(tilt)-Y*sin(tilt),y+Y*cos(tilt)+X*sin(tilt),z+d*cos(a)*cos(v)))
 for j in range(t):
  for i in range(s):
   A=i+j*s;B=(i+1)%s+j*s
   ix.append([A,B,B+s,A+s])
 mesh(part,co,ix,mat)
def pipe(pts,mat,s=10,steps=4):
 # Smoothly tapered Catmull-Rom swept tubes for the rubber limbs.
 P=[Vector(p) for p in [pts[0]]+pts+[pts[-1]]]
 path=[]
 for j in range(1,len(P)-2):
  a,b,c,d=P[j-1:j+3]
  for k in range(steps):
   t=k/steps
   path.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
 path.append(P[-2])
 co=[];ix=[];u=Vector((0,0,1))
 for j,p in enumerate(path):
  direction=(path[min(j+1,len(path)-1)]-path[max(0,j-1)]).to_3d().normalized()
  side=direction.cross(u).normalized();u=side.cross(direction).normalized()
  for i in range(s):
   a=i*2*pi/s;co.append(p.to_3d()+(u*cos(a)+side*sin(a))*max(.001,p.w))
   if j>0:
    A=(j-1)*s+i;B=(j-1)*s+(i+1)%s
    ix.append((A,B,B+s,A+s))
 mesh(part,co,ix,mat)
for number,char in enumerate(['Flick','Marrow','Sunny']):
 cast[char]={};origin=(number*3.4,0,0)
 coll=bpy.data.collections.new(char);bpy.context.scene.collection.children.link(coll)
 limb('trunk',[0,1,0])
 egg(0,.07,0,.25,.33,.24,'ink' if number!=2 else 'velvet')
 egg(0,.39,0,.204,.38,.191,'ink')
 egg(0,.62,0,.275,.19,.19,'ink' if number!=2 else 'red')
 if number==1:
  for j in range(5): egg(0,.49-j*.112,.195,.153-.013*j,.034,.04,'paper',sin(j)*.17)
  egg(0,.64,.25,.091,.1,.1,'gold')
 elif number==2:
  for j in range(12):
   a=j*pi/6;egg(.26*cos(a),.65,.22*sin(a),.148,.114,.13,'milk' if j%2==0 else 'gold')
 else:
  for i in (-1,1):
   egg(i*.138,.645,.212,.137,.105,.057,'red',i*.34)
   egg(i*.088,.645,.266,.069,.02,.012,'velvet',i*.21)
  egg(0,.64,.275,.075,.072,.054,'red')
 if number!=1:
  for j in range(2):egg(0,.36-.18*j,.213,.048,.048,.027,'gold' if number==2 else 'paper')
 for i in (-1,1):
  limb('leg'+str(i),[i*.126,.93,0])
  pipe([(0,0,0,.088),(i*.05,-.28,.087,.07),(-i*.018,-.59,0,.057),(i*.042,-.83,0,.054)],'ink')
  egg(i*.044,-.717,.003,.107,.061,.107,'sea' if number==1 else 'cuff')
  egg(i*.07,-.813,.103,.154,.126,.273,'shoes' if number!=2 else 'red')
  egg(i*.07,-.884,.106,.158,.05,.278,'ink')
  limb('arm'+str(i),[i*.216,1.587,0])
  pipe([(0,.045,0,.085),(i*.172,-.115,-.08,.075),(i*.28,-.376,-.111,.059),(i*.224,-.68,.064,.047),(i*.25,-.87,.147,.061)],'ink')
  egg(i*.25,-.83,.14,.117,.063,.13,'paper',i*.2)
  egg(i*.255,-.952,.162,.139,.14,.092,'milk')
  for j in range(3):
   X=(.17+.084*j)*i
   pipe([(X,-.99,.18,.046),(X+i*.02,-1.106,.162,.045),(X-i*.013,-1.19-.042*(1-j%2),.22,.028),(X-i*.05,-1.164,.27,.002)],'milk',8)
   egg(i*(.215+.043*j),-.936,.25,.009,.046,.013,'ink',i*.23,s=8,t=6)
  egg(i*.129,-.987,.219,.058,.096,.067,'milk',-i*.55)
 limb('head',[0,2.115,0])
 egg(0,0,0,.553,.524,.457,'face',s=48,t=32)
 if number==0:
  for i in (-1,1):
   limb('ear'+str(i),[i*.196,2.506,0])
   pipe([(0,-.08,0,.087),(i*.054,.152,-.008,.099),(i*.19,.361,.016,.112),(i*.36,.384,.046,.119),(i*.498,.126 if i==1 else .061,.081,.087),(i*.507,.02 if i==1 else -.067,.096,.003)],'ink',14,6)
 if number==1:
  for i in (-1,1):
   pipe([(i*.267,.253,0,.23),(i*.454,.445,-.02,.186),(i*.533,.71,-.066,.003)],'ink',16)
   pipe([(i*.354,.367,.109,.104),(i*.445,.473,.11,.077),(i*.518,.652,.014,.004)],'sea',12)
   for j in range(3):
    pipe([(i*.379,-.089,.214,.014),(i*.594,-.044-j*.062,.29,.011),(i*.811,-.071-j*.115,.279,.001)],'paper',6)
 if number==2:
  for j in range(14):
   a=j*pi/7
   pipe([(cos(a)*.424,sin(a)*.424,0,.114),(cos(a+.031)*.609,sin(a+.031)*.609,-.02,.124),(cos(a+.17)*.815,sin(a+.17)*.815,-.045,.004)],'clay' if j%2 else 'gold',12)
  for j in range(10):
   a=j*pi/5;egg(cos(a)*.493,sin(a)*.493,.106,.042,.042,.062,'red')
(out/'../assets/cast.json').write_text(json.dumps({'colors':inks,'cast':cast},separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Characters.blend'),compress=True)
