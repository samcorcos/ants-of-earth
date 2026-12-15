"""Offline source check with GDAL. Data stay in the chosen local cache.

    /usr/bin/python3 tests/place-park-data.py --cache /tmp/park-source
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen
from osgeo import gdal,ogr,osr

gdal.UseExceptions()
parser=argparse.ArgumentParser()
parser.add_argument('--cache',type=Path,required=True)
args=parser.parse_args()
args.cache.mkdir(parents=True,exist_ok=True)
def source(name,url,digest):
    path=args.cache/name
    if not path.exists():
        data=urlopen(url,timeout=120).read()
        if hashlib.sha256(data).hexdigest()!=digest:raise ValueError(name)
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise ValueError(name)
    return path

# The public park polygon is used only for an interior check. It is never
# bundled. Keep only Landsat indices for complete pixels inside that park.
geo=source('cpad.gz','https://raw.githubusercontent.com/jhnkllydev/cpad/567fa1471a0ddbd35268126753f8a05d301949ef/CPAD_Units_dev_simplify10m_6d.geojson.gz',
           '1cfe25b758d12e8d03df19507f729824206a6ccd85fc17e2f8e9451aa9a16283')
with gzip.open(geo) as f:
    feature=next(x for x in json.load(f)['features'] if x['properties']['UNIT_ID']==23939)
assert feature['properties']['UNIT_NAME']=='Fair Oaks Park'
assert feature['properties']['ACCESS_TYP']=='Open Access'
area=ogr.CreateGeometryFromJson(json.dumps(feature['geometry']))
def crs(code):
    ref=osr.SpatialReference()
    ref.ImportFromEPSG(code)
    ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return ref
area.AssignSpatialReference(crs(4326))
url='https://raw.githubusercontent.com/YunzheZhu/STA_208_Final_RS_Classification/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data/LC08_CU_002008_20210625_20210709_C01_V01_SRB'
bands=[]
for i,digest in enumerate(['ac972b8cb77c4d8b3b0aceb42b2d38878930e0fc4eff6541e2fe9110e1fd8dc0',
                           'f30fcc34d2487276907c59b86bffe6bb578cf339b3f18c4103dbe17acb48ad06'],4):
    scene=gdal.Open(str(source(f'srb{i}.tif',url+str(i)+'_clip.tif',digest)))
    transform=scene.GetGeoTransform()
    assert transform==(-2262675,30,0,2079555,0,-30)
    bands.append(scene.GetRasterBand(1).ReadAsArray(3679,1825,6,4))
    assert scene.GetRasterBand(2).ReadAsArray(3679,1825,6,4).min()>0
src=scene.GetSpatialRef()
area.TransformTo(src)
def coords(i,j):
    return gdal.ApplyGeoTransform(transform,i+3679,j+1825)
def index(i,j):
    ring=ogr.Geometry(ogr.wkbLinearRing)
    for x,y in [(0,0),(1,0),(1,1),(0,1),(0,0)]:ring.AddPoint_2D(*coords(i+x,j+y))
    cell=ogr.Geometry(ogr.wkbPolygon)
    cell.AddGeometry(ring)
    if not area.Contains(cell):return None
    red,nir=(int(band[j,i]) for band in bands)
    return round(100*(nir-red)/(nir+red))
grid=[[index(i,j) for i in range(6)] for j in range(4)]
assert sum(x is not None for row in grid for x in row)==23
script=(Path(__file__).resolve().parents[1]/'src/park.js').read_text()
assert json.dumps(grid,separators=(',',':')) in ''.join(script.split())
print(grid)
lonlat=osr.CoordinateTransformation(src,crs(4326))
x,y,_=lonlat.TransformPoint(*coords(.5,1.5))
assert round(y*1e6)==38661476
print('Anchor longitude, latitude',x,y)
state=osr.CoordinateTransformation(src,crs(2226))
for i,j in [(.5,1.5),(1.5,1.5),(.5,2.5)]:
    print('California zone II',state.TransformPoint(*coords(i,j)))
