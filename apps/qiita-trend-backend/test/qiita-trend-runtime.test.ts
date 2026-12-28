import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { describe, expect, test } from 'vitest'

type HookName = 'validateProject' | 'setupScriptEnvironment'

interface RuntimeProject {
  cwd: string
  topLevelWorkspace: {
    manifest: {
      name: string
    }
  }
}

type RuntimeHook = (project: RuntimeProject) => void

const require = createRequire(
  path.join(process.cwd(), 'test', 'qiita-trend-runtime.test.ts'),
)
const runtimePlugin =
  require('../../../.yarn/plugins/qiita-trend-runtime.cjs') as {
    factory: (loadModule: (name: string) => unknown) => {
      hooks: Record<HookName, RuntimeHook>
    }
  }

const hooks = runtimePlugin.factory((name) => {
  if (name === 'fs') {
    return require('node:fs')
  }
  if (name === 'path') {
    return require('node:path')
  }
  if (name === '@yarnpkg/fslib') {
    return {
      npath: { fromPortablePath: (portablePath: string) => portablePath },
    }
  }
  throw new Error(`Unexpected module: ${name}`)
}).hooks

const withProject = (
  name: string,
  requiredVersion: string | undefined,
  assertion: (project: RuntimeProject) => void,
): void => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'qiita-trend-runtime-'))

  try {
    if (requiredVersion !== undefined) {
      writeFileSync(path.join(cwd, '.nvmrc'), requiredVersion)
    }

    assertion({
      cwd,
      topLevelWorkspace: {
        manifest: { name },
      },
    })
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

describe.each<HookName>(['validateProject', 'setupScriptEnvironment'])(
  '%s hook',
  (hookName) => {
    const hook = hooks[hookName]

    test('skips the dlx temporary project when it has no .nvmrc', () => {
      expect.hasAssertions()

      withProject('dlx-1', undefined, (project) => {
        expect(() => {
          hook(project)
        }).not.toThrow()
      })
    })

    test('accepts the configured Node.js version for the qiita-trend workspace', () => {
      expect.hasAssertions()

      const requiredVersion = process.versions.node
        .split('.')
        .slice(0, 2)
        .join('.')

      withProject('qiita-trend', requiredVersion, (project) => {
        expect(() => {
          hook(project)
        }).not.toThrow()
      })
    })

    test('rejects a Node.js version mismatch for the qiita-trend workspace', () => {
      expect.hasAssertions()

      withProject('qiita-trend', 'not-a-version', (project) => {
        expect(() => {
          hook(project)
        }).toThrow(/This project requires Node\.js not-a-version\.x/)
      })
    })

    test('still requires .nvmrc for the qiita-trend workspace', () => {
      expect.hasAssertions()

      withProject('qiita-trend', undefined, (project) => {
        expect(() => {
          hook(project)
        }).toThrow(/ENOENT/)
      })
    })
  },
)
