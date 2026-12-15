"""Rebuild src/geography.js using verified public-domain atlas data.

python tests/earth_data.py --cache /tmp/earth-source
Requires Python 3, NumPy, Pillow with WebP and pyshp. Hashes pin all
source bytes before transformation. Reused data stay outside the repo.
"""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import tempfile
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageEnhance
import shapefile


EARTH='https://raw.githubusercontent.com/nvkelso/natural-earth-raster/f04832c819e7a203d159dffe93cd9245332d6b33/'
RIVER='https://raw.githubusercontent.com/DOI-BOR/American-WTMP-Study/2208e13e65096fbf122fc99e9a32fa05cf5af25f/maps/'
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--cache',type=Path,default=Path(tempfile.gettempdir())/'earth-source')
parser.add_argument('--output',type=Path,default=ROOT/'src/geography.js')
args=parser.parse_args()
args.cache.mkdir(exist_ok=True,parents=True)


def verify(path,expected):
    actual=hashlib.sha256(path.read_bytes()).hexdigest()
    if actual!=expected:
        raise ValueError(f'Unexpected SHA256 for {path}: {actual}')


def raster(name,level,start,end,width,checksum):
    # These particular TIFFs have a single uncompressed RGB strip. Pinned
    # offsets avoid fetching the whole 700 MB 10m raster for a 15° band.
    path=args.cache/(name+'.rgb')
    if not path.exists():
        url=EARTH+level+'m_rasters/'+name+'/'+name+'.tif'
        block=8*1024*1024
        tmp=path.with_suffix('.part')
        with tmp.open('wb') as fp:
            for i in range(start,end,block):
                j=min(i+block,end)
                req=Request(url,headers={'Range':f'bytes={i}-{j-1}'})
                with urlopen(req,timeout=120) as response:
                    if response.status!=206 or not response.headers['Content-Range'].startswith(f'bytes {i}-{j-1}/'):
                        raise ValueError('Source did not return the requested byte range')
                    fp.write(response.read())
        verify(tmp,checksum)
        tmp.replace(path)
    verify(path,checksum)
    return np.memmap(path,mode='r',dtype='uint8').reshape((-1,width,3))


def shapes(name,checks):
    for ext,checksum in zip(['shp','shx','dbf','prj'],checks):
        path=args.cache/(name+'.'+ext)
        if not path.exists():
            with urlopen(RIVER+path.name,timeout=60) as f:
                path.write_bytes(f.read())
        verify(path,checksum)
    return shapefile.Reader(str(args.cache/name),encoding='latin1')


def hydrography():
    water=shapes('AMR_NHD_waterbody',[
       'b5c60dc484ca3840bdd0c533d7e8e36914f729ebc8b3d61ecda7661d76328d34',
       'beaeffc523cc381c5a8ced9df37a28d02be8a89ec7e62d9bf9b3a4d27baa0d2f',
       '5e79561c34430412dcae02598dc298755b74e3d51ca7c8e212855bb5277dd9e5',
       '99f3b93bf120154936e539eb9e3d5b51b1a6dde960f8fc8ee3255c834e923aaa'])
    flow=shapes('AMR_NHD_flow',[
       '4f574344d7a0d59bec202cc1328050de9e5c42ee034c0339cd72cc0f314302aa',
       '74bc777088d4652e33372695e3babe6037ed5bb8e5dbc5ded962ae6e55800c54',
       '00caefd44e0d51bdfad6af1e9509036f513661fbeb861050ebc3b65a0c073564',
       '99f3b93bf120154936e539eb9e3d5b51b1a6dde960f8fc8ee3255c834e923aaa'])
    def coords(x,y):
        return (round(52+(x-6758750)*.195*.095,1),
                round(114+(1368+(1992338-y)*.195)*.095,1))
    def lines(layer,name,close):
        d=''
        for feature in layer.iterShapeRecords():
            if feature.record.gnis_name!=name:
                continue
            shp=feature.shape
            x1,y1,x2,y2=shp.bbox
            left,bottom=coords(x1,y1)
            right,top=coords(x2,y2)
            if min(right,bottom)<-25 or left>675 or top>485:
                continue
            ends=list(shp.parts)+[len(shp.points)]
            for i,j in zip(ends,ends[1:]):
                coords_list=[]
                for point in shp.points[i:j]:
                    x,y=coords(*point[:2])
                    if coords_list and (x-coords_list[-1][0])**2+(y-coords_list[-1][1])**2<.25:
                        continue
                    coords_list.append((x,y))
                if len(coords_list)>1:
                    d+='M'+'L'.join(f'{x:g} {y:g}' for x,y in coords_list)+('Z' if close else '')
        return d
    return lines(flow,'American River',False),lines(water,'Lake Natoma',True)


def encode(im,quality):
    out=io.BytesIO()
    ImageEnhance.Color(im).enhance(1.26).save(out,'WEBP',quality=quality,method=6)
    return 'data:image/webp;base64,'+base64.b64encode(out.getvalue()).decode()


def america():
    img=raster('NE1_50M_LC_SR_W','50',21714,174981714,10800,
               'b04b37cb753ff44821088720e36ec0b41a020ca85f3f72e34a752846b77286ba')
    # Inverse orthographic centered at 90° W, equator. Supersampling removes
    # color speckle in compressed high latitudes and the planet's limb.
    y,x=np.mgrid[0:1472,0:1472]
    y=1-(y+.5)/736
    x=(x+.5)/736-1
    lon=np.arctan2(x,np.sqrt(np.maximum(0,1-y*y-x*x)))
    src_x=np.clip(((90+np.degrees(lon))*30).astype(int),0,10799)
    src_y=np.clip(((90-np.degrees(np.arcsin(y)))*30).astype(int),0,5399)
    return encode(Image.fromarray(img[src_y,src_x]).resize((736,736),Image.Resampling.LANCZOS),82)


def california():
    img=raster('NE1_HR_LC_SR_W','10',174981690,233301690,21600,
               '1fb3d4005250bf7f016b7c80270688db78e7a306cae08f7bef2db9f780a9ba93')
    # 60 samples per degree. Crop to the existing California vector frame.
    left=(180-121.27-264/29)*60
    top=(45-38.64-181/36.8)*60
    bounds=(left,top,left+650/29*60,top+460/36.8*60)
    im=Image.fromarray(img[:,2700:4800])
    return encode(im.resize((1105,782),Image.Resampling.LANCZOS,
                            box=(bounds[0]-2700,top,bounds[2]-2700,bounds[3])),78)


river,lake=hydrography()
values={'americanRiver':river,'lakeNatoma':lake,'globeRelief':america(),'stateRelief':california()}
args.output.write_text('// Generated by tests/earth_data.py. See research/earth.md for sources and reuse.\n'+
                       ''.join('export const '+name+'='+json.dumps(value)+'\n' for name,value in values.items()))
print(args.output,args.output.stat().st_size,'bytes')
