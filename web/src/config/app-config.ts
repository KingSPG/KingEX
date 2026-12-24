import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "KingEX",
  version: packageJson.version,
  copyright: `© ${currentYear}, KingEX.`,
  meta: {
    title: "KingEX — Autonomous penetration testing console",
    description: "Console for an LLM-driven autonomous penetration testing system",
  },
};
