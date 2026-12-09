"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  inviteDoc,
  invitesCollection,
  mitarbeiterCollection,
  positionCollection,
  publicAccessDoc,
  publicCollection,
  settingsCollection,
  settingsDoc,
  teamCollection,
  tenantDoc,
  userDoc,
  usersCollection,
} from "@/app/lib/firestorePaths";
import { defaultAppSettings } from "@/app/lib/defaultSettings";
import { sha256Hex } from "@/app/lib/password";
import { AdminInvite, TenantUser, UserRole } from "@/app/lib/types";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";

interface TenantRow {
  id: string;
  appName: string;
  active: boolean;
  hasPassword: boolean;
  mitarbeiter: number;
  positionen: number;
  teams: number;
  admins: string[];
}

interface TenantAdmin {
  uid: string;
  email: string;
}

const BATCH_DELETE_LIMIT = 450;

async function deleteDocsInBatches(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += BATCH_DELETE_LIMIT) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + BATCH_DELETE_LIMIT)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export default function SysadminDashboard() {
  const { t } = useI18n();
  const router = useRouter();
  const { ready, isSysAdmin } = useTenant();

  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [users, setUsers] = useState<(TenantUser & { uid: string })[]>([]);
  const [invites, setInvites] = useState<(AdminInvite & { code: string })[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantEmail, setNewTenantEmail] = useState("");
  const [editingTenant, setEditingTenant] = useState<TenantRow | null>(null);
  const editDialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(!!editingTenant, editDialogRef, () => setEditingTenant(null));
  const [editName, setEditName] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editPassword, setEditPassword] = useState("");
  const [clearPassword, setClearPassword] = useState(false);
  const [inviteTenant, setInviteTenant] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("admin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [lastLink, setLastLink] = useState("");

  useEffect(() => {
    if (ready && !isSysAdmin) router.replace("/");
  }, [ready, isSysAdmin, router]);

  useEffect(() => {
    if (!isSysAdmin) return;

    const unsubTenants = onSnapshot(collection(db, "tenants"), async (snap) => {
      const rows: TenantRow[] = [];
      for (const tenantSnap of snap.docs) {
        const [
          settingsSnap,
          publicSnap,
          mitarbeiterSnap,
          positionSnap,
          teamSnap,
        ] = await Promise.all([
          getDoc(settingsDoc(tenantSnap.id)),
          getDoc(publicAccessDoc(tenantSnap.id)),
          getDocs(mitarbeiterCollection(tenantSnap.id)),
          getDocs(positionCollection(tenantSnap.id)),
          getDocs(teamCollection(tenantSnap.id)),
        ]);
        rows.push({
          id: tenantSnap.id,
          appName: settingsSnap.exists()
            ? settingsSnap.data().appName || tenantSnap.id
            : (tenantSnap.data().appName as string) || tenantSnap.id,
          active: settingsSnap.exists()
            ? settingsSnap.data().active !== false
            : true,
          hasPassword:
            publicSnap.exists() && Boolean(publicSnap.data().appPasswordHash),
          mitarbeiter: mitarbeiterSnap.size,
          positionen: positionSnap.size,
          teams: teamSnap.size,
          admins: [],
        });
      }
      setTenants(rows);
      setLoading(false);
    });

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      setUsers(
        snap.docs.map((d) => ({ uid: d.id, ...(d.data() as TenantUser) })),
      );
    });

    const unsubInvites = onSnapshot(invitesCollection(), (snap) => {
      setInvites(
        snap.docs.map((d) => ({
          code: d.id,
          ...(d.data() as AdminInvite),
        })),
      );
    });

    return () => {
      unsubTenants();
      unsubUsers();
      unsubInvites();
    };
  }, [isSysAdmin]);

  const adminsByTenant = useMemo(() => {
    const map: Record<string, TenantAdmin[]> = {};
    users.forEach((u) => {
      if ((u.role === "admin" || u.role === "hauptordner") && u.tenantId) {
        (map[u.tenantId] ||= []).push({ uid: u.uid, email: u.email });
      }
    });
    return map;
  }, [users]);

  const createTenant = async () => {
    if (!newTenantName.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const slug = newTenantName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 30);
      const tenantId = `${slug || "team"}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;

      const settings = defaultAppSettings();
      settings.appName = newTenantName.trim();
      // Das Parent-Dokument muss explizit existieren, sonst erscheint der
      // Tenant nicht in der Übersicht (Subcollections erzeugen es nicht).
      await setDoc(doc(db, "tenants", tenantId), {
        appName: newTenantName.trim(),
        createdBy: "sysadmin",
        createdAt: serverTimestamp(),
      });
      await setDoc(settingsDoc(tenantId), settings);
      await setDoc(publicAccessDoc(tenantId), { appPasswordHash: "" });

      let link = "";
      if (newTenantEmail.trim()) {
        link = await createInvite(tenantId, newTenantEmail.trim());
      }
      setLastLink(link);
      setNewTenantName("");
      setNewTenantEmail("");
      setMessage(t("sysadmin.tenantCreated"));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async (
    tenantId: string,
    email: string,
    role: UserRole = "admin",
    name = "",
  ) => {
    const code = crypto.randomUUID().replace(/-/g, "");
    await setDoc(inviteDoc(code), {
      tenantId,
      role,
      email,
      name,
      createdBy: "sysadmin",
      createdAt: serverTimestamp(),
    });
    const link = `${window.location.origin}/admin-registrieren?code=${code}`;
    setLastLink(link);
    return link;
  };

  const handleCreateInvite = async () => {
    if (!inviteTenant || !inviteEmail.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      await createInvite(
        inviteTenant,
        inviteEmail.trim(),
        inviteRole,
        inviteName.trim(),
      );
      setInviteEmail("");
      setInviteName("");
      setMessage(t("sysadmin.inviteCreated"));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeInvite = async (code: string) => {
    if (!window.confirm(t("sysadmin.revokeConfirm"))) return;
    try {
      await deleteDoc(doc(invitesCollection(), code));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    }
  };

  const openEditTenant = (tenant: TenantRow) => {
    setEditingTenant(tenant);
    setEditName(tenant.appName);
    setEditActive(tenant.active);
    setEditPassword("");
    setClearPassword(false);
  };

  const handleSaveTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant || !editName.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const trimmedName = editName.trim();
      const settingsUpdate: Record<string, unknown> = {
        appName: trimmedName,
        active: editActive,
      };
      let nextHasPassword = editingTenant.hasPassword;

      if (clearPassword) {
        settingsUpdate.appPassword = deleteField();
        settingsUpdate.appPasswordHash = deleteField();
        await setDoc(publicAccessDoc(editingTenant.id), {
          appPasswordHash: "",
        });
        nextHasPassword = false;
      } else if (editPassword) {
        const hash = await sha256Hex(editPassword);
        settingsUpdate.appPassword = deleteField();
        settingsUpdate.appPasswordHash = hash;
        await setDoc(publicAccessDoc(editingTenant.id), {
          appPasswordHash: hash,
        });
        nextHasPassword = true;
      }

      await setDoc(settingsDoc(editingTenant.id), settingsUpdate, {
        merge: true,
      });
      await setDoc(
        tenantDoc(editingTenant.id),
        { appName: trimmedName, updatedAt: serverTimestamp() },
        { merge: true },
      );

      setTenants((prev) =>
        prev.map((row) =>
          row.id === editingTenant.id
            ? {
                ...row,
                appName: trimmedName,
                active: editActive,
                hasPassword: nextHasPassword,
              }
            : row,
        ),
      );
      setEditingTenant(null);
      setMessage(t("sysadmin.tenantUpdated"));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdmin = async (admin: TenantAdmin) => {
    if (
      !window.confirm(t("sysadmin.removeAdminConfirm", { email: admin.email }))
    ) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await deleteDoc(userDoc(admin.uid));
      setMessage(t("sysadmin.adminRemoved"));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTenant = async (tenant: TenantRow) => {
    if (
      !window.confirm(
        t("sysadmin.deleteTenantConfirm", {
          name: tenant.appName,
          id: tenant.id,
        }),
      )
    ) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const [
        mitarbeiterSnap,
        positionSnap,
        teamSnap,
        settingsSnap,
        publicSnap,
        invitesSnap,
        usersSnap,
      ] = await Promise.all([
        getDocs(mitarbeiterCollection(tenant.id)),
        getDocs(positionCollection(tenant.id)),
        getDocs(teamCollection(tenant.id)),
        getDocs(settingsCollection(tenant.id)),
        getDocs(publicCollection(tenant.id)),
        getDocs(query(invitesCollection(), where("tenantId", "==", tenant.id))),
        getDocs(query(usersCollection(), where("tenantId", "==", tenant.id))),
      ]);

      const refsToDelete: DocumentReference[] = [
        ...mitarbeiterSnap.docs.map((d) => d.ref),
        ...positionSnap.docs.map((d) => d.ref),
        ...teamSnap.docs.map((d) => d.ref),
        ...settingsSnap.docs.map((d) => d.ref),
        ...publicSnap.docs.map((d) => d.ref),
        ...invitesSnap.docs.map((d) => d.ref),
        // Sysadmin-Konten niemals mitlöschen, selbst wenn tenantId gesetzt ist.
        ...usersSnap.docs
          .filter((d) => d.data().role !== "sysadmin")
          .map((d) => d.ref),
      ];

      await deleteDocsInBatches(refsToDelete);
      await deleteDoc(tenantDoc(tenant.id));

      if (inviteTenant === tenant.id) setInviteTenant("");
      setMessage(t("sysadmin.tenantDeleted"));
    } catch (error) {
      console.error(error);
      setMessage(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  if (!ready || (!isSysAdmin && !loading)) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="p-4 bg-base-200 space-y-8">
      <h1 className="text-2xl font-bold">{t("sysadmin.title")}</h1>

      <section>
        <h2 className="text-xl font-semibold mb-3">
          {t("sysadmin.instances")}
        </h2>
        {loading ? (
          <span className="loading loading-spinner loading-md" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th scope="col">{t("sysadmin.name")}</th>
                  <th scope="col">ID</th>
                  <th scope="col">{t("sysadmin.mitarbeiter")}</th>
                  <th scope="col">{t("sysadmin.positionen")}</th>
                  <th scope="col">{t("sysadmin.teams")}</th>
                  <th scope="col">{t("sysadmin.admins")}</th>
                  <th scope="col"></th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id}>
                    <td className="font-semibold">
                      <span>{tenant.appName}</span>
                      {!tenant.active && (
                        <span className="badge badge-warning badge-sm ml-2">
                          {t("sysadmin.inactive")}
                        </span>
                      )}
                    </td>
                    <td className="font-mono text-xs">{tenant.id}</td>
                    <td>{tenant.mitarbeiter}</td>
                    <td>{tenant.positionen}</td>
                    <td>{tenant.teams}</td>
                    <td>
                      {(adminsByTenant[tenant.id] || [])
                        .map((a) => a.email)
                        .join(", ") || "–"}
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <Link
                          className="btn btn-sm btn-primary"
                          href={`/?tenant=${encodeURIComponent(tenant.id)}`}
                        >
                          {t("sysadmin.open")}
                        </Link>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => openEditTenant(tenant)}
                          disabled={busy}
                        >
                          {t("common.edit")}
                        </button>
                        <button
                          className="btn btn-sm btn-error"
                          onClick={() => handleDeleteTenant(tenant)}
                          disabled={busy}
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">{t("sysadmin.newTenant")}</h2>
            <input
              className="input input-bordered"
              placeholder={t("sysadmin.name")}
              value={newTenantName}
              onChange={(e) => setNewTenantName(e.target.value)}
            />
            <input
              className="input input-bordered"
              type="email"
              placeholder={t("sysadmin.firstAdminEmail")}
              value={newTenantEmail}
              onChange={(e) => setNewTenantEmail(e.target.value)}
            />
            <button
              className="btn btn-primary"
              onClick={createTenant}
              disabled={busy || !newTenantName.trim()}
            >
              {t("sysadmin.createTenant")}
            </button>
          </div>
        </div>

        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">{t("sysadmin.inviteAdmin")}</h2>
            <select
              className="select select-bordered"
              value={inviteTenant}
              onChange={(e) => setInviteTenant(e.target.value)}
            >
              <option value="">{t("sysadmin.selectTenant")}</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.appName} ({tenant.id})
                </option>
              ))}
            </select>
            <select
              className="select select-bordered"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
            >
              <option value="admin">{t("register.roleAdmin")}</option>
              <option value="hauptordner">
                {t("register.roleHauptordner")}
              </option>
            </select>
            <input
              className="input input-bordered"
              type="email"
              placeholder={t("login.email")}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <input
              className="input input-bordered"
              type="text"
              placeholder={t("register.name")}
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              maxLength={100}
            />
            <button
              className="btn btn-primary"
              onClick={handleCreateInvite}
              disabled={busy || !inviteTenant || !inviteEmail.trim()}
            >
              {t("sysadmin.createInvite")}
            </button>
          </div>
        </div>
      </section>

      {lastLink && (
        <div className="alert alert-success">
          <div className="flex flex-col gap-2 w-full">
            <span>{t("sysadmin.inviteLink")}</span>
            <input
              readOnly
              className="input input-bordered w-full font-mono"
              value={lastLink}
              onClick={(e) => e.currentTarget.select()}
            />
            <button
              className="btn btn-sm"
              onClick={() => navigator.clipboard.writeText(lastLink)}
            >
              {t("common.copy")}
            </button>
          </div>
        </div>
      )}
      {message && <p className="text-info">{message}</p>}

      <section>
        <h2 className="text-xl font-semibold mb-3">{t("sysadmin.invites")}</h2>
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th scope="col">{t("sysadmin.tenant")}</th>
                <th scope="col">{t("login.email")}</th>
                <th scope="col">{t("sysadmin.status")}</th>
                <th scope="col">{t("sysadmin.inviteLink")}</th>
                <th scope="col"></th>
              </tr>
            </thead>
            <tbody>
              {invites.map((invite) => (
                <tr key={invite.code}>
                  <td className="font-mono text-xs">{invite.tenantId}</td>
                  <td>{invite.email || "–"}</td>
                  <td>
                    {invite.usedBy ? t("sysadmin.used") : t("sysadmin.pending")}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm"
                      onClick={() =>
                        navigator.clipboard.writeText(
                          `${window.location.origin}/admin-registrieren?code=${invite.code}`,
                        )
                      }
                    >
                      {t("common.copy")}
                    </button>
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-error"
                      onClick={() => handleRevokeInvite(invite.code)}
                    >
                      {t("common.delete")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">{t("sysadmin.tools")}</h2>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-secondary" href="/migration">
            {t("sysadmin.migration")}
          </Link>
          <Link className="btn btn-secondary" href="/sysadmin/users">
            {t("sysadmin.manageUsers")}
          </Link>
        </div>
      </section>

      {editingTenant && (
        <div
          className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
          aria-hidden="true"
        >
          <div
            ref={editDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-tenant-modal-title"
            tabIndex={-1}
            className="card bg-base-100 shadow-xl w-full max-w-lg"
          >
            <form className="card-body gap-4" onSubmit={handleSaveTenant}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 id="edit-tenant-modal-title" className="card-title">
                    {t("sysadmin.editTenant")}
                  </h2>
                  <p className="font-mono text-xs text-base-content/70">
                    {editingTenant.id}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-circle btn-sm"
                  aria-label={t("common.close")}
                  onClick={() => setEditingTenant(null)}
                  disabled={busy}
                >
                  ✕
                </button>
              </div>

              <label className="form-control w-full">
                <span className="label-text mb-1">{t("sysadmin.name")}</span>
                <input
                  className="input input-bordered w-full"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                />
                <span className="text-sm">{t("sysadmin.active")}</span>
              </label>

              <div className="form-control w-full">
                <label
                  className="label-text mb-1"
                  htmlFor="edit-tenant-password"
                >
                  {t("sysadmin.passwordOptional")}
                </label>
                <input
                  id="edit-tenant-password"
                  type="password"
                  className="input input-bordered w-full"
                  value={editPassword}
                  disabled={clearPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder={t("login.passwordPlaceholder")}
                />
                {editingTenant.hasPassword && (
                  <label className="flex items-center gap-2 mt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={clearPassword}
                      onChange={(e) => setClearPassword(e.target.checked)}
                    />
                    <span className="text-sm">
                      {t("sysadmin.clearPassword")}
                    </span>
                  </label>
                )}
              </div>

              <div>
                <p className="label-text mb-2">{t("sysadmin.admins")}</p>
                {(adminsByTenant[editingTenant.id] || []).length === 0 ? (
                  <p className="text-sm text-base-content/70">
                    {t("common.none")}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {(adminsByTenant[editingTenant.id] || []).map((admin) => (
                      <li
                        key={admin.uid}
                        className="flex items-center justify-between gap-2 rounded bg-base-200 px-3 py-2 text-sm"
                      >
                        <span className="truncate">{admin.email}</span>
                        <button
                          type="button"
                          className="btn btn-xs btn-error"
                          onClick={() => handleRemoveAdmin(admin)}
                          disabled={busy}
                        >
                          {t("common.delete")}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card-actions justify-end pt-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setEditingTenant(null)}
                  disabled={busy}
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || !editName.trim()}
                >
                  {busy ? t("common.saving") : t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
