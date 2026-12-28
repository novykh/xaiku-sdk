'use client'

import { Experiment, Text } from '@xaiku/nextjs'
import { placeOrder } from './placeOrder'

const experimentId = process.env.NEXT_PUBLIC_XAIKU_EXPERIMENT_ID

// The view is counted for you. `fallback` shows when the experiment is not running.
const Hero = () => (
  <Experiment id={experimentId}>
    <Text id="headline" fallback="Coffee, delivered">
      {text => <h1>{text}</h1>}
    </Text>
    <form action={placeOrder}>
      <Text id="cta" fallback="Order now">
        {text => <button>{text}</button>}
      </Text>
    </form>
  </Experiment>
)

export default Hero
