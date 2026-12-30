export const searchTermMinLength = 2;
export const searchTermMaxLength = 60;
export const searchDebounceMs = 300;
export const searchPageSize = 20;

export interface ClimberSearchQuery {
  q: string;
  page: number;
}

type RawValue = string | string[] | undefined;

const first = (value: RawValue): string | undefined =>
  Array.isArray(value) ? value[0] : value;

export const parseClimberSearch = (
  raw: Record<string, RawValue>,
): ClimberSearchQuery => {
  const q = (first(raw.q) ?? "").trim().slice(0, searchTermMaxLength);
  const page = Number.parseInt(first(raw.page) ?? "", 10);

  return { q, page: Number.isFinite(page) && page > 1 ? page : 1 };
};

export const isSearchable = (term: string): boolean =>
  term.trim().length >= searchTermMinLength;

export const climberSearchHref = ({ q, page }: ClimberSearchQuery): string => {
  const search = new URLSearchParams();

  if (q) {
    search.set("q", q);
  }

  if (page > 1) {
    search.set("page", String(page));
  }

  const query = search.toString();

  return query ? `/climbers?${query}` : "/climbers";
};
