"""Mirror a pinned snapshot to a draft release. Run manually on Ubuntu with gh and zstd."""
import concurrent.futures as cf
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess as sp

TAG = 'firefox-models-001'
BASE = 'https://firefox-settings-attachments.cdn.mozilla.net/'
MODELS = json.loads(Path('catalog.json').read_text())
OUT = Path('assets')
OUT.mkdir(exist_ok=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check(data, size, sha):
    if len(data) != size or digest(data) != sha:
        raise ValueError(f'Bad content for {sha}')


def read(part):
    path = part['path']
    if not re.fullmatch(r'main-workspace/translations-models(?:-v2)?/[a-zA-Z0-9._-]+', path):
        raise ValueError(path)
    data = sp.check_output(['curl', '-fsS', '--max-time', '90', '--retry', '2',
                            '--max-filesize', str(part['size']), BASE + path])
    check(data, part['size'], part['sha256'])
    if 'rawSha256' in part:
        data = sp.check_output(['zstd', '-dqfc'], input=data)
        check(data, part['rawSize'], part['rawSha256'])
    return data


def pack(key):
    if not re.fullmatch(r'[A-Za-z-]+_[A-Za-z-]+_[0-9.]+(?:a[0-9]*)?', key):
        raise ValueError(key)
    parts = MODELS[key]['parts']
    order = ['lex', 'model'] + (['vocab'] if 'vocab' in parts else ['srcvocab', 'trgvocab'])
    if set(parts) != set(order):
        raise ValueError(key)
    file = OUT / (key + '.bin.gz')
    with file.open('wb') as stream, gzip.GzipFile(filename='', mode='wb', fileobj=stream, compresslevel=6, mtime=0) as writer:
        for name in order:
            writer.write(read(parts[name]))
    return file


def remote():
    releases = json.loads(sp.check_output(['gh','api','repos/{owner}/{repo}/releases?per_page=100']))
    info = next(r for r in releases if r['tag_name']==TAG)
    if not info['draft']:
        raise RuntimeError('Published releases are immutable for this tool')
    pages = json.loads(sp.check_output(['gh','api','--paginate','--slurp',
        'repos/{owner}/{repo}/releases/'+str(info['id'])+'/assets?per_page=100']))
    return {f['name']:f['digest'] for page in pages for f in page if f['state']=='uploaded'}


def main():
    existing = remote()
    sums = {}
    pending = []
    for key in MODELS:
        filename = key+'.bin.gz'
        if filename in existing:
            sums[filename] = existing[filename]
        else:
            pending.append(key)
    failures = []
    with cf.ThreadPoolExecutor(5) as pool:
        futures = {pool.submit(pack,key):key for key in pending}
        for job in cf.as_completed(futures):
            try:
                file = job.result()
                sha = digest(file.read_bytes())
                sp.run(['gh','release','upload',TAG,str(file)],check=True,timeout=150)
                sums[file.name] = 'sha256:'+sha
                print(len(sums), file.name, flush=True)
                file.unlink()
            except Exception as exc:
                failures.append(futures[job])
                print('Failed',futures[job],str(exc),flush=True)
                if len(failures)>=8:
                    for f in futures:
                        f.cancel()
                    break
    if failures or len(sums)!=len(MODELS):
        raise RuntimeError(failures)
    actual=remote()
    if any(actual.get(name)!=sha or not re.fullmatch('sha256:[0-9a-f]{64}',sha) for name,sha in sums.items()):
        raise RuntimeError('Release digest mismatch')
    checksum=OUT/'SHA256SUMS'
    checksum.write_text(''.join(f'{sha[7:]}  {name}\n' for name,sha in sorted(sums.items())))
    for file in [checksum,Path('LICENSE'),Path('catalog.json')]:
        if file.name not in actual:
            sp.run(['gh','release','upload',TAG,str(file)],check=True)


if __name__ == '__main__':
    main()
