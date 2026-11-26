import { SignupWizard } from "@/src/features/platform/signup-wizard";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;
  const initialPlan = params?.plan || "growth";

  return <SignupWizard initialPlan={initialPlan} />;
}
