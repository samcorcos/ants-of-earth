"""Verify public NBI pins in the offline Landsat and NHD frame."""
from argparse import ArgumentParser
from csv import DictReader
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from osgeo import osr

osr.UseExceptions()
root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--cache', type=Path, required=True)
args = parser.parse_args()
args.cache.mkdir(parents=True, exist_ok=True)
path = args.cache/'CA19.txt'
url = 'https://raw.githubusercontent.com/EthanHolleman/pyBridgeInv/4124a658fe26a5504158947f3c0007741e05fce0/tests/test_data/CA19.txt'
data = path.read_bytes() if path.exists() else urlopen(url, timeout=90).read()
if sha256(data).hexdigest() != '5354e3af5fd81068709079b1a85b46c29a99eb756e56da7e89d4dfa428a68a7f':
    raise ValueError('Expected California 2019 National Bridge Inventory')
if not path.exists():
    path.write_bytes(data)

def crs(code):
    ref = osr.SpatialReference()
    ref.ImportFromEPSG(code)
    ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return ref

def dms(x):
    return int(x[:-6])+int(x[-6:-4])/60+int(x[-4:])/360000

tr = osr.CoordinateTransformation(crs(4326), crs(2226))
points = {'24C0100': 'AMERICAN RIVER', '24C0189': 'FOLSOM SOUTH CANAL', '24 0168': 'U.S. HIGHWAY 50'}
source = (root/'src/hazel.js').read_text().splitlines()
with path.open(encoding='latin-1') as f:
    for row in DictReader(f, quotechar="'"):
        bridge = row['STRUCTURE_NUMBER_008'].strip()
        if bridge not in points:
            continue
        assert row['FEATURES_DESC_006A'].strip() == points.pop(bridge)
        assert row['FACILITY_CARRIED_007'].startswith('HAZEL')
        x, y, _ = tr.TransformPoint(-dms(row['LONG_017']), dms(row['LAT_016']))
        u = round(52+(x-6758750)*.195*.095, 4)
        v = round(114+(1368+(1992338-y)*.195)*.095, 4)
        print(bridge, u, v)
        assert any(f"id:'{bridge}'" in line and f'x:{u},y:{v}' in line for line in source)
assert not points
