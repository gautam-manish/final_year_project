// Small helpers shared by the record endpoints.

// Lists hide switched-off records unless the page asks for them with ?includeInactive=true.
export function activeFilter(query) {
  return query.includeInactive === 'true' ? {} : { active: true };
}

// What the user typed must be searched as plain text, not run as a pattern.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Matches a registration number however it is spaced: "ba2pa" and "BA-2-PA" find "BA 2 PA 4561".
// With `whole`, only the complete number matches and not a part of it.
export function registrationPattern(search, { whole = false } = {}) {
  const characters = [...String(search).replace(/[\s-]+/g, '')];
  const pattern = characters.map(escapeRegex).join('[\\s-]*');
  return new RegExp(whole ? `^${pattern}$` : pattern, 'i');
}

// Deletes a record nothing refers to; one that is in use is only switched off,
// so old jobs and bills can still show it.
export async function removeRecord(document, inUse) {
  if (inUse) {
    document.active = false;
    await document.save();
    return { deactivated: true };
  }
  await document.deleteOne();
  return { deactivated: false };
}
