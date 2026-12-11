#!/usr/bin/env python3
"""Build independent, deterministic ZIP archives using the Python standard library."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, default=root / 'dist')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

for skill in sorted((root / 'skills').iterdir()):
    if not skill.is_dir() or not (skill / 'SKILL.md').is_file():
        continue
    manifest = json.loads((skill / '.claude-plugin/plugin.json').read_text())
    if manifest['name'] != skill.name:
        raise ValueError(f'Plugin name must match independent skill folder: {skill}')
    for required in ['SKILL.md', 'LICENSE', 'README.md']:
        if not (skill / required).is_file():
            raise ValueError(f'Missing independent skill resource: {skill / required}')
    archive = args.output / f'{skill.name}.zip'
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=9) as output:
        for path in sorted(skill.rglob('*')):
            if path.name == '.DS_Store':
                continue
            if path.is_symlink():
                raise ValueError(f'Symlinks are not packaged: {path}')
            if not path.is_file():
                continue
            info = ZipInfo((Path(skill.name) / path.relative_to(skill)).as_posix(), (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            output.writestr(info, path.read_bytes())
    with ZipFile(archive) as check:
        names = check.namelist()
        if check.testzip() is not None or not all(n.startswith(skill.name + '/') for n in names):
            raise ValueError(f'Invalid independent archive: {archive}')
    print(f'{archive}: {len(names)} files, plugin {skill.name} {manifest["version"]}')
