import { t, type Dictionary } from "intlayer";

export const key = "committee-bylaws" as const;

const content = {
  key,
  content: {
    description: t({
      en: "Bylaws of the GopherCon Japan Organizing Committee",
      ja: "GopherCon Japan 運営委員会 会則",
    }),
    title: t({
      en: "Bylaws - Committee",
      ja: "会則 - 運営委員会",
    }),
  },
} satisfies Dictionary;

export default content;
