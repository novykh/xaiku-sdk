import React from 'react'
import Link from '@docusaurus/Link'
import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import Layout from '@theme/Layout'
import CodeBlock from '@theme/CodeBlock'
import styles from './index.module.css'

const heroSnippet = `import { XaikuProvider, Experiment, Text } from '@xaiku/react'

<XaikuProvider pkey="pk_xxxxx">
  <Experiment id="your-experiment">
    <Text id="headline" fallback="Default headline">
      {(text) => <h1>{text}</h1>}
    </Text>
  </Experiment>
</XaikuProvider>`

const promises = [
  'Automatic variant assignment per visitor',
  'Built-in event tracking',
  'Works with SSR and client-side rendering',
]

const stacks = [
  {
    title: 'Browser',
    description: 'Vanilla JavaScript for any website.',
    pkg: '@xaiku/browser',
    link: '/docs/quickstarts/browser',
  },
  {
    title: 'React',
    description: 'A provider, components and hooks for React apps.',
    pkg: '@xaiku/react',
    link: '/docs/quickstarts/react',
  },
  {
    title: 'Next.js',
    description: 'Server and client support for the App Router.',
    pkg: '@xaiku/nextjs',
    link: '/docs/quickstarts/nextjs',
  },
  {
    title: 'Node.js',
    description: 'Server-side variants for Express, Fastify and friends. Track in the browser.',
    pkg: '@xaiku/node',
    link: '/docs/quickstarts/node',
  },
]

const shelves = [
  {
    label: 'Guides',
    title: 'Install, configure, track',
    link: '/docs/guides/installation',
  },
  {
    label: 'SDK reference',
    title: 'Every package and export',
    link: '/docs/sdk/core',
  },
  {
    label: 'API reference',
    title: 'Experiments, analytics, keys',
    link: '/docs/api/experiments',
  },
]

function Hero() {
  return (
    <section className={styles.heroWrap}>
      <div className={styles.hero}>
        <div className={styles.glow} aria-hidden="true" />
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Xaiku SDK</p>
          <h1 className={styles.heroTitle}>
            Ship the copy test <em>in your own code</em>
          </h1>
          <p className={styles.heroLead}>
            Xaiku writes the versions. The SDK shows each visitor one of them and tracks what they
            do, so the winner is measured on your site or app.
          </p>
          <ul className={styles.promises}>
            {promises.map(p => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className={styles.actions}>
            <Link className="button button--primary button--lg" to="/docs/quickstarts/browser">
              Start the quickstart
            </Link>
            <Link className={styles.ghost} to="/docs/assistants">
              Or ask Claude or ChatGPT
            </Link>
          </div>
        </div>
        <div className={styles.heroCode}>
          <div className={styles.install}>
            <span className={styles.prompt}>$</span> npm install @xaiku/react
          </div>
          <CodeBlock language="jsx" title="app.jsx">
            {heroSnippet}
          </CodeBlock>
        </div>
      </div>
    </section>
  )
}

function Stacks() {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <p className={styles.eyebrowDark}>Quickstarts</p>
        <h2 className={styles.sectionTitle}>Pick your stack</h2>
      </div>
      <ol className={styles.stacks}>
        {stacks.map((s, i) => (
          <li key={s.title}>
            <Link to={s.link} className={styles.stack}>
              <span className={styles.stackNum}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.stackTitle}>{s.title}</span>
              <span className={styles.stackDesc}>{s.description}</span>
              <code className={styles.stackPkg}>{s.pkg}</code>
              <span className={styles.arrow} aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Shelves() {
  return (
    <section className={styles.section}>
      <div className={styles.shelves}>
        {shelves.map(s => (
          <Link key={s.label} to={s.link} className={styles.shelf}>
            <span className={styles.shelfLabel}>{s.label}</span>
            <span className={styles.shelfTitle}>{s.title}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const { siteConfig } = useDocusaurusContext()
  return (
    <Layout title={siteConfig.title} description={siteConfig.tagline}>
      <main className={styles.main}>
        <Hero />
        <Stacks />
        <Shelves />
      </main>
    </Layout>
  )
}
