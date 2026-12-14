import React from 'react';
import PropTypes from "prop-types";
import styles from "../../styles/inputs/searchInput.module.scss";
import Search from '../../components/icons/btns/Search.jsx'; 

export default function SearchInput({ 
    label,
    name,
    value,
    onChange,
    placeholder,
    icon = <Search color="var(--icon-muted)" width={14} height={14} />,
    disabled,
    required,
    type = "text",
    error,
    success,
    ...restProps 
}) {
    return (
        <div className={`${styles.formInput} ${error ? styles.hasError : ""} ${success ? styles.success : ""}`}>
            {label && (
                <label htmlFor={name} className={styles.label}>
                    {label}
                </label>
            )}

            <div className={styles.inputWrapper}>
                {icon && <div className={styles.iconInside}>{icon}</div>}
                
                <input
                    id={name}
                    name={name}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    disabled={disabled}
                    type={type}
                    required={required}
                    className={`
                        ${styles.inputField} 
                        ${icon ? styles.withIcon : ""} 
                        ${error ? styles.inputError : ""} 
                        ${success ? styles.inputSuccess : ""}
                    `}
                    {...restProps}
                />
            </div>

            {error && <p className={styles.errorMessage}>{error}</p>}
        </div>
    );
}

SearchInput.propTypes = {
    label: PropTypes.string,
    name: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func,
    placeholder: PropTypes.string,
    icon: PropTypes.node,
    disabled: PropTypes.bool,
    required: PropTypes.bool,
    error: PropTypes.string,
    success: PropTypes.string,
    type: PropTypes.string,
};