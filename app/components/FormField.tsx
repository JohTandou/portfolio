import type { ChangeEvent, FocusEvent } from "react";

interface FormFieldProps {
  name: string;
  label: string;
  value: string;
  placeholder: string;
  error?: string;
  isValid: boolean;
  type?: "text" | "email";
  autoComplete?: string;
  /** Hauteur en lignes : le champ devient une zone de texte. */
  rows?: number;
  /** Champ obligatoire : l'étage de l'antenne qu'il allume, du socle vers le haut. */
  tier?: number;
  isDisabled: boolean;
  onChange: (value: string) => void;
  onLeave: (value: string) => void;
}

/** Un champ posé sur le mur : une ligne, qui s'éclaire quand la réponse tient. */
export function FormField({
  name, label, error, isValid, rows, tier, isDisabled, onChange, onLeave, ...input
}: FormFieldProps) {
  const errorId = `${name}-erreur`;
  const shared = {
    ...input,
    id: name,
    name,
    className: "field__input",
    disabled: isDisabled,
    required: Boolean(tier),
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    onBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => onLeave(event.target.value),
  };

  return (
    <div className="field" data-field={name} data-valid={isValid} data-wrong={Boolean(error)}>
      <label className="field__label" htmlFor={name}>
        <span>{label}</span>
        {tier ? (
          <>
            <small aria-hidden="true">{tier} sur 4</small>
            <i className="field__tier" aria-hidden="true" />
          </>
        ) : <small>facultatif</small>}
      </label>
      <span className="field__line">
        {rows ? <textarea {...shared} rows={rows} /> : <input {...shared} />}
      </span>
      {error && <p id={errorId} className="field__error">{error}</p>}
    </div>
  );
}
