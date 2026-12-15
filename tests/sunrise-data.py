"""Recompute the compressed vegetation backdrop and bridge inventory point."""
from osgeo import gdal,osr
from pathlib import Path
import csv,hashlib,json
import numpy as np
from urllib.request import urlopen
import argparse
args=argparse.ArgumentParser()
args.add_argument('--cache',required=True,type=Path)
args.add_argument('--write',action='store_true')
args=args.parse_args()
args.cache.mkdir(parents=True,exist_ok=True)
gdal.UseExceptions()
def source(name,url,digest):
    path=args.cache/name
    if not path.exists():
        incoming=urlopen(url,timeout=60).read()
        assert hashlib.sha256(incoming).hexdigest()==digest
        path.write_bytes(incoming)
    assert hashlib.sha256(path.read_bytes()).hexdigest()==digest
    return path
def crs(code):
    ref=osr.SpatialReference()
    ref.ImportFromEPSG(code)
    ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return ref
inv=source("CA19.txt","https://raw.githubusercontent.com/EthanHolleman/pyBridgeInv/4124a658fe26a5504158947f3c0007741e05fce0/tests/test_data/CA19.txt",
           "5354e3af5fd81068709079b1a85b46c29a99eb756e56da7e89d4dfa428a68a7f")
with inv.open(encoding='latin-1') as file:
    entry=next(x for x in csv.DictReader(file,quotechar="'") if x['STRUCTURE_NUMBER_008'].strip()=='24C0074')
assert entry['FEATURES_DESC_006A']=='AMERICAN RIVER' and entry['FACILITY_CARRIED_007']=='SUNRISE BLVD'
def dms(x):
    return int(x[:-6])+int(x[-6:-4])/60+int(x[-4:])/360000
lon=-dms(entry['LONG_017'])
lat=dms(entry['LAT_016'])
x,y,_=osr.CoordinateTransformation(crs(4326),crs(2226)).TransformPoint(lon,lat)
point=[round((x-6758750)*.195),round(1368+(1992338-y)*.195)]
assert point==[2339,1258]
url='https://raw.githubusercontent.com/YunzheZhu/STA_208_Final_RS_Classification/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data/LC08_CU_002008_20210625_20210709_C01_V01_SRB'
bands=[]
for i,digest in enumerate(['ac972b8cb77c4d8b3b0aceb42b2d38878930e0fc4eff6541e2fe9110e1fd8dc0',
                           'f30fcc34d2487276907c59b86bffe6bb578cf339b3f18c4103dbe17acb48ad06'],4):
    scene=gdal.Open(str(source(f'srb{i}.tif',url+str(i)+'_clip.tif',digest)))
    transform=scene.GetGeoTransform()
    assert transform==(-2262675,30,0,2079555,0,-30)
    bands.append(scene.GetRasterBand(1))
    if i==4:first=scene
src=scene.GetSpatialRef()
tr=osr.CoordinateTransformation(crs(2226),src)
matrix=[]
# 80 × 58 cells, each 90 m. Each value combines nine 30 m pixels.
for j in range(58):
    row=''
    for i in range(80):
        u,v,_=tr.TransformPoint(6758750+point[0]/.195+(i-39.5)*90/.3048006096,1992338+(1368-point[1])/.195+(44.5-j)*90/.3048006096)
        a,b=round((u+2262675)/30-1.5),round((2079555-v)/30-1.5)
        assert all(s.GetRasterBand(2).ReadAsArray(a,b,3,3).min()>0 for s in (first,scene))
        red,nir=[band.ReadAsArray(a,b,3,3).astype(float) for band in bands]
        ndvi=(nir-red)/np.maximum(1,nir+red)
        row+=format(min(15,max(0,round(float(ndvi.mean())*20))),'x')
    matrix.append(row)
data='export const bridgePoint='+json.dumps(point)+'\nexport const cover='+json.dumps(matrix,indent=2)+'\n'
target=Path(__file__).resolve().parents[1]/'src/sunrise-data.js'
if args.write:target.write_text(data)
assert target.read_text()==data
print('Verified Sunrise Blvd inventory point and 4,640 aggregated 90 m cells.')
