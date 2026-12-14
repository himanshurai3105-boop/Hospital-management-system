// Mouse ke hisaab se halka 3D jhukaav (photos, doctor cards).
// Phone par (mouse nahi) aur "reduce motion" wale users ke liye apne aap band.
const canTilt = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// max = kitne degree tak jhuke
export const tiltHandlers = (max = 8) => ({
  onPointerMove: (e) => {
    if (!canTilt()) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width; // 0..1
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * max * 0.8}deg`);
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
    el.classList.add("is-tilting");
  },
  onPointerLeave: (e) => {
    const el = e.currentTarget;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.classList.remove("is-tilting");
  },
});
