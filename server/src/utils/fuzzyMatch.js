import levenshtein from "fast-levenshtein";

export function fuzzyMatch(str1, str2) {
    return levenshtein(str1, str2);
}

