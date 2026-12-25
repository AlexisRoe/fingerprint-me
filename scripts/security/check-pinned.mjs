#!/usr/bin/env node
/*
 * Fails if a dependency, tool, GitHub Action or container image is not pinned to one exact version.
 *
 *   npm run check:pinned
 *   node scripts/security/check-pinned.mjs [folder]
 *
 * Taken over from minerva-ui-lib, which also uses pnpm. The one difference: a local action may be written as `$/`,
 * GitHub's form for "from the root of this repository", because it runs from the same commit as the workflow.
 *
 * Only reads files. No dependencies, no network. Exit code: 0 pinned, 1 not pinned.
 *
 * peerDependencies are the exception. They install nothing by themselves. They say which versions
 * a library works with, so they must stay ranges. Unlimited ranges such as "*" are still refused.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? '.')
const SKIP = new Set(['node_modules', '.git', 'dist', 'storybook-static', 'coverage'])
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
const problems = []

function* walk(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) yield* walk(path)
    } else if (entry.isFile()) yield path
  }
}

const name = (path) => relative(root, path).replaceAll('\\', '/')
const report = (path, message) => problems.push(`${name(path)}: ${message}`)

/*
 * "workspace:" is code from this repository. "catalog:" is checked in pnpm-workspace.yaml.
 * "file:.pack/<name>.tgz" is this repository's own package, packed by scripts/check-consumer.ts;
 * its lockfile records the tarball's integrity. Only that exact form is accepted.
 */
function isPinned(version) {
  if (/^(workspace|catalog):/.test(version)) return true
  if (/^file:\.pack\/[\w.-]+\.tgz$/.test(version)) return true
  const alias = /^npm:(?:@[^/]+\/)?[^@]+@(.+)$/.exec(version)
  return EXACT.test(alias ? alias[1] : version)
}

function checkManifest(path) {
  const manifest = JSON.parse(readFileSync(path, 'utf8'))
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const [dependency, version] of Object.entries(manifest[field] ?? {})) {
      if (!isPinned(version)) report(path, `${field} > ${dependency} is "${version}"`)
    }
  }
  for (const [dependency, version] of Object.entries(manifest.peerDependencies ?? {})) {
    if (/^(\*|x|latest|)$/i.test(version.trim()) || /^>=?\s*[\d.]+$/.test(version.trim())) {
      report(path, `peerDependencies > ${dependency} is "${version}", which has no upper limit`)
    }
  }
  if (manifest.packageManager && !/^[a-z]+@\d+\.\d+\.\d+/.test(manifest.packageManager)) {
    report(path, `packageManager is "${manifest.packageManager}"`)
  }
}

/* Reads only the simple "name: version" lines below catalog, catalogs and overrides. */
function checkWorkspace(path) {
  let section = ''
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const text = line.replace(/\s+#.*$/, '').trimEnd()
    if (text === '' || text.trimStart().startsWith('#')) continue
    if (!/^\s/.test(text)) section = text.split(':')[0]
    else if (['catalog', 'catalogs', 'overrides'].includes(section)) {
      const match = /^\s+(['"]?)(.+?)\1:\s+(['"]?)(.+?)\3$/.exec(text)
      if (match && match[4] !== '-' && !isPinned(match[4])) report(path, `${section} > ${match[2]} is "${match[4]}"`)
    }
  }
}

/* The Playwright image holds the test browsers, so its tag must match the installed Playwright. */
function playwrightVersion() {
  const [workspace, manifest] = ['pnpm-workspace.yaml', 'package.json'].map((file) => {
    const path = join(root, file)
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined
  })
  const { dependencies, devDependencies } = JSON.parse(manifest ?? '{}')
  const direct = devDependencies?.playwright ?? dependencies?.playwright
  if (direct && EXACT.test(direct)) return direct
  return /^\s+(['"]?)playwright\1:\s+(['"]?)([^\s'"#]+)\2/m.exec(workspace ?? '')?.[3]
}

function checkImage(path, line, image) {
  if (!/@sha256:[0-9a-f]{64}$/.test(image)) report(path, `line ${line} uses image ${image}, not a full sha256 digest`)
  const tag = /^mcr\.microsoft\.com\/playwright(?::v([^-@]+))?/.exec(image)
  const wanted = playwrightVersion()
  if (tag && tag[1] !== wanted) {
    report(path, `line ${line} uses the Playwright image ${tag[1] ?? 'without a version'}, but this project has ${wanted}`)
  }
}

function checkWorkflow(path) {
  readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .forEach((line, index) => {
      const uses = /^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/.exec(line)?.[1]
      if (uses && !/^(?:\.|\$)\//.test(uses) && !/@[0-9a-f]{40}$/.test(uses) && !/@sha256:[0-9a-f]{64}$/.test(uses)) {
        report(path, `line ${index + 1} uses ${uses}, not a full commit SHA`)
      }
      const image = /^\s*(?:-\s+)?(?:image|container):\s*['"]?([^\s'"#]+)/.exec(line)?.[1]
      if (image) checkImage(path, index + 1, image)
      if (/^\s*runs-on:.*-latest/.test(line)) report(path, `line ${index + 1} uses a "-latest" runner`)
    })
}

for (const path of walk(root)) {
  const file = name(path)
  if (/(^|\/)package\.json$/.test(file)) checkManifest(path)
  else if (/(^|\/)pnpm-workspace\.yaml$/.test(file)) checkWorkspace(path)
  else if (/^\.github\/.*\.ya?ml$/.test(file)) checkWorkflow(path)
}
/* A project that names pnpm needs pnpm's lockfile. Without a name, npm's counts as well. */
const manager = existsSync(join(root, 'package.json')) ? JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).packageManager : undefined
const any = (...files) => files.some((file) => existsSync(join(root, file)))
const usesNpm =
  manager === undefined
    ? !any('pnpm-lock.yaml', 'pnpm-workspace.yaml') && any('package-lock.json', 'npm-shrinkwrap.json', '.npmrc')
    : manager.startsWith('npm@')
const lockfiles = usesNpm ? ['package-lock.json', 'npm-shrinkwrap.json'] : ['pnpm-lock.yaml']
if (existsSync(join(root, 'package.json')) && !any(...lockfiles)) {
  problems.push(`${lockfiles[0]} is missing. It pins everything your dependencies bring along.`)
}

if (problems.length > 0) {
  console.error(
    `Not pinned:\n- ${problems.join('\n- ')}\n\nUse exact versions such as "1.2.3". Add packages with: ${usesNpm ? 'npm install' : 'pnpm add'} --save-exact <name>`,
  )
  process.exitCode = 1
} else console.log('Everything is pinned.')
