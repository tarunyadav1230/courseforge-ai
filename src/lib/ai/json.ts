/**
 * Extracts and parses JSON from an LLM response that may include markdown code
 * fences or brief surrounding commentary.
 */
export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("AI response was empty.");
  }

  // Strip fenced markdown blocks such as ```json ... ```
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    // Attempt to isolate the outermost JSON object or array
    const firstObj = unfenced.indexOf("{");
    const lastObj = unfenced.lastIndexOf("}");
    const firstArr = unfenced.indexOf("[");
    const lastArr = unfenced.lastIndexOf("]");

    const candidates: string[] = [];
    if (firstObj !== -1 && lastObj > firstObj) {
      candidates.push(unfenced.slice(firstObj, lastObj + 1));
    }
    if (firstArr !== -1 && lastArr > firstArr) {
      candidates.push(unfenced.slice(firstArr, lastArr + 1));
    }

    for (const candidate of candidates) {
      try {
        return JSON.parse(candidate);
      } catch {
        // continue checking next candidate
      }
    }

    throw new Error("Could not parse valid JSON from AI response.");
  }
}
