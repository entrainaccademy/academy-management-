import { logoHtml } from "@/utils/logo-html.js";
import { LOGO_PATH } from "@/constants/branding";
import { TERMS } from "@/i18n";
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const money = (paise) => (paise == null ? "" : `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const list = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;

const SECTIONS = (courseName) => [
  ["2. COURSE FEES & PAYMENT TERMS", null],
  ["3. STRICT NON-REFUNDABLE POLICY", `<p>All registration fees, advance payments, and course fees paid to <b>Entrain Academy</b> are <b>strictly non-refundable</b> under any circumstances, including but not limited to:</p>${list(["Student withdrawal", "Personal emergencies", "Medical conditions", "Travel delays or visa issues", "Failure to attend classes", "Schedule conflicts", "Any other personal or external reasons"])}<p>Under exceptional circumstances, the Academy <b>may allow course rescheduling at its sole discretion</b>, but it is <b>not obligated to do so</b>.</p><p>Any disputes regarding refunds shall be governed strictly by this Agreement.</p>`],
  ["4. ATTENDANCE & CERTIFICATION", `<p>Students must maintain <b>full attendance and participation</b> in all scheduled training sessions.</p><p>Certificates of completion will only be issued if:</p>${list(["The student attends the required training sessions", "The student follows all academy rules and safety guidelines", "The student completes the practical participation requirements"])}<p>The Academy reserves the right to <b>withhold certification if these conditions are not met</b>.</p>`],
  ["5. PERSONAL HYGIENE & PROFESSIONAL KITCHEN STANDARDS", `<p>All students must maintain professional hygiene standards, including but not limited to:</p>${list(["Wearing clean apron or uniform", "Hair cover or cap", "Trimmed nails", "Clean hands and proper sanitization", "Compliance with food safety regulations"])}<p>Students who fail to maintain hygiene standards <b>may be restricted from participating in kitchen activities</b>.</p>`],
  ["6. FOOD SAFETY & CONTAMINATION PREVENTION", `<p>Students must strictly comply with food safety guidelines and contamination prevention practices including:</p>${list(["Avoiding physical contamination (foreign objects in food)", "Avoiding biological contamination (bacteria, viruses, microorganisms)", "Avoiding chemical contamination (cleaning chemicals or harmful substances)"])}<p>Students must follow proper storage, handling, and preparation practices to prevent cross-contamination.</p>`],
  ["7. HEALTH & MEDICAL DISCLOSURE", `<p>Students must inform instructors if they have:</p>${list(["Open wounds or infections", "Contagious illness", "Food allergies", "Medical conditions affecting kitchen work"])}<p>Failure to disclose relevant medical conditions may result in <b>restricted participation for safety reasons</b>.</p>`],
  ["8. LIABILITY WAIVER FOR KITCHEN ACTIVITIES", `<p>Culinary training involves the use of <b>sharp tools, hot oil, open flames, pressure fryers, electrical appliances, and other potentially hazardous equipment</b>.</p><p>By signing this agreement, the student acknowledges and agrees that:</p>${list(["Participation in kitchen activities involves inherent risks", "The student voluntarily participates in such activities", "The Academy shall not be liable for injuries resulting from negligence, misuse of equipment, or failure to follow instructions"])}<p>Students must follow <b>all safety instructions provided by instructors</b>.</p>`],
  ["9. EXTERNAL ACTIVITY DISCLAIMER", `<p>The Academy shall <b>not be responsible or liable for any activities, actions, or conduct of the student outside the Academy premises</b>.</p><p>This includes but is not limited to:</p>${list(["Accommodation outside academy facilities", "Personal travel", "Food preparation outside the academy", "Business activities started by the student", "Employment or internships after the course"])}<p>Any actions taken by the student outside the academy are <b>solely the student’s responsibility</b>.</p>`],
  ["10. RECIPE CONFIDENTIALITY & INTELLECTUAL PROPERTY", `<p>All recipes, spice mixes, techniques, training methods, manuals, and teaching materials provided by <b>Entrain Academy</b> are the <b>exclusive intellectual property of the Academy</b>.</p><p>Students agree that they will <b>not</b>:</p>${list(["Copy or reproduce proprietary recipes or spice formulations for commercial training purposes", "Distribute course materials without written permission", "Record or reproduce confidential training content"])}<p>Violation of this clause may lead to <b>legal action under applicable intellectual property laws</b>.</p>`],
  ["11. NON-COMPETE & TRAINING RESTRICTION", `<p>Students agree that for a period of <b>two (2) years</b> from the date of course completion, they shall not:</p>${list(["Conduct training programs that directly copy Entrain Academy’s course structure", "Use academy training materials to start competing culinary training programs", "Misrepresent themselves as official trainers of Entrain Academy"])}<p>This clause does <b>not prevent students from working in restaurants, starting food businesses, or applying their culinary skills professionally.</b></p>`],
  ["12. PHOTO & VIDEO CONSENT", `<p>During training sessions, the Academy may take photographs or videos for:</p>${list(["Promotional materials", "Social media content", "Educational documentation", "Marketing campaigns"])}<p>By signing this agreement, the student grants Entrain Academy <b>permission to use photographs or videos containing the student’s image for promotional and marketing purposes</b> without additional compensation.</p><p>Students waive any claim regarding the use of such media materials.</p>`],
  ["13. CODE OF CONDUCT", `<p>Students must maintain professional and respectful behavior at all times.</p><p>Misconduct including but not limited to:</p>${list(["Disruptive behavior", "Harassment", "Damage to academy property", "Violation of academy policies"])}<p>may result in <b>immediate termination from the program without refund</b>.</p>`],
  ["14. PROHIBITED ACTIVITIES", `<p>The following activities are strictly prohibited within the academy premises and accommodation facilities:</p>${list(["Smoking", "Alcohol consumption", "Tobacco use", "Narcotic substances", "Illegal activities"])}<p>Violation of these rules will result in <b>immediate dismissal and forfeiture of all fees</b>.</p>`],
  ["15. ACCOMMODATION RULES (IF APPLICABLE)", `<p>Students using academy accommodation must:</p>${list(["Maintain cleanliness and discipline", "Respect property and facilities", "Avoid food waste disposal inside rooms"])}<p>Any damage to academy property will be <b>charged to the student</b>.</p>`],
  ["16. LIMITATION OF LIABILITY", `<p>The Academy shall <b>not</b> be liable for:</p>${list(["Loss of personal belongings", "Personal injuries caused by negligence", "Accidents due to misuse of equipment", "Personal activities conducted outside academy premises"])}`],
  ["17. GOVERNING LAW", `<p>This Agreement shall be governed by the <b>laws of India</b>, and any disputes shall be subject to the jurisdiction of the <b>courts of Kerala</b>.</p>`],
  ["18. DECLARATION", `<p>I confirm that I have <b>read, understood, and voluntarily agreed to all terms and conditions</b> stated in this Student Enrollment Agreement.</p><p>I acknowledge that failure to comply with these terms may result in <b>termination of enrollment without refund</b>.</p>`],
].map(([title, body]) => ({ title, body, courseName }));

/** Opens a blank window synchronously (call directly from a click handler to avoid pop-up blockers). */
export function openAgreementWindow() { return window.open("", "_blank", "width=860,height=1000"); }

/** Course details + clauses 1–18 as HTML, shared by the printed agreement and the student's online terms step. */
export function termsBodyHtml(data, lang = "en") {
  const tr = TERMS[lang];
  if (tr) {
    const { courseName, duration, dailyTime, location, finalFeePaise, paidPaise, balancePaise } = data;
    const blank = "______________________";
    const sections = Object.keys(tr.s).map((number) => `<h2>${tr.s[number][0]}</h2>${tr.s[number][1]}`).join("");
    const [h, f] = [tr.head, tr.fees];
    return `<h2>${h[0]}</h2><p>${h[1]}</p><table class="parties"><tr><td>${h[2]}</td><td>${escapeHtml(courseName)}</td></tr><tr><td>${h[3]}</td><td>${escapeHtml(duration) || blank}</td></tr><tr><td>${h[4]}</td><td>${escapeHtml(dailyTime) || blank}</td></tr><tr><td>${h[5]}</td><td>${escapeHtml(location)}</td></tr></table><p>${h[6]}</p><p>${h[7]}</p><h2>${f[0]}</h2><p>${f[1]}</p><table class="fees"><tr><td>${f[2]}</td><td>${escapeHtml(money(finalFeePaise)) || "₹ ______________"}</td></tr>${paidPaise == null ? "" : `<tr><td>${f[3]}</td><td>${escapeHtml(money(paidPaise))}</td></tr><tr><td>${f[4]}</td><td>${escapeHtml(money(balancePaise))}</td></tr>`}</table><p>${f[5]}</p><p>${f[6]}</p>${sections}`;
  }
  const { courseName, duration, dailyTime, location, finalFeePaise, paidPaise, balancePaise } = data;
  const parts = SECTIONS(courseName);
  const sectionHtml = parts.map((section) => section.body === null ? `<h2>${escapeHtml(section.title)}</h2><p>The student agrees to pay the course fees as communicated by the Academy.</p><table class="fees"><tr><td>Total Course Fee</td><td>${escapeHtml(money(finalFeePaise)) || "₹ ______________"}</td></tr><tr><td>Advance Payment</td><td>${escapeHtml(money(paidPaise)) || "₹ ______________"}</td></tr><tr><td>Balance Amount</td><td>${escapeHtml(money(balancePaise)) || "₹ ______________"}</td></tr></table><p>Full payment must be completed <b>before course commencement unless otherwise approved by the Academy</b>.</p><p>The Academy reserves the right to <b>deny participation if payment obligations are not fulfilled</b>.</p>` : `<h2>${escapeHtml(section.title)}</h2>${section.body}`).join("");
  return `  <h2>1. COURSE DETAILS</h2>
  <p>The student agrees to enroll in the following culinary training program:</p>
  <table class="parties"><tr><td>Course Name:</td><td>${escapeHtml(courseName)}</td></tr><tr><td>Course Duration:</td><td>${escapeHtml(duration) || "______________________"}</td></tr><tr><td>Daily Training Time:</td><td>${escapeHtml(dailyTime) || "______________________"}</td></tr><tr><td>Training Location:</td><td>${escapeHtml(location)}</td></tr></table>
  <p>The course may include practical demonstrations, hands-on training, food safety education, commercial kitchen workflow, menu preparation, and related culinary skills.</p>
  <p>The Academy reserves the right to <b>modify training content, schedule, instructors, or curriculum</b> when necessary for academic or operational purposes.</p>
${sectionHtml}`;
}

export function renderAgreement(win, data) {
  const { academyName, location, student, idNumber, phone, place, email, courseName, duration, dailyTime, stay, finalFeePaise, paidPaise, balancePaise } = data;
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Enrollment agreement — ${escapeHtml(student)}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;color:#292524;margin:40px 56px;font-size:13px;line-height:1.5}
    h1{font-size:18px;margin:0;text-align:center}h1+h1{font-size:15px;margin-top:4px}.sub{text-align:center;font-size:13px;margin:2px 0 22px}
    h2{font-size:13px;margin:18px 0 6px;padding-top:10px;border-top:1px solid #d6d3d1;text-transform:uppercase}
    p{margin:6px 0}ul{margin:6px 0 6px 18px;padding:0}li{margin:2px 0}
    .parties td{padding:3px 0;vertical-align:top}.parties td:first-child{width:46%;font-weight:600}
    .fees td{padding:3px 0}.fees td:first-child{width:46%}
    .sign{margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:24px}.line{border-bottom:1px solid #292524;display:inline-block;min-width:200px;height:16px}.sign p{margin:12px 0}
    @media print{body{margin:18mm}h2{break-after:avoid}.sign{break-inside:avoid}}
  </style></head><body>
  ${logoHtml(60)}
  <h1>REGISTRATION FORM</h1><h1>${escapeHtml(courseName.toUpperCase())}</h1><p class="sub">STUDENT ENROLLMENT AGREEMENT</p>
  <h2 style="border:0;margin-top:0">${escapeHtml(academyName.toUpperCase())} – CULINARY TRAINING INSTITUTE</h2>
  <p>This Student Enrollment Agreement ("Agreement") is entered into between <b>${escapeHtml(academyName)}</b>, located at ${escapeHtml(location)} (hereinafter referred to as the <b>“Academy”</b>) AND:</p>
  <table class="parties"><tr><td>Student Name:</td><td>${escapeHtml(student)}</td></tr><tr><td>ID Number (Aadhar / Passport / License):</td><td>${escapeHtml(idNumber) || "______________________"}</td></tr><tr><td>Phone / WhatsApp:</td><td>${escapeHtml(phone)}</td></tr><tr><td>City / Town:</td><td>${escapeHtml(place) || "______________________"}</td></tr><tr><td>Email:</td><td>${escapeHtml(email) || "______________________"}</td></tr><tr><td>Accommodation (stay):</td><td>${stay == null ? "______________________" : stay ? "Required" : "Not required"}</td></tr></table>
  <p>Hereinafter referred to as the <b>“Student.”</b> By signing this Agreement, the Student agrees to comply with all terms and conditions set forth by <b>${escapeHtml(academyName)}</b>.</p>
  ${termsBodyHtml(data)}
  <div class="sign"><div><p>Student Name: <span class="line"></span></p><p>Student Signature: <span class="line"></span></p><p>Date: <span class="line"></span></p></div><div><p><b>Authorized Representative</b><br>For ${escapeHtml(academyName.toUpperCase())}</p><p>Name: <span class="line"></span></p><p>Signature: <span class="line"></span></p><p>Seal: <span class="line"></span></p><p>Date: <span class="line"></span></p></div></div>
  <script>window.onload=function(){window.focus();window.print();}<\/script></body></html>`);
  win.document.close();
}
