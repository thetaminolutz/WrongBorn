// Puts a finished video into the app: the film, a small picture and its description go to the branch "videos" of the repository,
// where the app finds them (lib/videos.js). That branch has only ever one commit with the newest KEEP videos, so it never grows and
// nobody who clones the main branch has to load it.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const KEEP = 35, // a week at five a day
  BRANCH = 'videos';
module.exports = function upload(name, story, plan, D) {
  const mp4 = path.join(D, name + '.mp4'); if (!fs.existsSync(mp4)) throw new Error(`There is no film yet: node film/make.js ${name} film`);
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'wrongborn-')), git = (args, more = {}) => execFileSync('git', args, { cwd: T, encoding: 'utf8', maxBuffer: 1e9, stdio: ['pipe', 'pipe', 'pipe'], ...more }).trim();
  const run = (args) => { for (let i = 0; ; i++) try { return git(args); } catch (e) { if (i === 3) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * 2 ** i); } }; // the network: four tries
  try {
    const url = git(['remote', 'get-url', 'origin'], { cwd: __dirname }), old = (run(['ls-remote', url, 'refs/heads/' + BRANCH]).split(/\s/)[0]) || '';
    git(['init', '-q']); git(['remote', 'add', 'origin', url]);
    let list = [];
    if (old) { git(['config', 'remote.origin.promisor', 'true']); git(['config', 'remote.origin.partialclonefilter', 'blob:none']); run(['fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', BRANCH]); git(['read-tree', 'FETCH_HEAD']); list = JSON.parse(run(['show', 'FETCH_HEAD:videos.json'])); }
    const jpg = path.join(T, name + '.jpg'), [a, b] = plan.shots[Math.min(story.cover ?? 2, plan.shots.length - 1)]; execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(a + (b - a) * .4), '-i', mp4, '-frames:v', '1', '-vf', 'crop=1080:1060:0:50,scale=360:-1', '-q:v', '4', jpg]);
    const now = { id: name, country: story.country, place: story.place || '', text: story.caption, seconds: Math.round(plan.dur), size: fs.statSync(mp4).size, made: fs.statSync(mp4).mtime.toISOString() };
    list = [now, ...list.filter((x) => x.id !== name)].sort((x, y) => (x.made < y.made ? 1 : -1)); const gone = list.splice(KEEP);
    const add = (file, sha) => git(['update-index', '--add', '--cacheinfo', `100644,${sha},${file}`]), hash = (file) => git(['hash-object', '-w', file]);
    add(name + '.mp4', hash(mp4)); add(name + '.jpg', hash(jpg)); add('videos.json', git(['hash-object', '-w', '--stdin'], { input: JSON.stringify(list, null, 1) + '\n' }));
    for (const x of gone) git(['update-index', '--force-remove', x.id + '.mp4', x.id + '.jpg']);
    const commit = git(['commit-tree', git(['write-tree', '--missing-ok']), '-m', `The newest videos for the app\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`]);
    run(['push', '-q', `--force-with-lease=refs/heads/${BRANCH}:${old}`, 'origin', `${commit}:refs/heads/${BRANCH}`]);
    if (run(['ls-remote', url, 'refs/heads/' + BRANCH]).split(/\s/)[0] !== commit) throw new Error('The upload did not arrive.');
    console.log(`in the app: ${list.map((x) => x.id).join(', ')}`);
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
};
