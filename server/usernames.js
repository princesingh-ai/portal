/** A handle-shaped fallback for accounts that do not have a username yet. */
const handleFromEmail = email => {
  const base = String(email)
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 16);
  return base.length >= 3 ? base : `${base || 'user'}member`;
};

/** First free `base`, `base1`, `base2`, ... so signup can never collide. */
async function uniqueUsername(prisma, email) {
  const base = handleFromEmail(email);
  let candidate = base;
  let suffix = 1;
  while (
    await prisma.user.findUnique({
      where: {username: candidate},
      select: {id: true},
    })
  ) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

module.exports = {handleFromEmail, uniqueUsername};
