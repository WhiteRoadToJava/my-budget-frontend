import React from "react";
import { Link } from "react-router-dom";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";

// Under an empty list: a link to the guide section that explains this page.
const GuideHint = ({ section }) => (
  <p className={styles.hint}>
    <Link to={`/user/guide#${section}`}>{i18n.t("guide.hintLink")}</Link>
  </p>
);

export default GuideHint;
