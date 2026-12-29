'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { getInitials } from '@/lib/utils'
import { LogOut, User, Mail, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import type { User as SupabaseUser } from '@supabase/supabase-js'

interface Props {
  user: SupabaseUser
  profile: any
}

export default function ProfileClient({ user, profile }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const displayName = user.user_metadata?.full_name || user.email || 'User'
  const avatarUrl   = user.user_metadata?.avatar_url
  const initials    = getInitials(displayName)

  async function handleSignOut() {
    await supabase.auth.signOut()
    toast.success('Signed out successfully')
    router.push('/')
    router.refresh()
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-6">Profile</h1>

      {/* Profile card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 mb-4">
        <div className="flex items-center gap-4 mb-6">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-16 h-16 rounded-full"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
              <span className="text-xl font-semibold text-blue-600 dark:text-blue-400">
                {initials}
              </span>
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {displayName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Store Owner</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
            <Mail className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-xs text-slate-400">Email</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
            <User className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-xs text-slate-400">Auth Provider</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 capitalize">
                {user.app_metadata?.provider ?? 'Google'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-xs text-slate-400">Member Since</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {format(new Date(user.created_at), 'dd MMMM yyyy')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Account Actions
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Sign out from all devices
        </p>
        <Button
          variant="outline"
          className="border-red-200 dark:border-red-900 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
          onClick={handleSignOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}