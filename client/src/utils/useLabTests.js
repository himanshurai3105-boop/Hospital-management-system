import { useEffect, useState } from "react";
import api from "../services/api";

// Website par lab tests ki list (naam, category, daam). Ek baar laake yaad.
let cache = null;
let pending = null;

export const useLabTests = () => {
  const [data, setData] = useState(cache);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    pending = pending || api.get("/lab/public-tests").then((r) => (cache = r.data)).finally(() => (pending = null));
    pending.then((d) => alive && setData(d)).catch(() => alive && setData({ categories: {}, tests: [] }));
    return () => {
      alive = false;
    };
  }, []);
  return data; // null = aa raha hai
};
