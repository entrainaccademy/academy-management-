import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Form } from "../models/forms.js";
import { Course } from "../models/academic.js";

const TITLE = "Student Registration Form";
const fields = [];
const add = (label, type, { options = [], required = false, searchable = false } = {}) => fields.push({ fieldId: `q${fields.length + 1}`, label, type, required, order: fields.length, options, searchable, active: true, description: "", placeholder: "" });

add("Student details", "section");
add("Full name (as on ID)", "short_text", { required: true, searchable: true });
add("ID number (Aadhaar / Passport / License)", "short_text", { required: true });
add("Phone / WhatsApp", "phone", { required: true, searchable: true });
add("City / Town", "short_text", { required: true, searchable: true });
add("Email", "email");
add("Do you need accommodation (stay) at the academy?", "radio", { options: ["Yes", "No"], required: true });
add("Health & medical disclosure", "section");
add("Do you have any of the following? Open wounds or infections, contagious illness, food allergies, or a medical condition affecting kitchen work", "radio", { options: ["No", "Yes"], required: true });
add("If yes, please give details", "long_text");
add("Declaration", "section");
add("I have read, understood, and voluntarily agree to all terms and conditions of the Entrain Academy Student Enrollment Agreement (including the strict non-refundable policy, liability waiver and photo/video consent).", "checkbox", { options: ["I agree"], required: true });
add("Date", "date", { required: true });

if (!await connectDatabase()) throw new Error("A working MongoDB connection is required");
try {
  if (await Form.exists({ type: "registration", title: TITLE })) process.stdout.write(`"${TITLE}" already exists; nothing changed.\n`);
  else {
    const courses = await Course.find({ isActive: true }).select("_id").lean();
    await Form.create({ type: "registration", title: TITLE, draftFields: fields, courses: courses.map((course) => course._id), status: "draft" });
    process.stdout.write(`Created draft "${TITLE}" (${fields.length} fields) assigned to ${courses.length} active course(s). Open Form builder and click Publish.\n`);
  }
} finally { await disconnectDatabase(); }
