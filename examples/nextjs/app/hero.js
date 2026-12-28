'use client'

import Link from 'next/link'
import { Experiment, Text } from '@xaiku/nextjs'

const experimentId = process.env.NEXT_PUBLIC_XAIKU_EXPERIMENT_ID

// The view is counted for you. `fallback` shows when the experiment is not running.
const Hero = () => (
  <Experiment id={experimentId}>
    <Text id="headline" fallback="Coffee, delivered">
      {text => <h1>{text}</h1>}
    </Text>
    <Text id="cta" fallback="Order now">
      {text => (
        <Link className="button" href="/thank-you">
          {text}
        </Link>
      )}
    </Text>
  </Experiment>
)

export default Hero
