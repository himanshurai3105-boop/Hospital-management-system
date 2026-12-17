import { useEffect, useState } from "react";
import api from "../services/api";
import { getHomeLink } from "./homeRoute";

// Website par bikne wale health packages (ek baar laake yaad)
let cache = null;
let pending = null;

export const usePackages = () => {
  const [list, setList] = useState(cache);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    pending = pending || api.get("/packages").then((r) => (cache = r.data)).finally(() => (pending = null));
    pending.then((d) => alive && setList(d)).catch(() => alive && setList([]));
    return () => {
      alive = false;
    };
  }, []);
  return list; // null = aa raha hai
};

export const offPct = (p) => (p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0);

// "Book now": patient seedha booking, naya visitor login ke baad wahin, staff apne dashboard
export const packageBookLink = (user, p) => {
  if (!user) return `/login?next=${encodeURIComponent(`/health-packages/${p._id}/book`)}`;
  if (user.role !== "patient") return getHomeLink(user);
  return `/health-packages/${p._id}/book`;
};
