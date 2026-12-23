import { SignUpClient } from "./sign-up-client";

export const metadata = {
  title: "Create your account",
  description: "Create a LifePilot AI account and start with one calm place for everything.",
};

export default function SignUpPage() {
  return <SignUpClient authEnabled={!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY} />;
}
