import selectVariant from './selectVariant'

describe('selectVariant (default export)', () => {
  test('should return one of the provided variants', () => {
    const variants = [
      { name: 'A', weight: 1 },
      { name: 'B', weight: 2 },
      { name: 'C', weight: 3 },
    ]
    const guid = 'user-guid'
    const experimentId = 'experiment-xyz'
    const variant = selectVariant(variants, guid, experimentId)
    const variantNames = variants.map(v => v.name)
    expect(variantNames).toContain(variant.selected.name)
    expect(variant.control).toBeUndefined()
  })

  test('should apply default weight of 5 if weight is undefined', () => {
    const control = { name: 'A', control: true }
    const other = { name: 'B', weight: 2 }
    const pick = (variants, guid) => selectVariant(variants, guid, 'experiment1')
    const guids = Array.from({ length: 200 }, (_, index) => `guid${index}`)

    const picked = guids.map(guid => pick([control, other], guid).selected.name)
    expect(picked).toEqual(
      guids.map(guid => pick([{ ...control, weight: 5 }, other], guid).selected.name)
    )
    expect(new Set(picked)).toEqual(new Set(['A', 'B']))
  })

  test('should return the control next to the selected variant', () => {
    const variants = [{ name: 'A', control: true }, { name: 'B' }]
    const controls = Array.from(
      { length: 50 },
      (_, index) => selectVariant(variants, `guid${index}`, 'experiment1').control.name
    )
    expect(new Set(controls)).toEqual(new Set(['A']))
  })

  test('should consistently return the same variant for the same inputs', () => {
    const variants = [
      { name: 'A', weight: 10 },
      { name: 'B', weight: 20 },
    ]
    const guid = 'consistency-guid'
    const experimentId = 'experiment-1'
    const variant1 = selectVariant(variants, guid, experimentId)
    const variant2 = selectVariant(variants, guid, experimentId)
    expect(variant1.selected.name).toEqual(variant2.selected.name)
  })
})
