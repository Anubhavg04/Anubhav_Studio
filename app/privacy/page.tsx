import Link from 'next/link'
import {person} from '@/content/studio'
export const metadata={title:'Privacy',alternates:{canonical:'/privacy'}}
export default function Privacy(){
 return <main className="page" id="main">
  <Link href="/" className="back">← Studio entrance</Link>
  <h1>Privacy</h1>
  <h2>Visitor statistics</h2><p>Counting is off by default. Choose Visitor stats in the studio to opt in or withdraw. A random browser ID stays in local storage until you remove it. The database keeps a keyed digest and the latest check-in time. Check-ins run every 30 seconds while a studio room is visible. A browser is active for 90 seconds. Inactive records expire after 365 days. Opting out requests deletion and clears the local ID. Counts measure browsers, including separate devices and profiles.</p>
  <h2>Ask Nook</h2><p>Questions are matched against portfolio content in this browser. Closing the guide clears the question.</p>
  <h2>Sound</h2><p>The browser remembers your volume, mute and caption choices. A fresh page load starts silently. You can clear these choices in your browser’s site settings.</p>
  <h2>Guestbook</h2><p>Submit only a public display name and message. They appear after moderation. Unapproved notes expire after 30 days. Approved notes stay until removed. Please email <a className="textLink" href={'mailto:'+person.email}>{person.email}</a> to request removal.</p>
  <h2>Infrastructure</h2><p>Requests may pass through hosting logs. The application does not store raw addresses or fingerprint devices. Rate limits use shared counters or a keyed digest of a trusted network address. Expired counters and records are cleared during subsequent use. External links take you to services with their own privacy practices.</p>
 </main>
}
