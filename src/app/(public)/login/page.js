import { redirect } from "next/navigation";
import Image from "next/image";
import { GraduationCap } from "lucide-react";
import { ACADEMY_NAME } from "@/constants/branding";
import { LoginForm } from "@/features/auth/login-form";
import { getStaffSession } from "@/services/auth";

export default async function LoginPage() {
  const user = await getStaffSession();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/staff");
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-[1.15fr_1fr]">
      <section className="hidden flex-col bg-primary-soft px-14 py-10 lg:flex">
        <header className="flex items-center gap-2.5">
          <div className="rounded-lg bg-primary p-2 text-white"><GraduationCap aria-hidden="true" size={20} /></div>
          <span className="font-semibold text-foreground">{ACADEMY_NAME}</span>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-8">
          <Image src="/images/login-illustration1.png" alt="" width={1197} height={1315} priority className="h-auto max-h-[62vh] w-auto" />
          <h2 className="max-w-md text-center text-2xl font-semibold leading-snug text-foreground">Everything your academy runs on, in one place.</h2>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">
            <div className="rounded-lg bg-primary p-2 text-white"><GraduationCap aria-hidden="true" size={20} /></div>
            <span className="font-semibold text-foreground">{ACADEMY_NAME}</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Sign in</h1>
          <p className="mb-10 mt-3 text-base text-muted">Enter your staff email and password to continue.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
