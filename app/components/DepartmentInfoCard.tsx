"use client";

import React, { useEffect, useRef, useState } from "react";
import { setDoc } from "firebase/firestore";
import { publicAccessDoc, settingsDoc } from "@/app/lib/firestorePaths";
import { useData } from "@/app/lib/DataProvider";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import ClientTipTap from "@/app/components/ClientTipTap";

/** Abteilungs-Info: wird in den Settings und öffentlich für /meine-schichten gespeichert. */
export default function DepartmentInfoCard() {
  const { settings } = useData();
  const { tenantId } = useTenant();
  const { t } = useI18n();

  const contextValue = settings?.info || "";
  const [info, setInfo] = useState(contextValue);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const savedValueRef = useRef(contextValue);

  useEffect(() => {
    if (contextValue !== savedValueRef.current) {
      setInfo(contextValue);
      savedValueRef.current = contextValue;
    }
  }, [contextValue]);

  useEffect(() => {
    if (!tenantId || info === savedValueRef.current) return;
    const timeoutId = setTimeout(async () => {
      setStatus("saving");
      try {
        await setDoc(settingsDoc(tenantId), { info }, { merge: true });
        await setDoc(publicAccessDoc(tenantId), { info }, { merge: true });
        savedValueRef.current = info;
        setStatus("saved");
      } catch (error) {
        console.error("Fehler beim Speichern der Abteilungs-Info:", error);
        setStatus("error");
      }
    }, 800);
    return () => clearTimeout(timeoutId);
  }, [info, tenantId]);

  useEffect(() => {
    if (status === "idle" || status === "saving") return;
    const timeoutId = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(timeoutId);
  }, [status]);

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title">{t("settings.info")}</h5>
      </div>
      <div className="card-body">
        <p className="text-base-content/70 mb-3">{t("settings.infoDesc")}</p>
        <ClientTipTap
          initialContent={info}
          onContentChange={setInfo}
          placeholder={t("settings.infoPlaceholder")}
        />
      </div>
      <div className="card-footer">
        {status === "saving" && (
          <span className="text-info">{t("settings.saving")}</span>
        )}
        {status === "saved" && (
          <span role="status" className="text-success">
            {t("settings.saved")}
          </span>
        )}
        {status === "error" && (
          <span role="alert" className="text-error">
            {t("common.error")}!
          </span>
        )}
      </div>
    </div>
  );
}
