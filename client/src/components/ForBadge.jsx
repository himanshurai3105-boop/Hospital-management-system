import { useLang } from "../i18n/LangContext";
import { relationLabel } from "../utils/patientLabel";

// Patient ki apni list mein: ye booking/report ghar ke kis member ki hai
const ForBadge = ({ item, className = "" }) => {
  const { t } = useLang();
  if (!item?.forMember?.name) return null;
  return (
    <span className={`for-badge ${className}`}>
      {t("For {name}", { name: item.forMember.name })} · {t(relationLabel(item.forMember.relation))}
    </span>
  );
};

export default ForBadge;
