// "Sign in with Google" button; submitting the form starts the Google login.
import { signIn } from "@/auth";

export function GoogleSignInButton() {
  async function signInWithGoogle() {
    "use server";
    await signIn("google", { redirectTo: "/dashboard" });
  }

  return (
    <form action={signInWithGoogle}>
      <button
        type="submit"
        className="w-full rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity hover:opacity-85"
      >
        Sign in with Google
      </button>
    </form>
  );
}
