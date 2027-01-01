'use client'
import {Printer} from 'lucide-react'
export function PrintButton(){
 return <button type="button" className="btn primary" onClick={()=>window.print()}><Printer/>Print overview</button>
}
