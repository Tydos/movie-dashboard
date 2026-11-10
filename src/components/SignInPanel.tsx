// Landing card with the app name, a short pitch and the Google sign-in button.
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export function SignInPanel() {
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 p-8 text-center dark:border-zinc-800">
        <h1 className="text-3xl font-semibold tracking-tight">Movie Memory</h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Save your favorite movie and get a fun fact about it.
        </p>
        <div className="mt-8">
          <GoogleSignInButton />
        </div>
      </div>
    </main>
  );
}
