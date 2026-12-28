import levenshtein from "fast-levenshtein";

export function fuzzyMatch(str1, str2) {
    return levenshtein.get(str1, str2);
}

