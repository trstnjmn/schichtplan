"use client";

import React, { useEffect, useState } from "react";
import { auth } from "@/app/lib/firebase";
import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "@firebase/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useI18n } from "@/app/lib/i18n";

export default function Login() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        router.push("/schichten");
      }
    });
    return unsubscribe;
  }, [router]);

  const handleSignIn = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setLoginError("");
    try {
      const persistence = rememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;
      await setPersistence(auth, persistence);
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/schichten");
    } catch (error) {
      console.error("Fehler bei der Anmeldung:", error);
      setLoginError(t("login.loginError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50">
      <div className="lg:w-1/5 md:w-1/3">
        <div className="card w-full shadow-xl bg-base-100 p-4">
          <div className="card-header p-0">
            <h2 className="card-title">{t("login.signIn")}</h2>
          </div>
          <div className="card-body p-0">
            <div className="divider my-0"></div>
            <form
              className="needs-validation peer flex flex-col gap-4"
              noValidate
              onSubmit={(event) => void handleSignIn(event)}
            >
              <div>
                <label className="label-text" htmlFor="userEmail">
                  {t("login.email")}
                </label>
                <input
                  id="userEmail"
                  type="email"
                  className="input"
                  placeholder="example@gmail.com"
                  required={true}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!loginError}
                  aria-describedby={loginError ? "login-error" : undefined}
                />
                {loginError && (
                  <p
                    id="login-error"
                    role="alert"
                    className="text-error text-sm"
                  >
                    {loginError}
                  </p>
                )}
              </div>
              <div>
                <label className="label-text" htmlFor="userPassword">
                  {t("login.password")}
                </label>
                <div className="input">
                  <input
                    id="userPassword"
                    type={showPassword ? "text" : "password"}
                    className="grow"
                    value={password}
                    placeholder={t("login.passwordPlaceholder")}
                    required
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!loginError}
                    aria-describedby={loginError ? "login-error" : undefined}
                  />
                  <button
                    type="button"
                    data-toggle-password='{ "target": "#userPassword" }'
                    className="my-auto ms-4 block cursor-pointer"
                    aria-label={
                      showPassword
                        ? t("login.hidePassword")
                        : t("login.showPassword")
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <span className="icon-[tabler--eye] text-base-content/80 block size-4 shrink-0"></span>
                    ) : (
                      <span className="icon-[tabler--eye-off] text-base-content/80 block size-4 shrink-0"></span>
                    )}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox"
                  id="defaultCheckbox1"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label className="label-text" htmlFor="defaultCheckbox1">
                  {t("login.rememberMe")}
                </label>
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  name="submitButton"
                  className="btn btn-primary"
                  onClick={handleSignIn}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="loading loading-spinner"></span>
                      {t("login.loggingIn")}
                    </>
                  ) : (
                    t("login.signIn")
                  )}
                </button>
              </div>
            </form>
            <Link href="/landingPage" className="link link-primary mt-4 block">
              {t("landing.back")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
