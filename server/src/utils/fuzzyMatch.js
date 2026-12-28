import levenshtein from "fast-levenshtein";

export function fuzzyMatch(str1, str2) {

    if (typeof str1 !== "string" || typeof str2 !== "string") {
        throw new TypeError("Both inputs must be strings");
    }

    return levenshtein.get(
        str1.trim().toLowerCase(),
        str2.trim().toLowerCase()
    );
}
