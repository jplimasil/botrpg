export function toSafeNumber(v, fallback = 0) {
    if (v === null || v === undefined || v === "")
        return fallback;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
}
export function clampResource(r) {
    const max = Math.max(1, Math.round(toSafeNumber(r?.max, 1)));
    const current = Math.min(max, Math.max(0, Math.round(toSafeNumber(r?.current, 0))));
    return { current, max };
}
export function setResourceCurrent(r, current) {
    return clampResource({ ...r, current });
}
export function adjustResource(r, delta) {
    return setResourceCurrent(r, r.current + delta);
}
export function resourcePercent(r) {
    const { current, max } = clampResource(r);
    return Math.min(100, Math.max(0, (current / max) * 100));
}
