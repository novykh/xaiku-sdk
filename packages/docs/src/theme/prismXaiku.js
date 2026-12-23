// Code always sits on xaiku's dark ink, in both colour modes, so one theme serves both.
const prismXaiku = {
  plain: { color: '#f4ead6', backgroundColor: '#0b1712' },
  styles: [
    {
      types: ['comment', 'prolog', 'doctype', 'cdata'],
      style: { color: '#7d8f86', fontStyle: 'italic' },
    },
    { types: ['punctuation'], style: { color: '#b8c4bd' } },
    { types: ['keyword', 'operator', 'important', 'atrule'], style: { color: '#ff9474' } },
    { types: ['string', 'char', 'attr-value', 'regex', 'inserted'], style: { color: '#f3d98a' } },
    { types: ['function', 'class-name', 'builtin'], style: { color: '#7fbca0' } },
    { types: ['tag', 'selector'], style: { color: '#ff7552' } },
    { types: ['attr-name', 'property', 'variable', 'parameter'], style: { color: '#d9ebe2' } },
    { types: ['number', 'boolean', 'constant', 'symbol'], style: { color: '#ebc45c' } },
    { types: ['deleted'], style: { color: '#ff9474' } },
  ],
}

export default prismXaiku
