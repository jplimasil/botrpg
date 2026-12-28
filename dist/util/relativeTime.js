const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
/** "agora", "há 5 minutos", "há 3 horas", "ontem"… */
export function relativeTime(ms, now = Date.now()) {
    const seconds = Math.round((ms - now) / 1000);
    const abs = Math.abs(seconds);
    if (abs < 60)
        return rtf.format(0, "second");
    if (abs < 3600)
        return rtf.format(Math.round(seconds / 60), "minute");
    if (abs < 86_400)
        return rtf.format(Math.round(seconds / 3600), "hour");
    if (abs < 2_592_000)
        return rtf.format(Math.round(seconds / 86_400), "day");
    if (abs < 31_536_000)
        return rtf.format(Math.round(seconds / 2_592_000), "month");
    return rtf.format(Math.round(seconds / 31_536_000), "year");
}
