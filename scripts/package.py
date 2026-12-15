"""Make a reproducible, self-contained download without any build prerequisites for players."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import os

root = Path(__file__).resolve().parents[1]
files = [root / 'START-HERE.txt', root / 'dist' / 'Ants-of-Earth.html', root / 'play.py']
files += [root / 'server' / name for name in ('index.js', 'region.js', 'orchard.js', 'field.js', 'habitat.js', 'harvest.js', 'corridor.js', 'compact.js')]
def member(path):
    return 'Ants of Earth/' + ('server/' if path.parent.name == 'server' else '') + path.name

out = root / 'play'  / 'Ants-of-Earth.zip'
out.parent.mkdir(exist_ok=True)
temp = out.with_suffix('.zip.tmp')
with ZipFile(temp, 'w') as archive:
    for path in files:
        entry = ZipInfo(member(path))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(temp) as archive:
    for path in files:
        if archive.read(member(path)) != path.read_bytes():
            raise ValueError(f'Archive copy of {path.name} differs')
os.replace(temp, out)
print(out.name, sha256(out.read_bytes()).hexdigest())
