/** Shared types of core. */
/** What the address bar text is: see classifyInput. */
export type Classified = {
    kind: "url";
    url: string;
} | {
    kind: "refused";
    reason: "scheme";
} | {
    kind: "host";
    host: string;
    port: string | null;
    rest: string;
} | {
    kind: "word";
    word: string;
} | {
    kind: "search";
    query: string;
};
/** What a bare name does in the address bar: "web" prefers the ordinary web, "ons" prefers ONS. */
export type Mode = "web" | "ons";
/** Where the address bar text goes: see decide. */
export type Route = {
    via: "web";
    url: string;
    checkOns: string | null;
} | {
    via: "ons";
    name: string;
    rest: string;
    webAlternative: string | null;
} | {
    via: "onsPage";
    url: string;
} | {
    via: "search";
    query: string;
} | {
    via: "refused";
};
/** Everything core needs from the chain. Implemented in desktop/main/onsReader.ts; faked in tests. */
export interface OnsReader {
    /** registered = exists and not expired (grace period counts as expired). */
    lookup(name: string): Promise<{
        registered: boolean;
    }>;
    /** "" when unset. */
    urlRecord(name: string): Promise<string>;
    mintedTlds(): Promise<string[]>;
}
/** What an ONS name leads to. recordName: the name whose url record was used (may be a parent). */
export type Resolution = {
    state: "site";
    name: string;
    recordName: string;
    destination: string;
} | {
    state: "page";
    name: string;
    registered: boolean;
    url: string;
} | {
    state: "unreachable";
    name: string;
};
/** One advertising slot of the new tab page. Every string is plain text (the UI sets textContent). */
export interface PromoSlot {
    id: string;
    headline: string;
    text: string;
    button: string;
    link: string;
    image: string | null;
    label: string | null;
}
