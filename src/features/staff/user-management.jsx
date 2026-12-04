"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

export function UserManagement() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [temporaryCredential, setTemporaryCredential] = useState(null);

  async function refresh() {
    const [userData, roleData, catalog] = await Promise.all([
      apiRequest("/v1/users"), apiRequest("/v1/roles"), apiRequest("/v1/roles/catalog"),
    ]);
    setUsers(userData.items);
    setRoles(roleData.items);
    setPermissions(catalog.permissions);
  }

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/v1/users"), apiRequest("/v1/roles"), apiRequest("/v1/roles/catalog")])
      .then(([userData, roleData, catalog]) => {
        if (!active) return;
        setUsers(userData.items);
        setRoles(roleData.items);
        setPermissions(catalog.permissions);
      })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submitUser(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest("/v1/users", { method: "POST", body: JSON.stringify({ fullName: fields.get("fullName"), email: fields.get("email"), initialPassword: fields.get("initialPassword"), roles: [fields.get("role")] }) });
      form.reset();
      await refresh();
      setNotice("Staff user created. They must change their password at first sign-in.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function submitRole(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest("/v1/roles", { method: "POST", body: JSON.stringify({ key: fields.get("key"), name: fields.get("name"), permissions: fields.getAll("permissions") }) });
      form.reset();
      await refresh();
      setNotice("Role created.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function toggleUser(user) {
    if (!window.confirm(`${user.isActive ? "Deactivate" : "Reactivate"} ${user.fullName}?`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest(`/v1/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !user.isActive }) });
      await refresh();
      setNotice("Staff user updated.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function assignRole(event, user) {
    event.preventDefault();
    const roleId = new FormData(event.currentTarget).get("role");
    if (!window.confirm(`Change ${user.fullName}'s role? Their current sessions will end.`)) return;
    setBusy(true); setError(""); setNotice(""); setTemporaryCredential(null);
    try {
      await apiRequest(`/v1/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ roles: [roleId] }) });
      await refresh();
      setNotice("Role assignment updated.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function resetPassword(user) {
    if (!window.confirm(`Reset ${user.fullName}'s password and end their current sessions?`)) return;
    setBusy(true); setError(""); setNotice(""); setTemporaryCredential(null);
    try {
      const data = await apiRequest(`/v1/users/${user.id}/reset-password`, { method: "POST" });
      setTemporaryCredential({ name: user.fullName, password: data.temporaryPassword });
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function saveRole(event, role) {
    event.preventDefault();
    const selected = new FormData(event.currentTarget).getAll("permissions");
    setBusy(true); setError(""); setNotice(""); setTemporaryCredential(null);
    try {
      await apiRequest(`/v1/roles/${role.id}`, { method: "PATCH", body: JSON.stringify({ permissions: selected }) });
      await refresh();
      setNotice(`Permissions updated for ${role.name}.`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  if (loading) return <p role="status" className="text-sm text-stone-600">Loading staff accounts…</p>;
  return <div className="space-y-10">
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {temporaryCredential && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm"><p className="font-semibold">Temporary password for {temporaryCredential.name}</p><p className="mt-2 break-all font-mono">{temporaryCredential.password}</p><p className="mt-2 text-stone-600">Copy it now and share it privately. It will disappear when you leave this page. The user must change it at sign-in.</p><Button variant="outline" className="mt-3" onClick={() => setTemporaryCredential(null)}>Dismiss</Button></div>}
    <section><h2 className="text-lg font-semibold">Staff users</h2><div className="mt-4 overflow-x-auto rounded-xl border border-stone-200 bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-stone-50 text-stone-600"><tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Roles</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-t border-stone-100"><td className="p-4 font-medium">{user.fullName}</td><td className="p-4">{user.email}</td><td className="p-4">{user.roles.map((role) => role.name).join(", ")}</td><td className="p-4">{user.isActive ? "Active" : "Inactive"}</td><td className="p-4">{user.roles.some((role) => role.key === "super_admin") ? "Protected" : <Button variant="outline" disabled={busy} onClick={() => toggleUser(user)}>{user.isActive ? "Deactivate" : "Reactivate"}</Button>}</td></tr>)}</tbody></table>{users.length === 0 && <p className="p-6 text-sm text-stone-500">No staff users found.</p>}</div></section>
    <section><h2 className="text-lg font-semibold">Account controls</h2><div className="mt-4 space-y-3">{users.filter((user) => !user.roles.some((role) => role.key === "super_admin")).map((user) => <div key={user.id} className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4"><div><p className="font-medium">{user.fullName}</p><p className="text-sm text-stone-500">{user.email}</p></div><form onSubmit={(event) => assignRole(event, user)} className="flex flex-wrap items-end gap-2"><label className="text-sm">Assigned role<select name="role" defaultValue={user.roles[0]?.id || ""} className="mt-1 block rounded-lg border border-stone-300 p-2">{roles.filter((role) => role.key !== "super_admin").map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label><Button variant="outline" type="submit" disabled={busy}>Save role</Button></form><Button variant="outline" disabled={busy} onClick={() => resetPassword(user)}>Reset password</Button></div>)}</div></section>
    <section className="grid gap-8 lg:grid-cols-2"><form onSubmit={submitUser} className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold">Add staff user</h2><label className="block text-sm">Full name<input name="fullName" required minLength={2} className="mt-1 w-full rounded-lg border border-stone-300 p-2" /></label><label className="block text-sm">Email<input name="email" type="email" required className="mt-1 w-full rounded-lg border border-stone-300 p-2" /></label><label className="block text-sm">Initial password<input name="initialPassword" type="password" autoComplete="new-password" required minLength={12} className="mt-1 w-full rounded-lg border border-stone-300 p-2" /></label><label className="block text-sm">Role<select name="role" required className="mt-1 w-full rounded-lg border border-stone-300 p-2" defaultValue=""><option value="" disabled>Choose a role</option>{roles.filter((role) => role.key !== "super_admin").map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label><Button type="submit" disabled={busy || roles.filter((role) => role.key !== "super_admin").length === 0}>Create user</Button></form><form onSubmit={submitRole} className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold">Add role</h2><label className="block text-sm">Role key<input name="key" required pattern="[a-z][a-z0-9_]{2,39}" placeholder="admission_executive" className="mt-1 w-full rounded-lg border border-stone-300 p-2" /></label><label className="block text-sm">Display name<input name="name" required minLength={2} className="mt-1 w-full rounded-lg border border-stone-300 p-2" /></label><label className="block text-sm">Permissions<select name="permissions" multiple size={7} className="mt-1 w-full rounded-lg border border-stone-300 p-2">{permissions.map((permission) => <option key={permission} value={permission}>{permission}</option>)}</select><span className="mt-1 block text-xs text-stone-500">Hold Ctrl or Command to select multiple permissions.</span></label><Button type="submit" disabled={busy}>Create role</Button></form></section>
    <section><h2 className="text-lg font-semibold">Role permissions</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{roles.map((role) => <form key={role.id} onSubmit={(event) => saveRole(event, role)} className="rounded-xl border border-stone-200 bg-white p-5"><h3 className="font-semibold">{role.name}</h3><p className="mt-1 text-xs text-stone-500">{role.key}</p>{role.configurable ? <><label className="mt-4 block text-sm">Permissions<select name="permissions" multiple size={6} defaultValue={role.permissions} className="mt-1 w-full rounded-lg border border-stone-300 p-2">{permissions.map((permission) => <option key={permission} value={permission}>{permission}</option>)}</select></label><Button variant="outline" type="submit" disabled={busy} className="mt-3">Save permissions</Button></> : <p className="mt-3 text-sm text-stone-500">Protected system role</p>}</form>)}</div></section>
  </div>;
}
