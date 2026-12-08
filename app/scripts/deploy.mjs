// Publishes dist/ to the gh-pages branch of `origin` (GitHub Pages serves that branch root).
// Run through `npm run deploy`, which builds first. Needs push access to origin.
//
// If your git credentials belong to a different GitHub account than the repo owner, pass the
// right token for this one command: GH_TOKEN=$(gh auth token --user <owner>) npm run deploy
import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const dist = resolve('dist')
if (!existsSync(join(dist, 'index.html'))) throw new Error('dist/index.html missing: run `npm run build` first')

const run = (cwd, args, opts = {}) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts }).trim()

const origin = run(process.cwd(), ['remote', 'get-url', 'origin'])
const name = run(process.cwd(), ['config', 'user.name'])
const email = run(process.cwd(), ['config', 'user.email'])
const sourceSha = run(process.cwd(), ['rev-parse', '--short', 'HEAD'])

// With GH_TOKEN set, let `gh` answer git's credential prompt (the token never touches a URL or file).
const auth = process.env.GH_TOKEN
  ? ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential']
  : []

const stage = mkdtempSync(join(tmpdir(), 'volt-gh-pages-'))
try {
  run(stage, ['init', '-q'])
  run(stage, ['remote', 'add', 'origin', origin])
  let hasBranch = true
  try {
    // First deploy: the branch does not exist yet, so this fails quietly and we start an orphan branch.
    run(stage, [...auth, 'fetch', '-q', '--depth', '1', 'origin', 'gh-pages'], { stdio: 'pipe' })
    run(stage, ['checkout', '-q', '-b', 'gh-pages', 'FETCH_HEAD'])
  } catch {
    hasBranch = false
    run(stage, ['checkout', '-q', '--orphan', 'gh-pages'])
  }

  // Replace the branch contents with the fresh build.
  for (const f of readdirSync(stage)) if (f !== '.git') rmSync(join(stage, f), { recursive: true, force: true })
  cpSync(dist, stage, { recursive: true })
  // GitHub Pages answers unknown paths with 404.html; serving the app shell there lets deep
  // links survive a hard reload (the router then renders the right screen).
  copyFileSync(join(stage, 'index.html'), join(stage, '404.html'))
  // No Jekyll processing: serve every file as is.
  writeFileSync(join(stage, '.nojekyll'), '')

  run(stage, ['add', '-A'])
  if (hasBranch && run(stage, ['status', '--porcelain']) === '') {
    console.log('gh-pages is already up to date.')
  } else {
    const env = {
      ...process.env,
      GIT_AUTHOR_NAME: name,
      GIT_AUTHOR_EMAIL: email,
      GIT_COMMITTER_NAME: name,
      GIT_COMMITTER_EMAIL: email,
    }
    run(stage, ['commit', '-q', '-m', `feat: deploy build of ${sourceSha}`], { env })
    run(stage, [...auth, 'push', '-q', 'origin', 'gh-pages'])
    console.log(`Published ${sourceSha} to gh-pages.`)
  }
} finally {
  rmSync(stage, { recursive: true, force: true })
}
