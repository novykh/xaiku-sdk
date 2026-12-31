import React, { useEffect } from 'react'
import { act, render, screen } from '@testing-library/react'
import makeSdk from '@xaiku/browser'
import Provider, { useSdk } from './provider'

let sdk

const Probe = () => {
  sdk = useSdk()
  return <p>{sdk?.pkey ?? 'no sdk'}</p>
}

const show = props => (
  <Provider skipExperiments {...props}>
    <Probe />
  </Provider>
)

const attributes = () => sdk.client.getAttributes()

describe('a prop that changes after the first render', () => {
  it('pkey starts an SDK for the new key and stops the old one', () => {
    const { rerender } = render(show({ pkey: 'pk_test_1' }))
    const first = sdk
    const stopped = jest.spyOn(first, 'destroy')

    rerender(show({ pkey: 'pk_test_2' }))

    expect(screen.getByText('pk_test_2')).toBeInTheDocument()
    expect(sdk).not.toBe(first)
    expect(stopped).toHaveBeenCalledTimes(1)
  })

  it('a malformed pkey leaves no stopped SDK behind', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = render(show({ pkey: 'pk_test_1' }))

    rerender(show({ pkey: 'my-key' }))

    expect(screen.getByText('no sdk')).toBeInTheDocument()
  })

  it('sdk replaces the one in use, and the provider stops only the one it made', () => {
    const mine = makeSdk({ pkey: 'pk_test_2', skipExperiments: true })
    const next = makeSdk({ pkey: 'pk_test_3', skipExperiments: true })
    const { rerender } = render(show({ pkey: 'pk_test_1' }))
    const stoppedOwn = jest.spyOn(sdk, 'destroy')
    const stoppedMine = jest.spyOn(mine, 'destroy')

    rerender(show({ sdk: mine }))
    expect(sdk).toBe(mine)
    expect(stoppedOwn).toHaveBeenCalledTimes(1)

    rerender(show({ sdk: next }))
    expect(sdk).toBe(next)
    expect(stoppedMine).not.toHaveBeenCalled()

    mine.destroy()
    next.destroy()
  })

  it('userId and orgId reach the events of the same SDK, and leave them on sign-out', () => {
    const { rerender } = render(show({ pkey: 'pk_test_1' }))
    const first = sdk

    rerender(show({ pkey: 'pk_test_1', userId: 7, orgId: 'o1' }))
    expect(sdk).toBe(first)
    expect(attributes()).toMatchObject({ userId: '7', orgId: 'o1' })

    rerender(show({ pkey: 'pk_test_1' }))
    expect(attributes()).toMatchObject({ userId: '', orgId: '' })
  })

  it('userId is on an event sent by the render that brings it', () => {
    const reported = []
    const SignedIn = () => {
      const current = useSdk()
      useEffect(() => {
        reported.push(current.client.getAttributes().userId)
      }, [])
      return null
    }
    const page = signedIn => (
      <Provider pkey="pk_test_1" skipExperiments userId={signedIn ? 'u1' : undefined}>
        {signedIn && <SignedIn />}
      </Provider>
    )
    const { rerender } = render(page(false))

    rerender(page(true))

    expect(reported).toEqual(['u1'])
  })

  it('a render that changes neither keeps a user set on the client by hand', async () => {
    const { rerender } = render(show({ pkey: 'pk_test_1' }))
    sdk.client.setAttribute('userId', 'by-hand')

    rerender(show({ pkey: 'pk_test_1' }))
    await act(async () => {})

    expect(attributes().userId).toBe('by-hand')
  })

  it('a new pkey and a new userId together keep the new userId', () => {
    const { rerender } = render(show({ pkey: 'pk_test_1', userId: 'u1' }))

    rerender(show({ pkey: 'pk_test_2', userId: 'u2' }))

    expect(sdk.pkey).toBe('pk_test_2')
    expect(attributes().userId).toBe('u2')
  })
})
