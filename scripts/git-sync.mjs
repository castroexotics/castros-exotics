import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const OWNER = 'castroexotics';
const REPO = 'castros-exotics';
const BRANCH = 'main';
const REMOTE_URL = `https://github.com/${OWNER}/${REPO}.git`;

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_DIR = path.resolve(SCRIPT_DIR, '..');

function resolveBinary(candidates, fallback) {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return fallback;
}

const LOCAL_APP_DATA = process.env.LOCALAPPDATA || '';
const GIT = resolveBinary(
  [
    path.join(
      LOCAL_APP_DATA,
      'Microsoft',
      'WinGet',
      'Packages',
      'Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe',
      'cmd',
      'git.exe',
    ),
    'C:\\Program Files\\Git\\cmd\\git.exe',
  ],
  'git',
);
const GH = resolveBinary(
  [
    path.join(LOCAL_APP_DATA, 'Programs', 'gh', 'bin', 'gh.exe'),
    'C:\\Program Files\\GitHub CLI\\gh.exe',
  ],
  'gh',
);

const ACTION = (process.argv[2] || '').toLowerCase();
const REPO_DIR = process.argv[3] || DEFAULT_REPO_DIR;

function gitOut(args) {
  return execFileSync(GIT, args, { cwd: REPO_DIR, encoding: 'utf8' }).trim();
}

function getGhToken() {
  return execFileSync(GH, ['auth', 'token'], { encoding: 'utf8' }).trim();
}

function authHeader(token) {
  return 'Basic ' + Buffer.from(`x-access-token:${token}`).toString('base64');
}

function pktLine(str) {
  const buf = Buffer.from(str, 'utf8');
  const len = (buf.length + 4).toString(16).padStart(4, '0');
  return Buffer.concat([Buffer.from(len, 'ascii'), buf]);
}

async function getRemoteMainSha(token) {
  const res = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'castros-git-sync',
    },
  });
  if (res.status === 404) return '0'.repeat(40);
  if (!res.ok) throw new Error(`GitHub ref lookup failed: HTTP ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.object?.sha || '0'.repeat(40);
}

function extractPackFromUploadPackResponse(buf) {
  const packChunks = [];
  let offset = 0;
  let sawSideband = false;

  while (offset + 4 <= buf.length) {
    const lenHex = buf.subarray(offset, offset + 4).toString('ascii');
    if (!/^[0-9a-f]{4}$/i.test(lenHex)) break;
    const len = parseInt(lenHex, 16);
    offset += 4;
    if (len === 0) continue;
    if (len < 4 || offset + (len - 4) > buf.length) break;
    const payload = buf.subarray(offset, offset + len - 4);
    offset += len - 4;

    if (payload.length > 0 && (payload[0] === 1 || payload[0] === 2 || payload[0] === 3)) {
      if (payload[0] === 1) {
        sawSideband = true;
        packChunks.push(payload.subarray(1));
      } else if (payload[0] === 3) {
        throw new Error(`Remote git-upload-pack error: ${payload.subarray(1).toString('utf8')}`);
      }
    }
  }

  if (sawSideband && packChunks.length > 0) {
    return Buffer.concat(packChunks);
  }
  const packIdx = buf.indexOf(Buffer.from('PACK', 'ascii'));
  return packIdx >= 0 ? buf.subarray(packIdx) : null;
}

async function pullMain() {
  const token = getGhToken();
  const localSha = gitOut(['rev-parse', 'HEAD']);
  const remoteSha = await getRemoteMainSha(token);
  console.log(`Local HEAD:  ${localSha}`);
  console.log(`Remote main: ${remoteSha}`);

  if (localSha === remoteSha) {
    gitOut(['update-ref', `refs/remotes/origin/${BRANCH}`, remoteSha]);
    console.log('Already up to date with origin/main.');
    return;
  }

  const isAncestor = spawnSync(GIT, ['merge-base', '--is-ancestor', remoteSha, localSha], {
    cwd: REPO_DIR,
  });
  if (isAncestor.status === 0) {
    gitOut(['update-ref', `refs/remotes/origin/${BRANCH}`, remoteSha]);
    console.log('Local branch is already ahead of origin/main.');
    return;
  }

  const reqBody = Buffer.concat([
    pktLine(`want ${remoteSha} side-band-64k ofs-delta\n`),
    Buffer.from('0000', 'ascii'),
    pktLine(`have ${localSha}\n`),
    pktLine('done\n'),
  ]);

  const res = await fetch(`${REMOTE_URL}/git-upload-pack`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-git-upload-pack-request',
      Accept: 'application/x-git-upload-pack-result',
      Authorization: authHeader(token),
      'User-Agent': 'git/2.56.1',
    },
    body: reqBody,
  });

  if (!res.ok) {
    throw new Error(`git-upload-pack failed: HTTP ${res.status} ${await res.text()}`);
  }

  const rawBuf = Buffer.from(await res.arrayBuffer());
  const packBuf = extractPackFromUploadPackResponse(rawBuf);
  if (!packBuf || packBuf.length < 12 || packBuf.subarray(0, 4).toString('ascii') !== 'PACK') {
    throw new Error(`Invalid packfile received from GitHub (${rawBuf.length} bytes).`);
  }

  console.log(`Received packfile: ${(packBuf.length / 1024).toFixed(1)} KB`);

  const unpack = spawnSync(GIT, ['unpack-objects'], {
    cwd: REPO_DIR,
    input: packBuf,
    maxBuffer: 256 * 1024 * 1024,
  });
  if (unpack.status !== 0) {
    throw new Error(`git unpack-objects failed: ${unpack.stderr?.toString('utf8')}`);
  }

  gitOut(['update-ref', `refs/remotes/origin/${BRANCH}`, remoteSha]);

  // If local working copy has a file that is already identical to origin/main (e.g., saved via Owner Studio locally + pushed), reset it before ff-merge
  const dirtyFiles = gitOut(['diff', '--name-only'])
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const relFile of dirtyFiles) {
    const diffVsRemote = spawnSync(GIT, ['diff', '--quiet', `refs/remotes/origin/${BRANCH}`, '--', relFile], {
      cwd: REPO_DIR,
    });
    if (diffVsRemote.status === 0) {
      gitOut(['checkout', '--', relFile]);
    }
  }

  const ff = spawnSync(GIT, ['merge', '--ff-only', `refs/remotes/origin/${BRANCH}`], {
    cwd: REPO_DIR,
    encoding: 'utf8',
  });
  if (ff.status === 0) {
    console.log(ff.stdout.trim() || `Fast-forwarded ${BRANCH} to ${remoteSha}`);
  } else {
    const merge = spawnSync(GIT, ['merge', '--no-edit', `refs/remotes/origin/${BRANCH}`], {
      cwd: REPO_DIR,
      encoding: 'utf8',
    });
    if (merge.status !== 0) {
      throw new Error(`git merge failed:\n${merge.stdout}\n${merge.stderr}`);
    }
    console.log(merge.stdout.trim());
  }

  console.log(`Recent commits:\n${gitOut(['log', '-n', '3', '--oneline'])}`);
}

async function pushMain() {
  const token = getGhToken();
  const localSha = gitOut(['rev-parse', 'HEAD']);
  const remoteSha = await getRemoteMainSha(token);
  console.log(`Local HEAD:  ${localSha}`);
  console.log(`Remote main: ${remoteSha}`);

  if (localSha === remoteSha) {
    gitOut(['update-ref', `refs/remotes/origin/${BRANCH}`, localSha]);
    console.log('Already up to date with origin/main.');
    return;
  }

  const packRes = spawnSync(GIT, ['pack-objects', '--stdout', '--revs', '--thin', '--delta-base-offset'], {
    cwd: REPO_DIR,
    input: remoteSha === '0'.repeat(40) ? `${localSha}\n` : `${localSha}\n^${remoteSha}\n`,
    maxBuffer: 256 * 1024 * 1024,
  });

  let packBuf = packRes.stdout;
  if (packRes.status !== 0 || !packBuf || packBuf.length < 12) {
    const revListArgs =
      remoteSha === '0'.repeat(40)
        ? ['rev-list', '--objects', localSha]
        : ['rev-list', '--objects', `${remoteSha}..${localSha}`];
    const revList = execFileSync(GIT, revListArgs, {
      cwd: REPO_DIR,
      maxBuffer: 256 * 1024 * 1024,
    });
    const packFallback = spawnSync(GIT, ['pack-objects', '--stdout'], {
      cwd: REPO_DIR,
      input: revList,
      maxBuffer: 256 * 1024 * 1024,
    });
    if (packFallback.status !== 0) {
      throw new Error(`git pack-objects failed: ${packFallback.stderr?.toString('utf8')}`);
    }
    packBuf = packFallback.stdout;
  }

  console.log(`Generated incremental packfile: ${(packBuf.length / 1024).toFixed(1)} KB`);

  const cmdLine = `${remoteSha} ${localSha} refs/heads/${BRANCH}\0report-status\n`;
  const body = Buffer.concat([pktLine(cmdLine), Buffer.from('0000', 'ascii'), packBuf]);

  const res = await fetch(`${REMOTE_URL}/git-receive-pack`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-git-receive-pack-request',
      Accept: 'application/x-git-receive-pack-result',
      Authorization: authHeader(token),
      'User-Agent': 'git/2.56.1',
    },
    body,
  });

  const text = await res.text();
  console.log(`HTTP status: ${res.status}`);
  console.log(`Server response: ${text}`);
  if (!res.ok || !text.includes(`ok refs/heads/${BRANCH}`)) {
    throw new Error(`Push failed: ${text}`);
  }

  gitOut(['update-ref', `refs/remotes/origin/${BRANCH}`, localSha]);
  console.log(`Successfully pushed ${BRANCH} -> origin/${BRANCH}!`);
}

if (ACTION === 'pull') {
  await pullMain();
} else if (ACTION === 'push') {
  await pushMain();
} else {
  console.error('Usage: node scripts/git-sync.mjs <pull|push> [repoDir]');
  process.exit(1);
}
