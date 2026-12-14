import struct,collections,zipfile,xml.etree.ElementTree as ET
def test(tris):
 edges=collections.Counter((a,b) for t in tris for a,b in zip(t,t[1:]+t[:1]))
 bad=sum(n!=1 or a==b or edges[b,a]!=1 for (a,b),n in edges.items())
 print(len(tris),"bad",bad)
 assert not bad
def stl(data):
 test([tuple(tuple(row[j:j+3]) for j in (3,6,9)) for row in struct.iter_unpack('<12fH',data[84:])])
stl(open('test.stl','rb').read())
z=zipfile.ZipFile('test.zip')
for file in z.namelist():print(file,end=' ');stl(z.read(file))
m=ET.fromstring(zipfile.ZipFile('test.3mf').read('3D/3dmodel.model'))
for mesh in m.findall('.//{*}mesh'):
 v=[tuple(a.attrib.values()) for a in mesh[0]]
 test([tuple(v[int(i)] for i in [t.get(k) for k in ("v1","v2","v3")]) for t in mesh[1]])

# The designer exports geometry and part assignments only.
with zipfile.ZipFile('test.3mf') as archive:
 assert set(archive.namelist()) == {'[Content_Types].xml','_rels/.rels','3D/3dmodel.model','Metadata/thumbnail.png','Metadata/model_settings.config'}
 assert b'BambuStudio' not in archive.read('3D/3dmodel.model')
 config=ET.fromstring(archive.read('Metadata/model_settings.config'))
 assert [e.tag for e in config]==['object']
 slots=[int(p.find('metadata[@key="extruder"]').get('value')) for p in config.findall('object/part')]
 assert slots == [1,1,3,2,4,4]
 assert [int(o.get('pindex'))+1 for o in m.findall('.//{*}object[@pid]')] == slots
 group=m.find('{*}resources/{http://schemas.microsoft.com/3dmanufacturing/material/2015/02}colorgroup')
 assert [c.get('color') for c in group]==['#1D1D1D','#289214','#FD437F','#FEFEFE']
 for obj,slot in zip(m.findall('.//{*}object[@pid]'),slots):
  faces=obj.findall('.//{*}triangle')
  assert faces and obj.get('pid')==group.get('id')
  for t in faces:
   assert t.get('pid')==group.get('id')
   assert all(int(t.get(k))==slot-1 for k in ('p1','p2','p3'))
 print('Verified painted faces and unmodified slot mapping')
