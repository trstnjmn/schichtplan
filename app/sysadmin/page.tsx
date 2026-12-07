"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  inviteDoc,
  invitesCollection,
  mitarbeiterCollection,
  positionCollection,
  publicAccessDoc,
  settingsDoc,
  teamCollection,
} from "@/app/lib/firestorePaths";
import { defaultAppSettings } from "@/app/lib/defaultSettings";
import { AdminInvite, TenantUser } from "@/app/lib/types";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

interface TenantRow {
  id: string;
  appName: string;
  mitarbeiter: number;
  positionen: number;
  teams: number;
  admins: string[];
}

export default function SysadminDashboard() {
  const { t } = useI18n();
  const router = useRouter();
  const { ready, isSysAdmin } = useTenant();

  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [invites, setInvites] = useState<(AdminInvite & { code: string })[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantEmail, setNewTenantEmail] = useState("");
  const [inviteTenant, setInviteTenant] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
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
      for (const tenantDoc of snap.docs) {
        const [settingsSnap, mitarbeiterSnap, positionSnap, teamSnap] =
          await Promise.all([
            getDoc(settingsDoc(tenantDoc.id)),
            getDocs(mitarbeiterCollection(tenantDoc.id)),
            getDocs(positionCollection(tenantDoc.id)),
            getDocs(teamCollection(tenantDoc.id)),
          ]);
        rows.push({
          id: tenantDoc.id,
          appName: settingsSnap.exists()
            ? settingsSnap.data().appName || tenantDoc.id
            : tenantDoc.id,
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
        snap.docs.map((d) => ({ ...(d.data() as TenantUser) })),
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
    const map: Record<string, string[]> = {};
    users.forEach((u) => {
      if (u.role === "admin" && u.tenantId) {
        (map[u.tenantId] ||= []).push(u.email);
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

  const createInvite = async (tenantId: string, email: string) => {
    const code = crypto.randomUUID().replace(/-/g, "");
    await setDoc(inviteDoc(code), {
      tenantId,
      role: "admin",
      email,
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
      await createInvite(inviteTenant, inviteEmail.trim());
      setInviteEmail("");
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
                  <th>{t("sysadmin.name")}</th>
                  <th>ID</th>
                  <th>{t("sysadmin.mitarbeiter")}</th>
                  <th>{t("sysadmin.positionen")}</th>
                  <th>{t("sysadmin.teams")}</th>
                  <th>{t("sysadmin.admins")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id}>
                    <td className="font-semibold">{tenant.appName}</td>
                    <td className="font-mono text-xs">{tenant.id}</td>
                    <td>{tenant.mitarbeiter}</td>
                    <td>{tenant.positionen}</td>
                    <td>{tenant.teams}</td>
                    <td>{(adminsByTenant[tenant.id] || []).join(", ") || "–"}</td>
                    <td>
                      <Link
                        className="btn btn-sm btn-primary"
                        href={`/?tenant=${encodeURIComponent(tenant.id)}`}
                      >
                        {t("sysadmin.open")}
                      </Link>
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
                  {tenant.appName}
                </option>
              ))}
            </select>
            <input
              className="input input-bordered"
              type="email"
              placeholder={t("login.email")}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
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
        <h2 className="text-xl font-semibold mb-3">
          {t("sysadmin.invites")}
        </h2>
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>{t("sysadmin.tenant")}</th>
                <th>{t("login.email")}</th>
                <th>{t("sysadmin.status")}</th>
                <th>{t("sysadmin.inviteLink")}</th>
                <th></th>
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
        <Link className="btn btn-secondary" href="/migration">
          {t("sysadmin.migration")}
        </Link>
      </section>
    </div>
  );
}
