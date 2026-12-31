"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PERMISSION_GROUPS, PRESETS, withRequirements, withoutDependents } from "@/constants/permission-groups";

/** Grouped permission chooser. Submits the selection as repeated `permissions` form fields. */
export function PermissionPicker({ available, selected }) {
  const known = new Set(available);
  const [chosen, setChosen] = useState(() => withRequirements(selected.filter((key) => known.has(key))));
  const allKeys = PERMISSION_GROUPS.flatMap((group) => group.items.map(([key]) => key)).filter((key) => known.has(key));

  const toggle = (key) => setChosen((current) => (current.has(key) ? withoutDependents(current, key) : withRequirements([...current, key])));
  const setGroup = (group, on) => setChosen((current) => {
    let next = new Set(current);
    for (const [key] of group.items) { if (!known.has(key)) continue; next = on ? withRequirements([...next, key]) : withoutDependents(next, key); }
    return next;
  });
  const apply = (keys) => setChosen(withRequirements(keys.filter((key) => known.has(key))));

  return (
    <fieldset className="space-y-4 sm:col-span-2">
      <legend className="sr-only">Permissions</legend>
      <div>
        <p className="mb-2 text-sm font-medium text-stone-700">Start from a template</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => <Button key={preset.label} type="button" variant="outline" className="h-9" onClick={() => apply(preset.permissions)}>{preset.label}</Button>)}
          <Button type="button" variant="outline" className="h-9" onClick={() => apply(allKeys)}>Select all</Button>
          <Button type="button" variant="outline" className="h-9 text-stone-600" onClick={() => setChosen(new Set())}>Clear</Button>
        </div>
        <p className="mt-2 text-xs text-stone-500">{chosen.size} of {allKeys.length} permissions selected. Ticking a permission also ticks the ones it needs, for example Manage ticks View.</p>
      </div>

      <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
        {PERMISSION_GROUPS.map((group) => {
          const items = group.items.filter(([key]) => known.has(key));
          if (!items.length) return null;
          const all = items.every(([key]) => chosen.has(key));
          return (
            <div key={group.label} className="grid grid-cols-1 gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[170px_1fr] sm:items-center">
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-900"><input type="checkbox" className="accent-primary" checked={all} onChange={() => setGroup(group, !all)} aria-label={`All ${group.label} permissions`} />{group.label}</label>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                {items.map(([key, text]) => <label key={key} className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" className="accent-primary" checked={chosen.has(key)} onChange={() => toggle(key)} />{text}</label>)}
              </div>
            </div>
          );
        })}
      </div>
      {[...chosen].map((key) => <input key={key} type="hidden" name="permissions" value={key} />)}
    </fieldset>
  );
}
