const { spawn } = require('node:child_process')

const launcherPath = require.resolve('infisicalLauncher/dist/index.cjs')
const child = spawn(process.execPath, [launcherPath, ...process.argv.slice(2)], {
  cwd: process.cwd(),
  stdio: 'inherit',
})

child.on('error', (error) => {
  console.error(error)
  process.exitCode = 1
})

child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal === null ? 0 : 1)
})

process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))