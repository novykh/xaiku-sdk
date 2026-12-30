/** @jest-environment node */
import { join } from 'path'
import ts from 'typescript'

const src = folder => join(__dirname, '../..', folder, 'src')

const compile = code => {
  const file = join(__dirname, 'documentedUsage.ts')
  const options = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: [],
    paths: {
      '@xaiku/browser': [join(src('browser'), 'index.d.ts')],
      '@xaiku/core': [join(src('core'), 'index.d.ts')],
      '@xaiku/node': [join(src('node'), 'index.d.ts')],
      '@xaiku/shared/types': [join(src('shared'), 'types/index.d.ts')],
      '@xaiku/shared/storage': [join(src('shared'), 'storage/index.d.ts')],
      '~/types': [join(src('shared'), 'types/index.d.ts')],
    },
  }
  const host = ts.createCompilerHost(options)
  const { readFile, fileExists } = host
  host.readFile = path => (path === file ? code : readFile(path))
  host.fileExists = path => path === file || fileExists(path)

  return ts
    .getPreEmitDiagnostics(ts.createProgram([file], options, host))
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'))
}

const start = "import makeSdk from '@xaiku/browser'\nconst sdk = makeSdk({ pkey: 'pk_x' })\n"

describe('types accept what the documentation shows', () => {
  it.each([
    ['a store by name', "makeSdk({ store: { name: 'sessionStorage' } })"],
    [
      'cookie options',
      "makeSdk({ store: { name: 'cookie', crossSubdomain: true, secure: true, expiresAfterDays: 30 } })",
    ],
    [
      'a custom store without a name of a built-in one',
      `const values = new Map<string, unknown>()
      makeSdk({
        store: {
          custom: {
            supported: true,
            get: (key: string) => values.get(key),
            set: (key: string, value: unknown) => values.set(key, value),
            delete: (key: string) => values.delete(key),
          },
        },
      })`,
    ],
    ['onReport', 'makeSdk({ onReport: events => events.forEach(event => event.eventName) })'],
    ['what the SDK was given', 'const text: string = sdk.appName + sdk.version + sdk.apiUrl'],
    ['the experiments it asks for', 'const ids: string[] = sdk.experimentIds'],
    [
      'stored values',
      "sdk.storage.set('k', { a: 1 }); sdk.storage.get('k').a; sdk.storage.delete('k')",
    ],
    ['every event method', "sdk.once('a', () => {}); sdk.offAll()"],
    [
      'client attributes',
      `sdk.client?.setAttributes({ userId: 'u' })
      sdk.client?.setAttribute('counter', (previous: number) => previous + 1)
      sdk.client?.getAttribute('userId')
      sdk.client?.getAttributes()`,
    ],
    ['variants set by hand', 'sdk.setExperiments({}); sdk.setVariants({})'],
    ['one performance entry type', "sdk.pos.connect('paint'); sdk.pos.get('paint'); sdk.pos.all"],
    [
      'function proxies',
      `sdk.proxy({ save: () => {} }, ['save'], () => {}, 'form')
      sdk.proxyFn('save', () => {})
      sdk.canProxyFn(() => {})
      sdk.unproxy()
      sdk.proxyStates.start`,
    ],
    [
      'a server SDK',
      `import makeServerSdk from '@xaiku/node'
      const read = async () => {
        const server = await makeServerSdk({ pkey: 'pk_x', experimentIds: ['e1'], guid: 'g' })
        await server.getExperiments()
        server.destroy()
        return server.getVariantText('e1', 'headline') ?? 'Original'
      }`,
    ],
    [
      'the core SDK',
      `import makeCoreSdk from '@xaiku/core'
      const guid: string = makeCoreSdk({ pkey: 'pk_x' }).guid`,
    ],
    [
      'a store made by hand',
      `import makeStorage from '@xaiku/shared/storage'
      makeStorage({ options: { store: { name: 'memory' } } }).delete('key')`,
    ],
  ])('%s', (_name, code) => {
    expect(compile(start + code)).toEqual([])
  })

  it('still rejects a call that does not exist', () => {
    expect(compile(`${start}sdk.trackEverything()`)).toHaveLength(1)
  })
})
