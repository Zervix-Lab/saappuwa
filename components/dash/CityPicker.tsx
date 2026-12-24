"use client";

import { useMemo } from "react";
import { cityGroups, type Lang } from "@/lib/cities";
import { inputCls } from "./ui";

/**
 * Town picker: one native <select> grouped by district. Zero extra JS, the
 * phone shows its own wheel/sheet, desktop users can type to jump ("kan…").
 * Value is the stable town key ("kandy"), labels follow the dashboard language.
 */
export function CityPicker({
  id,
  value,
  onChange,
  lang,
  placeholder,
  className = "",
  invalid,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (key: string) => void;
  lang: Lang;
  placeholder: string;
  className?: string;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const groups = useMemo(() => cityGroups(lang), [lang]);
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete="address-level2"
      aria-invalid={invalid || undefined}
      autoFocus={autoFocus}
      className={`${inputCls} ${value ? "" : "text-ink/45"} ${className}`}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {groups.map((g) => (
        <optgroup key={g.key} label={g.label}>
          {g.cities.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
