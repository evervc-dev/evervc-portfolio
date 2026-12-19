"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { adminFetch, ApiError, json } from "@/features/admin/admin-api";

// Sin JIT: Zod no prueba `new Function` (la CSP lo reportaría como violación aunque lo capture)
z.config({ jitless: true });

const credentials = z.object({ email: z.email("Correo inválido"), password: z.string().min(1, "Requerido") });
const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/, "6 dígitos") });

/** DONE: solo en local con APP_MFA_REQUIRED=false; la API ya puso la cookie de sesión. */
type LoginResponse = { step: "TOTP" | "TOTP_SETUP" | "DONE"; challenge: string; otpauthUri?: string; secret?: string };

/** Login en dos pasos. La primera vez muestra el QR para enrolar Google Authenticator/Aegis/1Password. */
export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<LoginResponse | null>(null);
  const credForm = useForm({ resolver: zodResolver(credentials), defaultValues: { email: "", password: "" } });
  const codeForm = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: "" } });

  const submitCreds = credForm.handleSubmit(async (v) => {
    try {
      const res = await adminFetch<LoginResponse>("/auth/login", { method: "POST", body: json(v) });
      if (res.step === "DONE") {
        toast.success("Sesión iniciada (2FA desactivado en local)");
        router.push("/admin");
        return;
      }
      setStep(res);
    } catch (e) {
      toast.error(e instanceof ApiError && e.status === 429 ? "Demasiados intentos. Espera un minuto." : "Credenciales inválidas");
    }
  });

  const submitCode = codeForm.handleSubmit(async (v) => {
    try {
      await adminFetch("/auth/totp", { method: "POST", body: json({ challenge: step!.challenge, code: v.code }) });
      toast.success("Sesión iniciada");
      router.push("/admin");
    } catch {
      codeForm.setError("code", { message: "Código inválido o expirado" });
    }
  });

  const setup = step?.step === "TOTP_SETUP";
  const steps = setup
    ? [{ title: "Contraseña" }, { title: "Enrolar 2FA" }, { title: "Entrar" }]
    : [{ title: "Contraseña" }, { title: "Código 2FA" }, { title: "Entrar" }];

  return (
    <div className="grid min-h-dvh place-items-center bg-dots px-4 py-10">
      <div className="card w-full max-w-md space-y-8 p-8 shadow-2xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <p className="text-sm text-muted">Panel de administración</p>
        </div>
        <Stepper steps={steps} current={step ? 1 : 0} />

        {!step ? (
          <form onSubmit={submitCreds} className="space-y-4" noValidate>
            <Field label="Correo" error={credForm.formState.errors.email?.message}>
              <input type="email" autoComplete="username" {...credForm.register("email")} className="input" />
            </Field>
            <Field label="Contraseña" error={credForm.formState.errors.password?.message}>
              <input type="password" autoComplete="current-password" {...credForm.register("password")} className="input" />
            </Field>
            <Button type="submit" variant="primary" className="w-full" disabled={credForm.formState.isSubmitting}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />Continuar
            </Button>
          </form>
        ) : (
          <form onSubmit={submitCode} className="space-y-5" noValidate>
            {setup && step.otpauthUri && (
              <div className="space-y-3 rounded-[var(--radius-md)] border border-line bg-surface-2 p-4 text-center">
                <p className="text-sm">Escanea este QR con tu app de autenticación. Solo se muestra una vez.</p>
                <div className="mx-auto w-fit rounded-[var(--radius-sm)] bg-white p-3"><QRCodeSVG value={step.otpauthUri} size={168} /></div>
                <details className="text-left text-xs text-muted"><summary className="cursor-pointer">¿No puedes escanear? Clave manual</summary><code className="mt-2 block break-all font-mono">{step.secret}</code></details>
              </div>
            )}
            <Field label="Código de 6 dígitos" error={codeForm.formState.errors.code?.message}>
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus {...codeForm.register("code")} className="input text-center font-mono text-2xl tracking-[0.5em]" />
            </Field>
            <Button type="submit" variant="primary" className="w-full" disabled={codeForm.formState.isSubmitting}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />Verificar y entrar
            </Button>
            <button type="button" onClick={() => setStep(null)} className="w-full text-sm text-muted hover:text-fg">Volver</button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactElement }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="block text-xs text-danger">{error}</span>}
    </label>
  );
}
