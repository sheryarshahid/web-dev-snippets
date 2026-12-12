/**
 * n8n Code node: check an AI step's JSON reply before it reaches your CRM.
 *
 * Use: place a Code node after the AI step, set it to "Run Once for All
 * Items" with JavaScript, paste this in and edit SCHEMA. Then add an IF
 * node on {{ $json.needs_review }}: true goes to a person, false goes on.
 *
 * Handles replies wrapped in ```json fences or extra text, labels that
 * are not on your list, missing required fields and wrong types. It never
 * throws, so one bad reply does not stop the rest of the run.
 */
const SCHEMA = {
  lead_type: { type: 'label', values: ['sales', 'support', 'spam', 'unclear'], review: ['unclear'] },
  summary: { type: 'string', required: true },
  order_number: { type: 'string' },
  urgent: { type: 'boolean' },
};

// Where common AI nodes put the reply. Add your own field if needed.
function getReply(json) {
  return json.output ?? json.text ?? json.message?.content ?? json.content ?? json;
}

function parseReply(reply) {
  if (reply && typeof reply === 'object') return reply;
  const text = String(reply ?? '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function check(data) {
  const fields = {};
  const problems = [];
  for (const [name, rule] of Object.entries(SCHEMA)) {
    const value = data[name];
    if (rule.type === 'label') {
      const label = typeof value === 'string' ? value.trim().toLowerCase() : '';
      fields[name] = rule.values.includes(label) ? label : null;
      if (fields[name] === null) problems.push(`${name}: not an allowed label`);
      else if (rule.review?.includes(label)) problems.push(`${name}: ${label}`);
    } else if (value === undefined || value === null || value === '') {
      fields[name] = null;
      if (rule.required) problems.push(`${name}: missing`);
    } else if (typeof value !== rule.type) {
      fields[name] = null;
      problems.push(`${name}: expected ${rule.type}`);
    } else {
      fields[name] = typeof value === 'string' ? value.trim() : value;
      if (rule.required && fields[name] === '') problems.push(`${name}: missing`);
    }
  }
  return { fields, problems };
}

return $input.all().map((item, index) => {
  const data = parseReply(getReply(item.json));
  const usable = data !== null && !Array.isArray(data);
  const { fields, problems } = usable
    ? check(data)
    : { fields: {}, problems: ['reply was not a JSON object'] };
  return {
    json: { ...fields, needs_review: problems.length > 0, problems },
    pairedItem: { item: index },
  };
});
