import { t, type Dictionary } from "intlayer";

export const key = "2027-visa-support" as const;

const content = {
  key,
  content: {
    description: t({
      en: "Visa support documents, eligibility, and request procedures for GopherCon Japan 2027.",
      ja: "GopherCon Japan 2027のビザ申請用書類、発行対象者、依頼方法のご案内。",
    }),
    title: t({ en: "Visa Support", ja: "ビザサポート" }),
  },
} satisfies Dictionary;

export default content;
