/** Gemini response schemas in the form OpenAI's strict structured outputs accept, and the answer turned back. */
export interface GeminiSchema {
  type?: string; description?: string; enum?: unknown[]; nullable?: boolean; required?: string[]; properties?: Record<string, GeminiSchema>;
  items?: GeminiSchema; anyOf?: GeminiSchema[]; minItems?: number | string; maxItems?: number | string; minimum?: number; maximum?: number;
  minLength?: number | string; maxLength?: number | string; pattern?: string; additionalProperties?: unknown; propertyOrdering?: string[];
}
type Json = Record<string, unknown>;

const MAX_DEPTH = 10;
const num = (v: unknown) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? undefined : Number(v));

export interface OpenAISchema { schema: Json; strict: boolean; /** The root was not an object, so the answer sits under `value`. */ wrapped: boolean }

export function toOpenAISchema(root: GeminiSchema): OpenAISchema {
  let strict = true;
  const convert = (s: GeminiSchema, optional: boolean, depth: number): Json => {
    if (depth > MAX_DEPTH) strict = false;
    const type = String(s.type ?? '').toLowerCase();
    const orNull = optional || !!s.nullable;
    const limits: string[] = [];
    const [minLen, maxLen] = [num(s.minLength), num(s.maxLength)];
    if (minLen) limits.push(`at least ${minLen} characters`);
    if (maxLen) limits.push(`at most ${maxLen} characters`);
    const notes = [s.description, limits.length ? `(${limits.join(', ')})` : '', optional && !s.nullable ? 'Null when it does not apply.' : ''];
    const out: Json = {};
    const description = notes.filter(Boolean).join(' ');
    if (description) out.description = description;
    if (s.anyOf) {
      out.anyOf = [...s.anyOf.map(x => convert(x, false, depth + 1)), ...(orNull ? [{ type: 'null' }] : [])];
      return out;
    }
    if (!type) { strict = false; return out; }
    out.type = orNull ? [type, 'null'] : type;
    // An empty string is a legal Gemini enum member; the null stands for "absent".
    if (s.enum) out.enum = Array.from(new Set([...s.enum, ...(orNull ? [null] : [])]));
    if (type === 'object') {
      const props = s.properties ?? {};
      const order = Array.from(new Set([...(s.propertyOrdering ?? []).filter(k => k in props), ...Object.keys(props)]));
      // An open object has no strict form.
      if (!order.length || (s.additionalProperties !== undefined && s.additionalProperties !== false)) strict = false;
      out.properties = Object.fromEntries(order.map(k => [k, convert(props[k], !(s.required ?? []).includes(k), depth + 1)]));
      out.required = order;
      out.additionalProperties = order.length ? false : true;
    } else if (type === 'array') {
      out.items = convert(s.items ?? {}, false, depth + 1);
      if (num(s.minItems) !== undefined) out.minItems = num(s.minItems);
      if (num(s.maxItems) !== undefined) out.maxItems = num(s.maxItems);
    } else if (type === 'number' || type === 'integer') {
      if (num(s.minimum) !== undefined) out.minimum = num(s.minimum);
      if (num(s.maximum) !== undefined) out.maximum = num(s.maximum);
    } else if (type === 'string' && s.pattern && !s.pattern.includes('(?')) {
      out.pattern = s.pattern;
    }
    return out;
  };
  const wrapped = String(root.type ?? '').toLowerCase() !== 'object' || !!root.anyOf || !!root.nullable;
  const body = convert(root, false, wrapped ? 2 : 1);
  const schema = wrapped ? { type: 'object', properties: { value: body }, required: ['value'], additionalProperties: false } : body;
  return { schema, strict, wrapped };
}

/** Removes the nulls strict mode writes for a field the generator left optional: Gemini omits such a field. A null where the
 *  schema says `nullable` stays. */
export function dropAbsent(value: unknown, s: GeminiSchema | undefined): unknown {
  if (!s || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(v => dropAbsent(v, s.items));
  const out: Json = {};
  for (const [k, v] of Object.entries(value)) {
    const child = s.properties?.[k];
    if (v === null && child && !child.nullable && !(s.required ?? []).includes(k)) continue;
    out[k] = dropAbsent(v, child);
  }
  return out;
}

/** Tool parameters: lower-case types, nothing else changed (tools run non-strict, as on Gemini). */
export function toToolSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(toToolSchema);
  if (!s || typeof s !== 'object') return s;
  const { nullable, propertyOrdering: _order, ...rest } = s as Json;
  const out: Json = {};
  for (const [k, v] of Object.entries(rest)) {
    if (k === 'type' && typeof v === 'string') out.type = nullable === true ? [v.toLowerCase(), 'null'] : v.toLowerCase();
    else if (k === 'properties' && v && typeof v === 'object') out.properties = Object.fromEntries(Object.entries(v).map(([p, x]) => [p, toToolSchema(x)]));
    else if (['items', 'anyOf', 'oneOf', 'additionalProperties'].includes(k)) out[k] = toToolSchema(v);
    else if (['minItems', 'maxItems', 'minLength', 'maxLength'].includes(k)) out[k] = num(v);
    else out[k] = k === 'enum' && nullable === true && Array.isArray(v) ? [...v, null] : v;
  }
  return out;
}
