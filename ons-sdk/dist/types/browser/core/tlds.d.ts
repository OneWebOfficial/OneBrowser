/**
 * A host (or one label) in the form the root zone and the TLD lists use: ASCII, punycode for
 * Unicode labels ("пример.рф" -> "xn--e1afmkfd.xn--p1ai"), lower-case, no trailing dot. ASCII
 * text is only lower-cased (so "3.14" stays "3.14", not an IPv4 address); text that is no valid
 * IDN comes back as it is (lower-cased).
 */
export declare function asciiHost(host: string): string;
/** True for a root-zone label that ONS does not offer (generated from the IANA list); Unicode labels are compared in their punycode form. */
export declare function isIanaTld(label: string): boolean;
/** Last label of a host, lower-case, without a trailing dot. */
export declare function tldOf(host: string): string;
/** Hosts that are never looked up on ONS: localhost, IP literals and reserved local suffixes (compared in ASCII form). */
export declare function isNeverOns(host: string): boolean;
