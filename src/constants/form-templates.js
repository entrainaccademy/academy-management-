const RATING = ["Excellent", "Good", "Average", "Poor"];
const AGREE = ["Strongly Agree", "Agree", "Neutral", "Disagree"];

function builder() {
  const fields = [];
  const add = (label, type, { options = [], required = false, searchable = false } = {}) => fields.push({ fieldId: `q${fields.length + 1}`, label, type, required, order: fields.length, options, searchable, description: "", placeholder: "", active: true });
  const group = (title, labels, options) => { add(title, "section"); labels.forEach((label) => add(label, "radio", { options, required: true })); };
  return { fields, add, group };
}

/** Standard registration form. Course, batch dates and fee are filled in automatically, so they are not questions. */
export function registrationTemplate() {
  const { fields, add } = builder();
  add("Student details", "section");
  add("Full name (as on ID)", "short_text", { required: true, searchable: true });
  add("ID number (Aadhaar / Passport / License)", "short_text", { required: true });
  add("Phone / WhatsApp", "phone", { required: true, searchable: true });
  add("City / Town", "short_text", { required: true, searchable: true });
  add("Email", "email");
  add("Health & medical disclosure", "section");
  add("Do you have open wounds or infections, a contagious illness, food allergies, or a medical condition affecting kitchen work?", "radio", { options: ["No", "Yes"], required: true });
  add("If yes, please give details", "long_text");
  add("Declaration", "section");
  add("I have read, understood, and voluntarily agree to all terms and conditions of the Student Enrollment Agreement.", "checkbox", { options: ["I agree"], required: true });
  add("Date", "date", { required: true });
  return fields;
}

/** Standard feedback form. Student, course, dates and trainer are known from the admission. */
export function feedbackTemplate() {
  const { fields, add, group } = builder();
  group("Section 1: Overall Experience", ["Course Content", "Trainer Knowledge", "Trainer Communication", "Practical Sessions", "Classroom Environment", "Equipment Quality", "Hygiene Standards", "Time Management", "Staff Support", "Overall Satisfaction"], RATING);
  add("Section 2: Course Effectiveness", "section");
  add("Did the course meet your expectations?", "radio", { options: ["Exceeded expectations", "Met expectations", "Partially met expectations", "Did not meet expectations"], required: true });
  add("How confident do you feel after completing the course?", "radio", { options: ["Very confident", "Confident", "Somewhat confident", "Not confident"], required: true });
  add("Was the balance between theory and practical training appropriate?", "radio", { options: ["Yes", "No"], required: true });
  add("If No, please explain", "long_text", { searchable: true });
  group("Section 3: Trainer Evaluation", ["Trainer explained concepts clearly", "Encouraged participation", "Answered questions effectively", "Maintained professionalism"], AGREE);
  group("Section 4: Facilities & Infrastructure", ["Kitchen Setup", "Ingredients Quality", "Tools & Equipment", "Cleanliness & Hygiene"], RATING);
  add("Section 5: Honest Feedback", "section");
  add("What did you like most about the course?", "long_text", { searchable: true });
  add("What should we improve? (Be specific)", "long_text", { searchable: true });
  add("What additional courses or topics would you like us to offer?", "long_text", { searchable: true });
  add("Section 6: Recommendation & Future Interest", "section");
  add("Would you recommend us to others?", "radio", { options: ["Definitely", "Probably", "Maybe", "No"], required: true });
  add("How likely are you to enroll in another course with us?", "radio", { options: ["Very likely", "Likely", "Unsure", "Unlikely"], required: true });
  add("Additional Comments", "long_text", { searchable: true });
  return fields;
}

export const templateFor = (type) => (type === "feedback" ? feedbackTemplate() : registrationTemplate());
