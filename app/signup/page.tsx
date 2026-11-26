import { Suspense } from "react";
import { SignupWizard } from "@/src/features/platform/signup-wizard";

async function SignupForm({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const params = await searchParams;
  const initialPlan = params?.plan || "growth";
  return <SignupWizard initialPlan={initialPlan} />;
}

export default function SignupPage(props: { searchParams: Promise<{ plan?: string }> }) {
  return (
    <Suspense fallback={<SignupWizard initialPlan="growth" />}>
      <SignupForm searchParams={props.searchParams} />
    </Suspense>
  );
}
