"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { PageHeader } from "@/components/layout/page-header";
import { apiRequest } from "@/lib/api-client";
import { Notify, useToast } from "@/components/ui/toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PermissionPicker } from "@/features/staff/permission-picker";
import { PasswordInput } from "@/components/ui/password-input";

/** Internal key made from the role name (sales_executive), kept unique among existing roles. */
function roleKeyFor(name, roles) {
  let base = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "role";
  if (!/^[a-z]/.test(base)) base = `role_${base}`;
  base = base.slice(0, 34).padEnd(3, "x");
  const used = new Set(roles.map((role) => role.key));
  let key = base; let counter = 2;
  while (used.has(key) || key === "super_admin") key = `${base}_${counter++}`;
  return key;
}

export function UserManagement({ title = "Users & roles" }) {
  const { confirm } = useToast();
  const [dialog, setDialog] = useState(null);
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
      setDialog(null);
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
      await apiRequest("/v1/roles", { method: "POST", body: JSON.stringify({ key: roleKeyFor(String(fields.get("name") || ""), roles), name: String(fields.get("name") || "").trim(), permissions: fields.getAll("permissions") }) });
      form.reset();
      await refresh();
      setDialog(null);
      setNotice("Role created.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function toggleUser(user) {
    if (!(await confirm({ message: `${user.isActive ? "Deactivate" : "Reactivate"} ${user.fullName}?`, confirmLabel: "Yes, continue", danger: true }))) return;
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
    if (!(await confirm({ message: `Change ${user.fullName}'s role? Their current sessions will end.`, confirmLabel: "Yes, continue", danger: false }))) return;
    setBusy(true); setError(""); setNotice(""); setTemporaryCredential(null);
    try {
      await apiRequest(`/v1/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ roles: [roleId] }) });
      await refresh();
      setDialog(null);
      setNotice("Role assignment updated.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function resetPassword(user) {
    if (!(await confirm({ message: `Reset ${user.fullName}'s password and end their current sessions?`, confirmLabel: "Yes, continue", danger: true }))) return;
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
      setDialog(null);
      setNotice(`Permissions updated for ${role.name}.`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  if (loading) return <PageSkeleton rows={6} toolbar={false} />;
  const assignable = roles.filter((role) => role.key !== "super_admin");
  const isProtected = (user) => user.roles.some((role) => role.key === "super_admin");
  const close = (open) => { if (!open) setDialog(null); };

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>
        <Button type="button" variant="outline" className="h-11 px-5" onClick={() => setDialog({ type: "role" })}>Add role</Button>
        <Button type="button" className="h-11 gap-2 px-5" onClick={() => setDialog({ type: "user" })}><Plus size={16} aria-hidden="true" />Add staff user</Button>
      </PageHeader>

      {temporaryCredential && (
        <div role="status" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-semibold">Temporary password for {temporaryCredential.name}</p>
          <p className="mt-2 break-all font-mono">{temporaryCredential.password}</p>
          <p className="mt-2 text-stone-600">Copy it now and share it privately. It will disappear when you leave this page. The user must change it at sign-in.</p>
          <Button variant="outline" className="mt-3" onClick={() => setTemporaryCredential(null)}>Dismiss</Button>
        </div>
      )}

      <section className="mb-8 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <h2 className="border-b border-stone-100 px-5 py-4 text-base font-semibold text-stone-900">Staff users</h2>
        {users.length ? (
          <Table className="min-w-[720px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="pl-5 font-semibold text-stone-900">{user.fullName}</TableCell>
                  <TableCell className="text-stone-600">{user.email}</TableCell>
                  <TableCell>{user.roles.map((role) => role.name).join(", ")}</TableCell>
                  <TableCell><Badge variant={user.isActive ? "success" : "default"}>{user.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell className="pr-5">
                    {isProtected(user) ? <p className="text-right text-xs text-stone-500">Protected account</p> : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="outline" disabled={busy} onClick={() => setDialog({ type: "assign", user })}>Change role</Button>
                        <Button variant="outline" disabled={busy} onClick={() => resetPassword(user)}>Reset password</Button>
                        <Button variant="outline" disabled={busy} onClick={() => toggleUser(user)} className={user.isActive ? "text-red-700" : ""}>{user.isActive ? "Deactivate" : "Reactivate"}</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="p-8 text-center text-sm text-stone-500">No staff users found.</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <h2 className="border-b border-stone-100 px-5 py-4 text-base font-semibold text-stone-900">Roles</h2>
        <Table className="min-w-[560px]">
          <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Role</TableHead><TableHead>Permissions</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>
            {roles.map((role) => (
              <TableRow key={role.id}>
                <TableCell className="pl-5"><p className="font-semibold text-stone-900">{role.name}</p><p className="text-xs text-stone-500">{role.key}</p></TableCell>
                <TableCell className="text-stone-600">{role.permissions.includes("*") ? "Full access" : `${role.permissions.length} permissions`}</TableCell>
                <TableCell className="pr-5 text-right">{role.configurable ? <Button variant="outline" disabled={busy} onClick={() => setDialog({ type: "perms", role })}>Edit permissions</Button> : <span className="text-xs text-stone-500">Protected system role</span>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <FormDialog open={dialog?.type === "user"} onOpenChange={close} title="Add staff user" description="They must change the password at first sign-in." onSubmit={submitUser} busy={busy} submitLabel="Create user" formKey="user">
        <Field label="Full name"><Input name="fullName" required minLength={2} /></Field>
        <Field label="Email"><Input name="email" type="email" required /></Field>
        <Field label="Initial password"><PasswordInput name="initialPassword" autoComplete="new-password" required /></Field>
        <Field label="Role"><Select name="role" required defaultValue=""><option value="" disabled>Choose a role</option>{assignable.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select></Field>
      </FormDialog>

      <FormDialog open={dialog?.type === "role"} onOpenChange={close} title="Add role" onSubmit={submitRole} busy={busy} submitLabel="Create role" formKey="role" size="max-w-4xl">
        <Field label="Role name" className="sm:col-span-2"><Input name="name" required minLength={2} maxLength={80} placeholder="e.g. Sales Executive" /></Field>
        <PermissionPicker available={permissions} selected={[]} />
      </FormDialog>

      <FormDialog open={dialog?.type === "assign"} onOpenChange={close} title="Change role" description={dialog?.user ? `${dialog.user.fullName} — their current sessions will end.` : ""} onSubmit={(event) => assignRole(event, dialog.user)} busy={busy} submitLabel="Save role" formKey={dialog?.user?.id || "assign"} bodyClassName="sm:grid-cols-1">
        <Field label="Assigned role"><Select name="role" defaultValue={dialog?.user?.roles[0]?.id || ""}>{assignable.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select></Field>
      </FormDialog>

      <FormDialog open={dialog?.type === "perms"} onOpenChange={close} title={dialog?.role ? `Permissions — ${dialog.role.name}` : "Permissions"} onSubmit={(event) => saveRole(event, dialog.role)} busy={busy} submitLabel="Save permissions" formKey={dialog?.role?.id || "perms"} size="max-w-4xl">
        <PermissionPicker available={permissions} selected={dialog?.role?.permissions || []} />
      </FormDialog>
    </div>
  );
}
