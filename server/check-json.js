// Checks that a value matches one of our JSON schemas (shared/prompts.js).
// Returns a list of problems; an empty list means it matches.
//
// The API already holds the AI to the schema (structured outputs), so this is a
// second look in our own code before anything reaches a Spark. It covers only
// the schema keywords Spark uses: type, properties, required, enum, items and
// additionalProperties. If a schema starts using another keyword, add it here
// (there's a test that fails if a schema uses one this file doesn't know).

export const KNOWN_KEYWORDS = new Set([
  "type", "properties", "required", "enum", "items", "additionalProperties", "description",
]);

function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  return typeof value; // "string", "boolean", "object"
}

function typeMatches(value, wanted) {
  const actual = typeOf(value);
  if (wanted === "number") return actual === "number" || actual === "integer";
  return actual === wanted;
}

export function checkJSON(value, schema, path = "reply", problems = []) {
  if (schema.enum && !schema.enum.includes(value)) {
    problems.push(`${path} should be one of ${schema.enum.join(", ")}`);
    return problems;
  }
  if (schema.type && !typeMatches(value, schema.type)) {
    problems.push(`${path} should be ${schema.type}, got ${typeOf(value)}`);
    return problems; // no point looking inside the wrong type
  }

  if (schema.type === "object") {
    const props = schema.properties || {};
    for (const key of schema.required || []) {
      if (!(key in value)) problems.push(`${path}.${key} is missing`);
    }
    for (const [key, child] of Object.entries(value)) {
      if (props[key]) checkJSON(child, props[key], `${path}.${key}`, problems);
      else if (schema.additionalProperties === false) problems.push(`${path}.${key} isn't allowed`);
    }
  }

  if (schema.type === "array" && schema.items) {
    value.forEach((item, i) => checkJSON(item, schema.items, `${path}[${i}]`, problems));
  }
  return problems;
}

// The schema exactly as the SDK's old helper sent it to the API: when a field
// has an `enum`, the list already says everything, so `type` is left off.
// Returns a copy; the original (used by checkJSON) keeps its types.
export function forAPI(schema) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) return schema;
  const out = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "type" && Array.isArray(schema.enum)) continue;
    if (key === "properties") {
      out.properties = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, forAPI(v)]));
    } else if (key === "items") {
      out.items = forAPI(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

// Every keyword a schema uses, so a test can spot one checkJSON doesn't handle.
export function keywordsIn(schema, found = new Set()) {
  if (!schema || typeof schema !== "object") return found;
  for (const [key, value] of Object.entries(schema)) {
    found.add(key);
    if (key === "properties") Object.values(value).forEach((s) => keywordsIn(s, found));
    if (key === "items") keywordsIn(value, found);
  }
  return found;
}
