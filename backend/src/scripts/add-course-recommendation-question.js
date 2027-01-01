import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Form, FormVersion } from "../models/forms.js";

const QUESTION_LABEL = "Which new course do you recommend we launch next?";

if (!await connectDatabase()) throw new Error("A working MongoDB connection is required");
try {
  const forms = await Form.find({ type: "feedback" });
  if (!forms.length) { process.stdout.write("No feedback forms found.\n"); }
  for (const form of forms) {
    if (form.draftFields.some((field) => field.label === QUESTION_LABEL)) {
      process.stdout.write(`"${form.title}" already has the question; skipped.\n`);
      continue;
    }
    const nextOrder = form.draftFields.length;
    form.draftFields.push(
      {
        fieldId: `q${nextOrder + 1}`,
        label: QUESTION_LABEL,
        type: "checkbox",
        required: false,
        order: nextOrder,
        options: ["Pizza", "Burger", "Coffee", "Other"],
        searchable: false,
        active: true,
        description: "",
        placeholder: "",
      },
      {
        fieldId: `q${nextOrder + 2}`,
        label: "If Other, please specify",
        type: "short_text",
        required: false,
        order: nextOrder + 1,
        options: [],
        searchable: false,
        active: true,
        description: "",
        placeholder: "",
      },
    );
    await form.save();

    if (form.status === "published") {
      const latest = await FormVersion.findOne({ form: form._id }).sort({ version: -1 });
      const version = await FormVersion.create({ form: form._id, version: (latest?.version || 0) + 1, fields: form.draftFields, publishedAt: new Date() });
      form.currentVersion = version._id;
      await form.save();
      process.stdout.write(`Added question to "${form.title}" and published version ${version.version}.\n`);
    } else {
      process.stdout.write(`Added question to "${form.title}" (draft, not published — publish it in Form builder when ready).\n`);
    }
  }
} finally {
  await disconnectDatabase();
}
