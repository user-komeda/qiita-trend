import { randomBytes } from 'node:crypto'

import { NextResponse } from 'next/server'

import { ORIGIN } from '@/app/const/path'
import { getServerEnv } from '@/app/util/serverEnv'

const STATE_BYTES = 32
const STATE_MAX_AGE_SEC = 600

/**
 * /api/login
 * ログイン開始のみ行う
 */
export function GET(): Response {
  const newState = randomBytes(STATE_BYTES).toString('hex')

  const clientId = getServerEnv('CLIENT_ID') ?? ''
  const authorizeUrl =
    `https://qiita.com/api/v2/oauth/authorize` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&scope=${encodeURIComponent('read_qiita write_qiita')}` +
    `&state=${encodeURIComponent(newState)}` +
    `&redirect_uri=${encodeURIComponent(`${ORIGIN}/api/login/redirect`)}`

  const response = NextResponse.redirect(authorizeUrl)
  response.cookies.set({
    name: 'oauth_state',
    value: newState,
    httpOnly: true,
    sameSite: 'lax',
    secure: getServerEnv('NODE_ENV') === 'production',
    path: '/',
    maxAge: STATE_MAX_AGE_SEC,
  })
  return response
}
