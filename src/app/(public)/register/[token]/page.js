import { StudentRegistration } from "@/features/registration/student-registration";
export const metadata = { title: "Student registration | Entrain Academy", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function RegisterPage({ params }) { const { token } = await params; return <StudentRegistration token={token} />; }
