/* eslint-disable max-lines */
import {
  expect,
  test,
  type BrowserContext,
  type Page,
} from '@playwright/test'

interface LoginFixtures {
  context: BrowserContext
  page: Page
}

const loginFlow = async ({ page, context }: LoginFixtures) => {
  await page.goto('http://localhost:3000')
  await page.getByRole('link', { name: 'Login', exact: true }).click()

  await expect(page).toHaveURL(/https:\/\/qiita\.com\/login\?redirect_to=/, {
    timeout: 30000,
  })

  const loginUrl = new URL(page.url())
  const authorizationUrl = new URL(
    loginUrl.searchParams.get('redirect_to') ?? '',
    loginUrl.origin,
  )

  expect(loginUrl.origin).toBe('https://qiita.com')
  expect(loginUrl.pathname).toBe('/login')
  expectAuthorizationDetails(authorizationUrl)
  await expectOAuthStateCookie(context, authorizationUrl.searchParams.get('state'))
}

const expectAuthorizationDetails = (authorizationUrl: URL) => {
  expect(authorizationUrl.pathname).toBe('/api/v2/oauth/authorize')
  expect(authorizationUrl.searchParams.get('client_id')).not.toBeNull()
  expect(authorizationUrl.searchParams.get('scope')).toBe(
    'read_qiita write_qiita',
  )
  expect(authorizationUrl.searchParams.get('redirect_uri')).toBe(
    'http://localhost:3000/api/login/redirect',
  )
  expect(authorizationUrl.searchParams.get('state')).not.toBeNull()
}

const expectOAuthStateCookie = async (
  context: BrowserContext,
  state: string | null,
) => {
  const cookies = await context.cookies('http://localhost:3000')
  const oauthStateCookie = cookies.find((cookie) => {
    return cookie.name === 'oauth_state'
  })

  expect(oauthStateCookie).toBeDefined()
  expect(oauthStateCookie?.value).toBe(state)
  expect(oauthStateCookie?.httpOnly).toBe(true)
  expect(oauthStateCookie?.sameSite).toBe('Lax')
}

const setOAuthStateCookie = async (context: BrowserContext, state: string) => {
  await context.addCookies([
    {
      name: 'oauth_state',
      value: state,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ])
}

const expectOAuthStateCookieRemoved = async (context: BrowserContext) => {
  const cookies = await context.cookies('http://localhost:3000')
  const oauthStateCookie = cookies.find((cookie) => {
    return cookie.name === 'oauth_state'
  })

  expect(oauthStateCookie).toBeUndefined()
}

const authorizationDenied = async ({ page, context }: LoginFixtures) => {
  await setOAuthStateCookie(context, 'test-state')
  await page.goto(
    'http://localhost:3000/api/login/redirect?error=access_denied&state=test-state',
  )

  await expect(page).toHaveURL('http://localhost:3000/?login=denied')
  await expectOAuthStateCookieRemoved(context)
}

const invalidCallbackState = async ({ page, context }: LoginFixtures) => {
  await setOAuthStateCookie(context, 'expected-state')
  await page.goto(
    'http://localhost:3000/api/login/redirect?code=test-code&state=wrong-state',
  )

  await expect(page).toHaveURL('http://localhost:3000/?login=invalid_state')
  await expectOAuthStateCookieRemoved(context)
}

const missingCallbackCode = async ({ page, context }: LoginFixtures) => {
  await setOAuthStateCookie(context, 'test-state')
  await page.goto('http://localhost:3000/api/login/redirect?state=test-state')

  await expect(page).toHaveURL('http://localhost:3000/?login=invalid_request')
  await expectOAuthStateCookieRemoved(context)
}

test.describe('Login flow', () => {
  test('should redirect to Qiita login page and set oauth state cookie', loginFlow)
  test('should redirect to denied when Qiita authorization is denied', authorizationDenied)
  test(
    'should redirect to invalid_state when callback state does not match cookie',
    invalidCallbackState,
  )
  test('should redirect to invalid_request when code is missing', missingCallbackCode)
})
