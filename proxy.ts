import { NextRequest, NextResponse } from 'next/server'

export function proxy(request:NextRequest){
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const dev=process.env.NODE_ENV==='development'
  const policy=[
    "default-src 'self'", "base-uri 'none'", "frame-ancestors 'none'", "object-src 'none'",
    "form-action 'self'", "img-src 'self' blob: data:", "font-src 'self'",
    "style-src 'self' 'unsafe-inline'", "connect-src 'self'"+(dev?" ws:":""),
    "script-src 'self' 'nonce-"+nonce+"' 'strict-dynamic'"+(dev?" 'unsafe-eval'":"")
  ].join('; ')
  const headers=new Headers(request.headers)
  headers.set('content-security-policy',policy)
  const res=NextResponse.next({request:{headers}})
  res.headers.set('Content-Security-Policy',policy)
  return res
}
export const config={matcher:['/((?!api/|_next/|studio/|work/|resume/|.*\\..*).*)']}
