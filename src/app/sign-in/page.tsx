import { SignInForm } from "./sign-in-form"

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <h1 className="text-4xl mb-8">Sign in to Atelier</h1>
      <SignInForm />
    </main>
  )
}
