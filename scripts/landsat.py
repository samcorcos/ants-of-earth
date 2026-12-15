"""Reproject a public Landsat extract to the atlas frame. See research/earth.md.

Requires GDAL with Python bindings, NumPy, Pillow and libwebp. The game
itself reads a single embedded offline tile. No player coordinates are used.
"""
from pathlib import Path
from argparse import ArgumentParser
from urllib.request import urlopen
from hashlib import sha256
from osgeo import gdal
from PIL import Image
import base64
import io
import numpy as np

gdal.UseExceptions()
gdal.SetConfigOption('GTIFF_SRS_SOURCE','EPSG')
url='https://raw.githubusercontent.com/YunzheZhu/STA_208_Final_RS_Classification/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data/LC08_CU_002008_20210625_20210709_C01_V01_SRB'
checks=[
    'e94d9cfcd50b1f5fc7a71a6f0590b29f36b3d93d49a6fefb510036528a8fb9c1',
    'b4d4dd27fb03b34eb2c82eff3885663804b0e7b4db42cce48f0c18eb9a5404da',
    'ac972b8cb77c4d8b3b0aceb42b2d38878930e0fc4eff6541e2fe9110e1fd8dc0',
    'f30fcc34d2487276907c59b86bffe6bb578cf339b3f18c4103dbe17acb48ad06'
]
parser=ArgumentParser(description=__doc__)
parser.add_argument('--cache',type=Path,required=True)
parser.add_argument('--output',type=Path,default=Path(__file__).resolve().parents[1]/'src/landsat.js')
parser.add_argument('--preview',type=Path)
args=parser.parse_args()
args.cache.mkdir(parents=True,exist_ok=True)

# Exact inverse of the hydrography projection in tests/earth_data.py
def bounds(x,y):
    return (6758750+(x-52)/(.195*.095),1992338+(1368-(y-114)/.095)/.195)
extent=(*bounds(0,460),*bounds(650,0))
bands=[]
for i,checksum in enumerate(checks,2):
    path=args.cache/f'srb{i}.tif'
    if not path.exists():
        with urlopen(url+str(i)+'_clip.tif',timeout=120) as f:
            data=f.read()
        if sha256(data).hexdigest()!=checksum:raise ValueError(path)
        path.write_bytes(data)
    if sha256(path.read_bytes()).hexdigest()!=checksum:raise ValueError(path)
    scene=gdal.Warp('',str(path),format='MEM',dstSRS='EPSG:2226',outputBounds=extent,
                    width=650,height=460,resampleAlg='bilinear',errorThreshold=0)
    image,alpha=scene.ReadAsArray()
    assert alpha.min()>0
    bands.append(image.astype(float))

blue,green,red,nir=bands
# Cartographic stretch. Use NIR to distinguish vegetation and dark water.
growth=np.clip(((nir-red)/(nir+red)-.2)*1.9,0,1)
water=np.clip((green-nir+160)/300,0,1)
rgb=np.stack([red*.116+9,green*.13+9,blue*.18+4],axis=-1)
rgb=np.clip(rgb,12,233)
rgb+=growth[:,:,None]*[-20,26,-16]
rgb=rgb*(1-.8*water[:,:,None])+water[:,:,None]*[18,69,84]
tile=Image.fromarray(np.uint8(np.clip(rgb,0,255)))
if args.preview:tile.save(args.preview)
out=io.BytesIO()
tile.save(out,'WEBP',quality=88,method=6)
src=base64.b64encode(out.getvalue()).decode()
args.output.write_text('// Landsat 8 data courtesy of USGS. June 25, 2021. See scripts/landsat.py.\n'
                       'export const localRelief="data:image/webp;base64,'+src+'"\n')
print('USGS Landsat 8 ·',len(src),'base64 bytes')
