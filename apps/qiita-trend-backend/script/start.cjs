const path = require('node:path')
const { register } = require('tsconfig-paths')

const appRoot = path.resolve(__dirname, '..')
const { compilerOptions } = require(path.join(appRoot, 'tsconfig.json'))

register({
  baseUrl: path.join(appRoot, 'dist'),
  paths: compilerOptions.paths,
})

require(path.join(appRoot, 'dist', 'src', 'main.js'))