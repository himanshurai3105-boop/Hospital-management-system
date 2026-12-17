import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import BookingForPicker from "../../components/BookingForPicker";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../i18n/LangContext";
import { offPct } from "../../utils/usePackages";
import { HOSPITAL } from "../../config/hospitalInfo";

// Aaj se agle 15 din (IST)
const nextDays = (n) => {
  const base = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00Z");
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
};

const BookPackage = () => {
  const { id } = useParams();
  // /health-packages/tests/book?ids=a,b : patient ke chune hue lab tests (package nahi)
  const isTests = id === "tests";
  const [params] = useSearchParams();
  const testIds = isTests ? [...new Set((params.get("ids") || "").split(",").filter(Boolean))].slice(0, 10) : [];
  const idsKey = testIds.join(",");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [pkg, setPkg] = useState(null);
  const [missing, setMissing] = useState(false);
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState("");
  const [date, setDate] = useState(nextDays(2)[1]); // kal
  const [slots, setSlots] = useState({ date: null, list: [] });
  const [slot, setSlot] = useState("");
  const [paying, setPaying] = useState(false);
  const days = nextDays(15);
  const locale = lang === "hi" ? "hi-IN" : "en-IN";

  useEffect(() => {
    if (isTests) {
      const want = idsKey.split(",").filter(Boolean);
      api
        .get("/lab/public-tests")
        .then((r) => {
          const list = (r.data.tests || []).filter((x) => want.includes(x._id));
          if (!list.length || list.length !== want.length) return setMissing(true);
          setPkg({
            name: list.length === 1 ? list[0].name : "Lab tests",
            summary: "Booked online. Come in for your sample at the chosen time.",
            tests: list.map((x) => x.name),
            price: list.reduce((s, x) => s + x.price, 0),
            preparation: "If a fasting test is included (like blood sugar or lipid profile), come on an empty stomach. Water is allowed.",
          });
        })
        .catch(() => setMissing(true));
    } else {
      api.get(`/packages/${id}`).then((r) => setPkg(r.data)).catch(() => setMissing(true));
    }
    api.get("/family").then((r) => setMembers(r.data)).catch(() => {});
  }, [id, isTests, idsKey]);

  useEffect(() => {
    let alive = true;
    api
      .get(`/packages/${id}/slots`, { params: { date } })
      .then((r) => alive && setSlots({ date, list: r.data.slots || [] }))
      .catch(() => alive && setSlots({ date, list: [] }));
    return () => {
      alive = false;
    };
  }, [id, date]);

  const pickDate = (d) => {
    setDate(d);
    setSlot("");
  };
  const slotList = slots.date === date ? slots.list : null;

  const pay = async () => {
    if (!slot) return toast.error(t("Please choose a time slot"));
    const body = { ...(isTests ? { testIds } : { packageId: id }), date, slot, ...(memberId ? { familyMemberId: memberId } : {}) };
    setPaying(true);
    try {
      await api.post("/packages/precheck", body);
    } catch (e) {
      toast.error(e.response?.data?.message || t("This slot is not available"));
      setPaying(false);
      return;
    }
    try {
      const { data } = await api.post("/payments/create-order", { amount: pkg.price });
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: HOSPITAL.name,
        description: pkg.name,
        order_id: data.orderId,
        prefill: { name: user?.name, email: user?.email, contact: user?.phone },
        theme: { color: "#0b7f7a" },
        handler: async (resp) => {
          try {
            await api.post("/packages/book", { ...body, ...resp });
            toast.success(t("Check-up booked. See you on {date}.", { date: new Date(date + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short" }) }));
            navigate("/patient/health-packages");
          } catch (e) {
            toast.error(e.response?.data?.message || t("Booking failed after payment. Please contact the hospital."), { autoClose: 9000 });
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => { toast.info(t("Payment cancelled. Nothing was booked.")); setPaying(false); } },
      });
      rzp.on("payment.failed", () => {
        toast.error(t("Payment failed. Nothing was booked."));
        setPaying(false);
      });
      rzp.open();
    } catch {
      toast.error(t("Could not start the payment. Please try again."));
      setPaying(false);
    }
  };

  if (missing) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <h4>{isTests ? t("Some of these tests are no longer offered. Please choose again.") : t("This package is no longer offered")}</h4>
          <Link to={isTests ? "/health-packages?for=tests" : "/health-packages"} className="btn btn-primary mt-3">
            {isTests ? t("Choose tests") : t("See all packages")}
          </Link>
        </div>
      </>
    );
  }

  const off = pkg ? offPct(pkg) : 0;
  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "980px" }}>
        <Link to={isTests ? "/health-packages?for=tests" : "/health-packages"} className="small">
          ← {isTests ? t("Change tests") : t("All packages")}
        </Link>
        {!pkg ? (
          <p className="mt-3">{t("Loading…")}</p>
        ) : (
          <div className="row g-4 mt-1">
            <div className="col-lg-7">
              <div className="card shadow-sm p-4">
                <h3 className="mb-1">{t(pkg.name)}</h3>
                {pkg.summary && <p className="text-muted">{t(pkg.summary)}</p>}

                <BookingForPicker user={user} members={members} value={memberId} onChange={setMemberId} disabled={paying} />

                <div className="booking-for__label mt-2">{t("Choose a date")}</div>
                <div className="pkg-days" role="radiogroup" aria-label={t("Choose a date")}>
                  {days.map((d) => {
                    const dt = new Date(d + "T00:00:00");
                    return (
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={date === d}
                        className={date === d ? "is-on" : ""}
                        onClick={() => pickDate(d)}
                        disabled={paying}
                      >
                        <small>{dt.toLocaleDateString(locale, { weekday: "short" })}</small>
                        <b>{dt.getDate()}</b>
                        <small>{dt.toLocaleDateString(locale, { month: "short" })}</small>
                      </button>
                    );
                  })}
                </div>

                <div className="booking-for__label mt-3">{t("Choose a time (sample collection)")}</div>
                {slotList === null ? (
                  <p className="small text-muted">{t("Loading…")}</p>
                ) : (
                  <div className="pkg-slots" role="radiogroup" aria-label={t("Choose a time (sample collection)")}>
                    {slotList.map((s) => {
                      const off2 = !s.open || s.left === 0;
                      return (
                        <button
                          key={s.slot}
                          type="button"
                          role="radio"
                          aria-checked={slot === s.slot}
                          className={slot === s.slot ? "is-on" : ""}
                          disabled={off2 || paying}
                          onClick={() => setSlot(s.slot)}
                        >
                          {s.label}
                          <small>{!s.open ? t("Closed") : s.left === 0 ? t("Full") : s.left <= 3 ? t("{n} left", { n: s.left }) : t("Available")}</small>
                        </button>
                      );
                    })}
                  </div>
                )}
                {pkg.preparation && (
                  <div className="alert alert-warning small mt-3 mb-0">
                    <strong>{t("Before you come")}:</strong> {t(pkg.preparation)}
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="card shadow-sm p-4 pkg-summary">
                <div className="d-flex align-items-baseline gap-2 flex-wrap">
                  <span className="pkg-summary__price">₹{pkg.price.toLocaleString("en-IN")}</span>
                  {off > 0 && <s className="text-muted">₹{pkg.mrp.toLocaleString("en-IN")}</s>}
                  {off > 0 && <span className="badge bg-success">{t("{n}% off", { n: off })}</span>}
                </div>
                <div className="small text-muted mb-3">
                  {isTests ? t("{n} tests selected", { n: pkg.tests.length }) : t("{n} tests included", { n: pkg.tests.length })}
                  {pkg.reportTime ? ` · ${t(pkg.reportTime)}` : ""}
                </div>
                <ul className="pkg-summary__tests">
                  {pkg.tests.map((x) => <li key={x}>{t(x)}</li>)}
                </ul>
                <button className="btn btn-primary btn-lg w-100 mt-3" onClick={pay} disabled={paying || !slot}>
                  {paying ? t("Please wait…") : t("Pay ₹{n} and book", { n: pkg.price.toLocaleString("en-IN") })}
                </button>
                <p className="small text-muted mt-2 mb-0">{t("You can cancel until the day before for a full refund.")}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default BookPackage;
