/** Who runs Worvane, for Terms, Privacy and Help. Set in the project, because a page may not guess it. */
export const legal = () => {
  const e = process.env;
  return { name: e.LEGAL_NAME || '', address: e.LEGAL_ADDRESS || '', law: e.LEGAL_LAW || '', email: e.CONTACT_EMAIL || '' };
};
export const reach = () => (legal().email ? `To reach us, write to ${legal().email} or use the form on the Help page.` : 'To reach us, use the form on the Help page or write to @worvane on X.');
