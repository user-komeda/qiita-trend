const { rmSync } = require('node:fs')
const { spawnSync } = require('node:child_process')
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

rmSync(path.join(appRoot, 'dist'), { recursive: true, force: true })

const typecheckStatus = run([
  tscPath,
  '--project',
  path.join(appRoot, 'tsconfig.build.json'),
  '--noEmit',
  '--incremental',
  'false',
])

if (typecheckStatus !== 0) {
  process.exitCode = typecheckStatus
} else {
  process.exitCode = run([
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
    '.swcrc-prod',
  ])
}