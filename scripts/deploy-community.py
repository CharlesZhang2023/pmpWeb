"""Run on the existing host: python3 deploy-community.py RELEASE_DIR COMMIT.

Preserves the persistent mount and environment. Backs up data and retains the
previous container. Credentials are passed only through subprocess stdin.
"""
import datetime
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

release = pathlib.Path(sys.argv[1]).resolve()
commit = sys.argv[2]
root = pathlib.Path('/home/ubuntu/apps/pmpWeb-community')
assert release.parent == root / 'releases' and release.name == commit
old = json.loads(subprocess.check_output(['docker', 'inspect', 'pmpweb']))[0]
assert [(m['Source'], m['Destination']) for m in old['Mounts']] == [(str(root / 'data'), '/data')]
assert old['HostConfig']['PortBindings'] == {'3001/tcp': [{'HostIp': '127.0.0.1', 'HostPort': '3001'}]}
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
backup = root / 'backups' / (stamp + '-' + commit)
backup.mkdir(parents=True, mode=0o700)
subprocess.run(['tar', '-czf', str(backup / 'data.tar.gz'), '-C', str(root), 'data'], check=True)
(backup / 'data.tar.gz').chmod(0o600)
before = (root / 'data/content.json').read_bytes()
(backup / 'content.json').write_bytes(before)
(backup / 'content.json').chmod(0o600)
image = 'pmpweb:' + commit
subprocess.run(['docker', 'build', '-f', 'Dockerfile.community', '-t', image, '.'], cwd=release, check=True)
environment = [e for e in old['Config']['Env'] if not e.startswith('TRUST_PROXY=')]
# Deployment preflight verifies OpenResty overwrites X-Real-IP and port is loopback-only.
environment.append('TRUST_PROXY=true')
rollback = 'pmpweb-rollback-' + stamp
subprocess.run(['docker', 'stop', 'pmpweb'], check=True)
subprocess.run(['docker', 'rename', 'pmpweb', rollback], check=True)
try:
    subprocess.run(['docker', 'run', '-d', '--name', 'pmpweb', '--restart', old['HostConfig']['RestartPolicy']['Name'],
                    '-p', '127.0.0.1:3001:3001', '-v', str(root / 'data') + ':/data',
                    '--label', 'pmpweb.commit=' + commit, '--label', 'pmpweb.release=community',
                    '--env-file', '/dev/stdin', image], input='\n'.join(environment) + '\n', text=True, check=True)
    for attempt in range(20):
        try:
            with urllib.request.urlopen('http://127.0.0.1:3001/api/content', timeout=3) as response:
                assert response.status == 200
            break
        except Exception:
            if attempt == 19:
                raise
            time.sleep(1)
    assert (root / 'data/content.json').read_bytes() == before, 'Persistent content unexpectedly changed'
except Exception:
    subprocess.run(['docker', 'stop', 'pmpweb'], check=False)
    subprocess.run(['docker', 'rename', 'pmpweb', 'pmpweb-failed-' + stamp], check=False)
    subprocess.run(['docker', 'rename', rollback, 'pmpweb'], check=True)
    subprocess.run(['docker', 'start', 'pmpweb'], check=True)
    raise
print(json.dumps({'deployed': commit, 'backup': str(backup), 'rollback': rollback, 'persistentData': 'unchanged'}))
