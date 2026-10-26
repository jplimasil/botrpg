export interface Config {
  token: string;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const token = (env.DISCORD_TOKEN ?? "").trim();
  if (!token) throw new Error("Defina DISCORD_TOKEN no arquivo .env");
  return { token };
}
