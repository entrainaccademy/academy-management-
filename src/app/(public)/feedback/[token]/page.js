import { StudentRegistration } from "@/features/registration/student-registration";
export const metadata = { title: "Course feedback | Entrain Academy", robots: { index: false, follow: false } };
export default async function FeedbackPage({ params }) { const { token } = await params; return <StudentRegistration token={token} purpose="feedback" />; }
