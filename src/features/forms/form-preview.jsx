const inputClass = "mt-1 w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-sm";

function Control({ field }) {
  const options = field.options || [];
  switch (field.type) {
    case "long_text": return <textarea disabled rows={3} className={inputClass} />;
    case "dropdown": return <select disabled className={inputClass}><option>Select…</option>{options.map((option) => <option key={option}>{option}</option>)}</select>;
    case "radio": case "checkbox": return <div className="mt-2 space-y-1.5">{options.map((option) => <label key={option} className="flex items-center gap-2 text-sm text-stone-700"><input disabled type={field.type === "radio" ? "radio" : "checkbox"} />{option}</label>)}</div>;
    case "multi_select": return <div className="mt-2 flex flex-wrap gap-2">{options.map((option) => <span key={option} className="rounded-full border border-stone-300 px-3 py-1 text-xs text-stone-600">{option}</span>)}</div>;
    case "rating": return <div className="mt-2 flex gap-1.5">{[1, 2, 3, 4, 5].map((n) => <span key={n} className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 text-xs text-stone-600">{n}</span>)}</div>;
    case "date": return <input disabled type="date" className={inputClass} />;
    case "number": return <input disabled type="number" className={inputClass} />;
    case "email": return <input disabled type="email" className={inputClass} placeholder="name@example.com" />;
    case "phone": return <input disabled type="tel" className={inputClass} />;
    default: return <input disabled type="text" className={inputClass} />;
  }
}

export function FormPreview({ title, fields }) {
  return <section aria-label="Form preview" className="rounded-2xl border border-dashed border-stone-300 bg-white p-6">
    <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500">Preview — how students will see this form</p>
    <h2 className="text-xl font-semibold text-stone-900">{title || "Untitled form"}</h2>
    {fields.length ? <div className="mt-5 space-y-5">{fields.map((field) => field.type === "section" ? <h3 key={field.fieldId} className="border-b border-stone-200 pb-1 pt-3 text-base font-semibold text-stone-800">{field.label || "Section"}</h3> : <div key={field.fieldId}><span className="text-sm font-medium text-stone-800">{field.label || "Untitled question"}{field.required && <span className="ml-1 text-red-600" aria-label="required">*</span>}</span><Control field={field} /></div>)}</div> : <p className="mt-4 text-sm text-stone-500">Add a field to see it here.</p>}
  </section>;
}
