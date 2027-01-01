const configured=new URL(process.env.SITE_URL || 'http://127.0.0.1:3100')
if(!['http:','https:'].includes(configured.protocol)||configured.pathname!=='/'||configured.username||configured.password||configured.search||configured.hash) throw Error('Invalid SITE_URL')
export const origin=configured.origin
export const local=['127.0.0.1','localhost','[::1]'].includes(configured.hostname)
if(!local && configured.protocol!=='https:')throw Error('Use an HTTPS SITE_URL')
