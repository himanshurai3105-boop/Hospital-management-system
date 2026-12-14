import { useEffect, useState } from "react";
import api from "../services/api";

// Public pages (Home, About) ke liye doctors ki list. Ek baar laake yaad rakhte hain.
let cache = null;
let pending = null;

export const usePublicDoctors = () => {
  const [doctors, setDoctors] = useState(cache);

  useEffect(() => {
    if (cache) return;
    let alive = true;
    pending = pending || api.get("/doctors").then((r) => (cache = r.data)).finally(() => (pending = null));
    pending.then((d) => alive && setDoctors(d)).catch(() => alive && setDoctors([]));
    return () => {
      alive = false;
    };
  }, []);

  return doctors; // null = abhi aa raha hai
};

// Specialization ke hisaab se group (doctor count ke saath)
export const groupDepartments = (doctors) => {
  const map = {};
  for (const d of doctors || []) {
    const k = d.specialization || "General Medicine";
    map[k] = map[k] || { name: k, count: 0, scheduled: 0 };
    map[k].count += 1;
    if (d.bookingType === "scheduled") map[k].scheduled += 1;
  }
  return Object.values(map).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};
