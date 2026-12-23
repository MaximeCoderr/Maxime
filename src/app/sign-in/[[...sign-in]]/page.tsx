import { SignInClient } from "./sign-in-client";

export const metadata = {
  title: "Sign in",
  description: "Sign in to LifePilot AI and pick up where you left off.",
};

export default function SignInPage() {
  return <SignInClient authEnabled={!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY} />;
}
