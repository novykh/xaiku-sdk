import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { errorInvalidKeyMessage, errorMissingKeyMessage } from '@xaiku/shared'
import Provider from './provider'
import { Text, useText } from './text'
import { useTrackConversion } from './useTrack'

it('keeps the page on screen when the browser blocks storage', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError')
  })

  render(
    <Provider pkey="pk_test_123" skipExperiments>
      <p>Page content</p>
    </Provider>
  )

  expect(screen.getByText('Page content')).toBeInTheDocument()
})

const frozenStore = Object.freeze({
  supported: true,
  set: () => {
    throw new Error('Full')
  },
})

describe('when the SDK cannot start', () => {
  const Headline = () => <h2>{useText('e1', 'subtitle', 'Original subtitle')}</h2>

  const Buy = () => <button onClick={useTrackConversion({ experimentId: 'e1' })}>Buy</button>

  it.each([
    ['the key is missing', { pkey: undefined }, errorMissingKeyMessage],
    ['the key is malformed', { pkey: 'my-key' }, errorInvalidKeyMessage],
    [
      'an option breaks it',
      { store: { custom: frozenStore } },
      expect.stringContaining('supported'),
    ],
  ])('shows the original copy and says why when %s', (_name, props, message) => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {})
    jest.spyOn(console, 'warn').mockImplementation(() => {})

    render(
      <Provider pkey="pk_test_123" skipExperiments {...props}>
        <Text experimentId="e1" id="headline">
          <h1>Original headline</h1>
        </Text>
        <Headline />
        <Buy />
      </Provider>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Buy' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Original headline')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Original subtitle')
    expect(logged.mock.calls).toEqual([[expect.objectContaining({ message })]])
  })
})
