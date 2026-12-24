/**
 * Slug helpers: slugify text and generate collision-free ids for new creators.
 */
function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function uniqueSlug(Model, source, fallbackPrefix = 'creator') {
  const base = slugify(source) || fallbackPrefix;
  let candidate = base;
  let suffix = 2;

  // Small bounded loop; collisions are rare and ids are short.
  while (await Model.exists({ _id: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
    if (suffix > 500) {
      candidate = `${fallbackPrefix}-${Date.now()}`;
      break;
    }
  }

  return candidate;
}

module.exports = { slugify, uniqueSlug };
