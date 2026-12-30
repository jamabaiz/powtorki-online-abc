# profile.py <classes.txt> <3d|2d> <result>: the classes that the small engine leaves out. classes.txt comes from classes.gd.
import json,sys
c={}
for l in open(sys.argv[1]):
    a=l.split(' ');c[a[0]]=(a[1],a[2].strip())
base='''Node Resource Node3D VisualInstance3D GeometryInstance3D MeshInstance3D MultiMeshInstance3D Camera3D Light3D DirectionalLight3D WorldEnvironment World3D Environment
CanvasItem CanvasLayer Control Viewport Window SubViewport World2D
AudioStream AudioStreamPlayer AudioStreamOggVorbis AudioStreamMP3 AudioStreamWAV OggPacketSequence AudioBusLayout AudioStreamPolyphonic AudioStreamPlaylist AudioEffect
Mesh ArrayMesh PrimitiveMesh QuadMesh PlaneMesh SphereMesh MultiMesh Material BaseMaterial3D StandardMaterial3D ShaderMaterial Shader ShaderInclude CanvasItemMaterial
Texture Texture2D ImageTexture CompressedTexture2D PortableCompressedTexture2D GradientTexture2D Gradient ViewportTexture Image Curve
Font FontFile FontVariation SystemFont StyleBox StyleBoxFlat StyleBoxEmpty StyleBoxTexture StyleBoxLine Theme
Script GDScript PackedScene InputEvent InputEventKey Shortcut Translation'''.split()
two='Node2D MeshInstance2D MultiMeshInstance2D Sprite2D'.split()
three={'Node3D','VisualInstance3D','GeometryInstance3D','MeshInstance3D','MultiMeshInstance3D','Camera3D','Light3D','DirectionalLight3D','WorldEnvironment','World3D','Environment','SubViewport','BaseMaterial3D','StandardMaterial3D'}
keep=set(base) if sys.argv[2]=='3d' else (set(base)-three)|set(two)
def anc(x):
    while x in c: yield x; x=c[x][0]
for k in list(keep): keep|=set(anc(k))
keep|={x for x in c if x.startswith('InputEvent')}
off=[x for x in c if c[x][1]=='0' and x not in keep and {'Node','Resource'}&set(anc(x))]
json.dump({"type":"build_profile","disabled_classes":sorted(off)},open(sys.argv[3],'w'))
print(len(off))
