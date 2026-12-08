import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Form } from "../models/forms.js";

const TITLE = "Student Feedback Form";
const RATING = ["Excellent", "Good", "Average", "Poor"];
const AGREE = ["Strongly Agree", "Agree", "Neutral", "Disagree"];
const fields = [];
const add = (label, type, options = [], required = false) => fields.push({ fieldId: `q${fields.length + 1}`, label, type, required, order: fields.length, options, searchable: type === "long_text", active: true, description: "", placeholder: "" });
const group = (title, labels, options) => { add(title, "section"); labels.forEach((label) => add(label, "radio", options, true)); };

group("Section 1: Overall Experience", ["Course Content", "Trainer Knowledge", "Trainer Communication", "Practical Sessions", "Classroom Environment", "Equipment Quality", "Hygiene Standards", "Time Management", "Staff Support", "Overall Satisfaction"], RATING);
add("Section 2: Course Effectiveness", "section");
add("Did the course meet your expectations?", "radio", ["Exceeded expectations", "Met expectations", "Partially met expectations", "Did not meet expectations"], true);
add("How confident do you feel after completing the course?", "radio", ["Very confident", "Confident", "Somewhat confident", "Not confident"], true);
add("Was the balance between theory and practical training appropriate?", "radio", ["Yes", "No"], true);
add("If No, please explain", "long_text");
group("Section 3: Trainer Evaluation", ["Trainer explained concepts clearly", "Encouraged participation", "Answered questions effectively", "Maintained professionalism"], AGREE);
group("Section 4: Facilities & Infrastructure", ["Kitchen Setup", "Ingredients Quality", "Tools & Equipment", "Cleanliness & Hygiene"], RATING);
add("Section 5: Honest Feedback", "section");
add("What did you like most about the course?", "long_text");
add("What should we improve? (Be specific)", "long_text");
add("What additional courses or topics would you like us to offer?", "long_text");
add("Section 6: Recommendation & Future Interest", "section");
add("Would you recommend Entrain Culinary School to others?", "radio", ["Definitely", "Probably", "Maybe", "No"], true);
add("How likely are you to enroll in another course with us?", "radio", ["Very likely", "Likely", "Unsure", "Unlikely"], true);
add("Additional Comments", "long_text");

if (!await connectDatabase()) throw new Error("A working MongoDB connection is required");
try {
  if (await Form.exists({ type: "feedback", title: TITLE })) process.stdout.write(`"${TITLE}" already exists; nothing changed.\n`);
  else { const form = await Form.create({ type: "feedback", title: TITLE, draftFields: fields, status: "draft" }); process.stdout.write(`Created draft "${TITLE}" with ${fields.length} fields (id ${form._id}). Assign courses and publish it in Form builder.\n`); }
} finally { await disconnectDatabase(); }
