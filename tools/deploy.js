// Publishes dist/ to the gh-pages branch, which GitHub Pages serves at themuseum.dev.
// Usage: npm run deploy (tests and builds first)
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim(),
  own = (key) => git(['config', key]),
  remote = git(['remote', 'get-url', 'origin']),
  version = git(['rev-parse', '--short', 'HEAD']);

// a throwaway repository with a single commit: the history that matters is in main
git(['init', '-q', '-b', 'gh-pages'], 'dist');
try {
  git(['add', '-A'], 'dist');
  const who = ['-c', `user.name=${own('user.name')}`, '-c', `user.email=${own('user.email')}`];
  git([...who, 'commit', '-q', '-m', `Publish ${version}`], 'dist');
  git(['push', '-q', '--force', remote, 'gh-pages'], 'dist');
} finally {
  rmSync('dist/.git', { recursive: true, force: true });
}
console.log(`${version} is on its way to https://themuseum.dev`);
