import { LoginForm } from '@/components/login-form'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <LoginForm initialError={error === 'not-admin' ? 'This account is not an admin' : undefined} />
    </main>
  )
}
