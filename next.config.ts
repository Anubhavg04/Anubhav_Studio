import type { NextConfig } from 'next'
const config:NextConfig = {
  poweredByHeader:false, devIndicators:false,
  experimental:{cpus:2},
  async redirects(){
    return ['patternflow','support','studio'].map(slug=>({source:'/projects/'+slug,destination:'/projects',permanent:false}))
  },
  async headers(){
    return [
      {source:'/:path*',headers:[
        {key:'X-Content-Type-Options',value:'nosniff'},
        {key:'X-Frame-Options',value:'DENY'},
        {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
        {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'},
        {key:'Cross-Origin-Opener-Policy',value:'same-origin'}
      ]},
      {source:'/studio/:asset*',headers:[{key:'Cache-Control',value:'public, max-age=86400, stale-while-revalidate=604800'}]},
    ]
  }
}
export default config
