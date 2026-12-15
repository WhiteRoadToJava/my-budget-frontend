import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LANGUAGES, saveLanguage } from "../../../configuration/languages";
import styles from "../../../styles/pages/setting/settingPage.module.scss";
import i18n from "../../../configuration/i18n";
import { getAccounts } from "../../../api/accountService";
import { isArchived } from "../../../utils/accounts/accountList";
import { useCurrencies } from "../../../hooks/useCurrencies";
import CurrencyLabel from "../../currencies/CurrencyLabel";
import { formatAmount } from "../../../utils/currencies/amountFormat";
import { usePreferences, useUpdatePreferences } from "../../../hooks/usePreferences";
import SearchableDropDown from "../../elements/SearchableDropDown";
import { THEMES, clearThemePending, toServerTheme } from "../../../configuration/theme";
import { useTheme } from "../../../hooks/useTheme";

const WEEK_DAYS = ["SATURDAY", "SUNDAY", "MONDAY"];
const AMOUNT_DISPLAYS = ["CODE", "SYMBOL"];
const accountLabel = (account) => `${account.name} (${account.currency})`;





// One group of pill buttons. "" is the "not chosen" pill, which clears the value.
export const Choices = ({ id, title, options, value, onChoose, disabled }) => (


  <div>
    <p className={styles.label} id={id}>{title}</p>
    <div className={styles.choices} role="group" aria-labelledby={id}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.choice}
          lang={option.lang}
          aria-pressed={(value ?? "") === option.value}
          disabled={disabled}
          onClick={() => onChoose(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

// The app's language, base currency, first day of the week and default account.
// Every choice is saved on the server at once, so it follows the user to every device.
const PreferencesSection = () => {
  const [language, setLanguage] = useState(i18n.language);
  const [theme, setTheme] = useTheme();
  const { codes, allCodes } = useCurrencies();
  const { preferences, isLoading, isError } = usePreferences();
  const { mutate, isPending, isSuccess, isError: saveFailed } = useUpdatePreferences();

  const { data: accountsData } = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  const activeAccounts = (accountsData?.accounts ?? []).filter((account) => !isArchived(account));

  // the navbar can change the language too
  useEffect(() => {
    const follow = (code) => setLanguage(code);
    i18n.on("languageChanged", follow);
    return () => i18n.off("languageChanged", follow);
  }, []);

  // useLanguageSync saves the language on the server when it changes
  const chooseLanguage = (code) => {
    i18n.changeLanguage(code);
    saveLanguage(code);
  };

  // the look changes at once on this device, and is saved with the user for the other devices
  const chooseTheme = (choice) => {
    if (choice === theme) return;
    setTheme(choice);
    clearThemePending();
    mutate({ theme: toServerTheme(choice) });
  };
  const save = (field) => (value) => {
    if ((preferences[field] ?? "") !== value) mutate({ [field]: value });
  };

  const notChosen = { value: "", label: i18n.t("settings.preferences.notChosen") };
  const busy = isLoading || isPending;
  // the example amount of the "show amounts" choice: the base currency, else the first one
  const sample = preferences.baseCurrency || codes[0] || "SEK";

  // the search list holds texts, so each account is found again by its text
  const accountLabels = activeAccounts.map(accountLabel);
  const noAccount = i18n.t("settings.preferences.notChosen");
  const defaultAccount = activeAccounts.find((account) => account.id === preferences.defaultAccountId);
  const chooseAccount = (label) => {
    if (busy) return;
    const account = activeAccounts.find((a) => accountLabel(a) === label);
    save("defaultAccountId")(account ? account.id : "");
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{i18n.t("settings.preferences.title")}</h2>

      <Choices
        id="settings-language"
        title={i18n.t("settings.preferences.language")}
        options={LANGUAGES.map((lang) => ({ value: lang.code, label: lang.native, lang: lang.code }))}
        value={language}
        onChoose={chooseLanguage}
      />

      <div>
        <Choices
          id="settings-theme"
          title={i18n.t("theme.label")}
          options={THEMES.map((choice) => ({ value: choice, label: i18n.t(`theme.${choice}`) }))}
          value={theme}
          onChoose={chooseTheme}
        />
        <p className={styles.label}>{i18n.t("theme.hint")}</p>
      </div>

      {isError ? (
        <p className={styles.error} role="alert">{i18n.t("settings.preferences.loadError")}</p>
      ) : (
        <>
          <Choices
            id="settings-currency"
            title={i18n.t("settings.preferences.baseCurrency")}
            options={[notChosen, ...codes.map((code) => ({ value: code, label: <CurrencyLabel code={code} /> }))]}
            value={preferences.baseCurrency}
            onChoose={save("baseCurrency")}
            disabled={busy}
          />

          <Choices
            id="settings-first-day"
            title={i18n.t("settings.preferences.firstDayOfWeek")}
            options={[
              { value: "", label: i18n.t("settings.preferences.byLanguage") },
              ...WEEK_DAYS.map((day) => ({ value: day, label: i18n.t(`settings.preferences.days.${day}`) })),
            ]}
            value={preferences.firstDayOfWeek}
            onChoose={save("firstDayOfWeek")}
            disabled={busy}
          />

          <div>
            <Choices
              id="settings-amount-display"
              title={i18n.t("settings.preferences.amountDisplay")}
              options={AMOUNT_DISPLAYS.map((display) => ({
                value: display,
                label: formatAmount(1250, sample, { display, codes: allCodes }),
              }))}
              value={preferences.amountDisplay ?? "CODE"}
              onChoose={save("amountDisplay")}
              disabled={busy}
            />
            <p className={styles.label}>{i18n.t("settings.preferences.amountDisplayHint")}</p>
          </div>

          <div>
            <Choices
              id="settings-projects"
              title={i18n.t("settings.preferences.projects")}
              options={[
                { value: "OFF", label: i18n.t("settings.preferences.projectsOff") },
                { value: "ON", label: i18n.t("settings.preferences.projectsOn") },
              ]}
              value={preferences.projectsEnabled ? "ON" : "OFF"}
              onChoose={(choice) => {
                if ((choice === "ON") !== Boolean(preferences.projectsEnabled)) mutate({ projectsEnabled: choice === "ON" });
              }}
              disabled={busy}
            />
            <p className={styles.label}>{i18n.t("settings.preferences.projectsHint")}</p>
          </div>

          <div className={styles.accountPicker}>
            <SearchableDropDown
              label={i18n.t("settings.preferences.defaultAccount")}
              placeholder={i18n.t("settings.preferences.notChosen")}
              searchPlaceholder={i18n.t("dropDown.searchAccount")}
              name="defaultAccount"
              list={[noAccount, ...accountLabels]}
              value={defaultAccount ? accountLabel(defaultAccount) : ""}
              onChange={(e) => chooseAccount(e.target.value)}
            />
            {activeAccounts.length === 0 && <p className={styles.label}>{i18n.t("settings.preferences.noAccounts")}</p>}
          </div>

          {saveFailed && <p className={styles.error} role="alert">{i18n.t("settings.preferences.saveError")}</p>}
          {isSuccess && !isPending && <p className={styles.saved} role="status">{i18n.t("settings.preferences.saved")}</p>}
        </>
      )}
    </section>
  );
};

export default PreferencesSection;