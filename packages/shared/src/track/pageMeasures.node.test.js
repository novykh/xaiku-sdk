/** @jest-environment node */
import makeListeners from '~/listeners'
import makePageMeasures from './pageMeasures'

describe('page measures without a browser', () => {
  it('starts and destroys without window, document or performance', () => {
    const sdk = { options: {}, ...makeListeners() }
    const reports = []
    sdk.on('metric:report', (name, metric) => reports.push([name, metric]))
    const measures = makePageMeasures(sdk, { flushOnHide: jest.fn() })

    expect(typeof window).toBe('undefined')
    expect(() => measures.start('e1', 'v1')).not.toThrow()
    expect(() => measures.destroy()).not.toThrow()
    expect(reports).toEqual([])
  })
})
