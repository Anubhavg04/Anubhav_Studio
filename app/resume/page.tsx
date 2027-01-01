import {redirect} from 'next/navigation'
import {availableResumes} from '@/server/resume'

export default async function Resume(){
 const [first]=await availableResumes()
 redirect(first?.href??'/overview#resume')
}
