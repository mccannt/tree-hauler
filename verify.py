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
 test([tuple(v[int(i)] for i in t.attrib.values()) for t in mesh[1]])
