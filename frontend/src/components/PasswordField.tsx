"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

interface PasswordFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  disabled?: boolean;
}

/** Password input with an eye button to show/hide the password. */
export default function PasswordField({
  id,
  value,
  onChange,
  placeholder,
  required,
  minLength,
  autoComplete,
  disabled,
}: PasswordFieldProps) {
  const [show, setShow] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        disabled={disabled}
        className="field pe-12"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
        aria-pressed={show}
        title={show ? t("auth.hidePassword") : t("auth.showPassword")}
        className="absolute end-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-gray-500 transition hover:text-deep focus:outline-none focus:ring-2 focus:ring-mint"
      >
        {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
      </button>
    </div>
  );
}
