/** The one hidden account named in HELP_AI_ADMIN. Unset means nobody. */
export function isHelpAiOwner(username: string | null | undefined) {
  const owner = process.env.HELP_AI_ADMIN?.trim().toLowerCase();
  return !!owner && username?.toLowerCase() === owner;
}
