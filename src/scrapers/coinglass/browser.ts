import { Browser, BrowserContext, chromium, Page } from 'playwright'

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'

let browser: Browser | null = null

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    browser = await chromium.launch({ headless: true })
  }
  return browser
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close()
    browser = null
  }
}

export async function withPage<T>(
  url: string,
  fn: (page: Page) => Promise<T>,
): Promise<T> {
  const b = await getBrowser()
  const context: BrowserContext = await b.newContext({
    userAgent: USER_AGENT,
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
  })

  const page = await context.newPage()
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 })
    return await fn(page)
  } finally {
    await context.close()
  }
}

export function randomDelay(): Promise<void> {
  const ms = 2_000 + Math.random() * 3_000
  return new Promise((resolve) => setTimeout(resolve, ms))
}
