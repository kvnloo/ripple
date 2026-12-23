export async function copyText(text: string, label: string, onUnavailable?: () => void): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      if (prompt(label, text) !== null) return false;
    } catch {
      // Embedded browsers can disable both clipboard access and modal dialogs.
    }
  }
  onUnavailable?.();
  return false;
}

export async function copyInvite(link: string, toast: (message: string, kind?: "error") => void) {
  const copied = await copyText(link, "Copy this invite link:", () => toast("Could not copy the invite link", "error"));
  if (copied) toast("invite link copied");
}
