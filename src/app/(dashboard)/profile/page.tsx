import { createClient } from '@/lib/supabase/server'
import { assertNoError } from '@/lib/supabase/errors'
import { redirect } from 'next/navigation'
import ProfileClient from './ProfileClient'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  assertNoError(error)

  return <ProfileClient user={user} profile={profile} />
}