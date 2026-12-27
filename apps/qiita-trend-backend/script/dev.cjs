const { rmSync } = require('node:fs')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')

const appRoot = path.resolve(__dirname, '..')
const tscPath = path.resolve(
  path.dirname(require.resolve('typescript')),
  '..',
  'bin',
  'tsc',
)
const swcPath = require.resolve('@swc/cli/bin/swc.js')

const run = (args) => {
  const result = spawnSync(process.execPath, args, {
    cwd: appRoot,
    stdio: 'inherit',
  })

  if (result.error) {
    throw result.error
  }

  return result.status ?? 1
}

const typecheckStatus = run([
  tscPath,
  '--project',
  path.join(appRoot, 'tsconfig.build.json'),
  '--noEmit',
  '--incremental',
  'false',
])

if (typecheckStatus !== 0) {
  process.exit(typecheckStatus)
}

rmSync(path.join(appRoot, 'dist'), { recursive: true, force: true })

const initialCompileStatus = run([
  swcPath,
  'src',
  '--out-dir',
  'dist/src',
  '--strip-leading-paths',
  '--ignore',
  '**/*test.ts',
  '--ignore',
  '**/*.d.ts',
  '--config-file',
  '.swcrc',
])

if (initialCompileStatus !== 0) {
  process.exit(initialCompileStatus)
}

const children = [
  spawn(
    process.execPath,
    [
      swcPath,
      'src',
      '--out-dir',
      'dist/src',
      '--strip-leading-paths',
      '--ignore',
      '**/*test.ts',
      '--ignore',
      '**/*.d.ts',
      '--config-file',
      '.swcrc',
      '--watch',
    ],
    { cwd: appRoot, stdio: 'inherit' },
  ),
  spawn(
    process.execPath,
    [
      tscPath,
      '--project',
      path.join(appRoot, 'tsconfig.build.json'),
      '--noEmit',
      '--incremental',
      'false',
      '--watch',
      '--preserveWatchOutput',
    ],
    { cwd: appRoot, stdio: 'inherit' },
  ),
  spawn(process.execPath, ['--watch', path.join(__dirname, 'start.cjs')], {
    cwd: appRoot,
    stdio: 'inherit',
  }),
]

let stopping = false

const stop = (exitCode) => {
  if (stopping) {
    return
  }

  stopping = true
  for (const child of children) {
    child.kill()
  }
  process.exitCode = exitCode
}

for (const child of children) {
  child.on('error', (error) => {
    console.error(error)
    stop(1)
  })
  child.on('exit', (code, signal) => {
    if (!stopping) {
      stop(code ?? (signal === null ? 0 : 1))
    }
  })
}

process.on('SIGINT', () => stop(130))
process.on('SIGTERM', () => stop(143))