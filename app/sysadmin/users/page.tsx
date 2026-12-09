"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

interface UserRow {
  uid: string;
  email: string;
  name: string | null;
  role: string | null;
  tenantId: string | null;
  tenantName: string | null;
  hasFirestoreDoc: boolean;
  disabled: boolean | null;
  emailVerified: boolean | null;
  creationTime: string | null;
  lastSignInTime: string | null;
}

const formatDate = (value: string | null): string => {
  if (!value) return "–";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

export default function SysadminUsersPage() {
  const { t } = useI18n();
  const router = useRouter();
  const { ready, isSysAdmin } = useTenant();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [callerUid, setCallerUid] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyUid, setBusyUid] = useState("");

  useEffect(() => {
    if (ready && !isSysAdmin) router.replace("/");
  }, [ready, isSysAdmin, router]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setError(t("sysadmin.loginRequired"));
        setLoading(false);
        return;
      }
      const response = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || t("common.error"));
        return;
      }
      setUsers(data.users || []);
      setCallerUid(data.callerUid || "");
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (ready && isSysAdmin) void loadUsers();
  }, [ready, isSysAdmin, loadUsers]);

  const roleLabel = (role: string | null) => {
    if (role === "sysadmin") return t("register.roleSysadmin");
    if (role === "admin") return t("register.roleAdmin");
    if (role === "hauptordner") return t("register.roleHauptordner");
    if (role === "member") return t("sysadmin.roleMember");
    return t("sysadmin.roleNone");
  };

  const resetPassword = async (user: UserRow) => {
    const newPassword = window.prompt(
      t("sysadmin.newPasswordPrompt", { email: user.email }),
      "",
    );
    if (newPassword === null) return;
    if (newPassword.length < 6) {
      setError(t("sysadmin.passwordTooShort"));
      return;
    }

    setBusyUid(user.uid);
    setError("");
    setMessage("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("no token");
      const response = await fetch("/api/admin/users/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: user.uid, password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("common.error"));
      setMessage(t("sysadmin.passwordResetSuccess", { email: user.email }));
    } catch (err) {
      setError((err as Error).message || t("common.error"));
    } finally {
      setBusyUid("");
    }
  };

  const changeRole = async (user: UserRow, role: string) => {
    setBusyUid(user.uid);
    setError("");
    setMessage("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("no token");
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: user.uid, role }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("common.error"));
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, role } : u)),
      );
      setMessage(
        t("sysadmin.roleChanged", {
          email: user.email,
          role: roleLabel(role),
        }),
      );
    } catch (err) {
      setError((err as Error).message || t("common.error"));
    } finally {
      setBusyUid("");
    }
  };

  const editName = async (user: UserRow) => {
    const next = window.prompt(
      t("sysadmin.users.namePrompt", { email: user.email }),
      user.name || "",
    );
    if (next === null) return;
    const trimmed = next.trim().slice(0, 100);
    setBusyUid(user.uid);
    setError("");
    setMessage("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("no token");
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: user.uid, name: trimmed }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("common.error"));
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === user.uid ? { ...u, name: trimmed || null } : u,
        ),
      );
      setMessage(t("sysadmin.users.nameChanged", { email: user.email }));
    } catch (err) {
      setError((err as Error).message || t("common.error"));
    } finally {
      setBusyUid("");
    }
  };

  const removeUser = async (user: UserRow) => {
    if (
      !window.confirm(t("sysadmin.deleteUserConfirm", { email: user.email }))
    ) {
      return;
    }

    setBusyUid(user.uid);
    setError("");
    setMessage("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("no token");
      const response = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: user.uid }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("common.error"));
      setMessage(t("sysadmin.userDeleted", { email: user.email }));
      await loadUsers();
    } catch (err) {
      setError((err as Error).message || t("common.error"));
    } finally {
      setBusyUid("");
    }
  };

  if (!ready || !isSysAdmin) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="p-4 bg-base-200 space-y-4">
      <h1 className="text-2xl font-bold">{t("sysadmin.usersTitle")}</h1>
      <p className="text-base-content/70">{t("sysadmin.usersDesc")}</p>
      <Link href="/sysadmin" className="link link-primary text-sm">
        {t("common.back")}
      </Link>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <span className="loading loading-spinner loading-md" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th scope="col">E-Mail</th>
                <th scope="col">{t("sysadmin.users.name")}</th>
                <th scope="col">UID</th>
                <th scope="col">{t("sysadmin.role")}</th>
                <th scope="col">{t("sysadmin.tenant")}</th>
                <th scope="col">{t("sysadmin.status")}</th>
                <th scope="col">{t("sysadmin.createdAt")}</th>
                <th scope="col">{t("sysadmin.lastSignIn")}</th>
                <th scope="col"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.uid}>
                  <td className="font-semibold">{user.email || "–"}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <span>{user.name || "–"}</span>
                      {user.hasFirestoreDoc && (
                        <button
                          type="button"
                          className="btn btn-text btn-sm p-0"
                          disabled={busyUid === user.uid}
                          aria-label={t("sysadmin.users.editName")}
                          title={t("sysadmin.users.editName")}
                          onClick={() => void editName(user)}
                        >
                          <span className="icon-[tabler--pencil] size-4"></span>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="font-mono text-xs">{user.uid}</td>
                  <td>
                    <select
                      className="select select-bordered select-sm"
                      value={user.role || ""}
                      disabled={
                        busyUid === user.uid ||
                        user.uid === callerUid ||
                        !user.hasFirestoreDoc
                      }
                      onChange={(e) => void changeRole(user, e.target.value)}
                      aria-label={t("sysadmin.changeRole")}
                      title={
                        !user.hasFirestoreDoc
                          ? t("sysadmin.authOnly")
                          : user.uid === callerUid
                            ? t("sysadmin.roleChangeSelf")
                            : t("sysadmin.changeRole")
                      }
                    >
                      <option value="">{t("sysadmin.roleNone")}</option>
                      <option value="sysadmin">
                        {t("register.roleSysadmin")}
                      </option>
                      <option value="admin">{t("register.roleAdmin")}</option>
                      <option value="hauptordner">
                        {t("register.roleHauptordner")}
                      </option>
                      <option value="member">{t("sysadmin.roleMember")}</option>
                    </select>
                  </td>
                  <td>
                    {user.tenantName || user.tenantId || "–"}
                    {user.tenantName && user.tenantId && (
                      <span className="block font-mono text-xs opacity-60">
                        {user.tenantId}
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {!user.hasFirestoreDoc && (
                        <span className="badge badge-warning badge-sm">
                          {t("sysadmin.authOnly")}
                        </span>
                      )}
                      {user.disabled === true && (
                        <span className="badge badge-error badge-sm">
                          {t("sysadmin.disabled")}
                        </span>
                      )}
                      {user.emailVerified === false && (
                        <span className="badge badge-ghost badge-sm">
                          {t("sysadmin.emailUnverified")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-xs">{formatDate(user.creationTime)}</td>
                  <td className="text-xs">{formatDate(user.lastSignInTime)}</td>
                  <td>
                    <div className="flex gap-1">
                      <button
                        className="btn btn-sm btn-secondary"
                        disabled={busyUid === user.uid}
                        onClick={() => void resetPassword(user)}
                      >
                        {t("sysadmin.resetPassword")}
                      </button>
                      <button
                        className="btn btn-sm btn-error"
                        disabled={
                          busyUid === user.uid || user.uid === callerUid
                        }
                        onClick={() => void removeUser(user)}
                      >
                        {t("common.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center">
                    {t("sysadmin.noUsers")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
