import { useState } from "react";
import Eye from "../icons/interface/Eye.jsx";
import EyeOff from "../icons/interface/EyeOff.jsx";
import styles from "../../styles/inputs/passwordInput.module.scss";
import i18n from "../../configuration/i18n.js";

// A password field with an eye button that shows or hides what is typed.
// Every other prop goes to the <input> as it is (name, value, onChange, autoComplete...).
export default function PasswordInput({ className = "", disabled, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const label = i18n.t(visible ? "password.hide" : "password.show");

  return (
    <div className={styles.field}>
      <input
        {...inputProps}
        disabled={disabled}
        type={visible ? "text" : "password"}
        className={`${className} ${styles.input}`}
      />
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setVisible((v) => !v)}
        // keeps the cursor in the field when the button is clicked with the mouse
        onMouseDown={(e) => e.preventDefault()}
        disabled={disabled}
        aria-label={label}
        aria-pressed={visible}
        title={label}
      >
        {visible ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}