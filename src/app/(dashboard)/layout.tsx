import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/shared/Sidebar'
import AIChat from '@/components/shared/AIChat'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto relative">
        {/* Mobile spacer — prevents hamburger overlapping page title */}
        <div className="h-14 lg:hidden shrink-0" />
        {children}
        <AIChat />
      </main>
    </div>
  )
}