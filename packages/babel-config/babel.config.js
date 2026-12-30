const isES6 = process.env.BABEL_ENV === 'es6'
const isCJS = process.env.BABEL_ENV === 'cjs'
const moduleResolver = require('babel-plugin-module-resolver').default

// Older than the browsers the SDK runs in, which the @xaiku/browser README names: a site's bundle
// must still parse in a browser where the SDK itself does not work. Newer targets save nothing.
const browsers = { chrome: '60', edge: '79', firefox: '60', safari: '12', ios: '12' }

module.exports = api => {
  const isTest = api.env('test')
  const useModuleResolver = isES6 || isCJS

  return {
    presets: [
      [
        '@babel/preset-env',
        {
          ...(isTest
            ? { targets: { node: 'current' }, modules: 'commonjs' }
            : { targets: browsers, loose: false, modules: isCJS ? 'commonjs' : false }),
        },
      ],
      '@babel/preset-react',
    ],
    plugins: [
      !isTest &&
        useModuleResolver && [
          moduleResolver,
          {
            alias: {
              '~': './src',
              react: 'react',
              'react-dom': 'react-dom',
            },
          },
        ],
    ].filter(Boolean),
    ignore: [!isTest && '**/*.test.js'].filter(Boolean),
  }
}
