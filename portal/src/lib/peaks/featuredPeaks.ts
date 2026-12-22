import type { Locale } from "@/i18n/config";

export const featuredCount = 6;

export const featuredSort = "altitude-desc";

export const featuredRadiusMeters = 100_000;

const featuredCountryByLocale: Partial<Record<Locale, string>> = {
  es: "ES",
  fr: "FR",
  zh: "CN",
};

export const featuredPeaksPath = (locale: Locale, listPath: string): string => {
  const search = new URLSearchParams({
    page: "1",
    size: String(featuredCount),
    sort: featuredSort,
  });
  const country = featuredCountryByLocale[locale];

  if (country) {
    search.set("country", country);
  }

  return `${listPath}?${search.toString()}`;
};
