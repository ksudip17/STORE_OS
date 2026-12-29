// Production Next.js hides the message of an error thrown by a server action,
// so save actions return it instead.
export type ActionResult = { error?: string }

// A message that is safe and useful to show to the user.
export class UserError extends Error {}

export async function runAction(save: () => Promise<void>): Promise<ActionResult> {
  try {
    await save()
    return {}
  } catch (err) {
    if (err instanceof UserError) return { error: err.message }
    // Anything else (database, network) is logged, not shown
    console.error('Save failed:', err)
    return { error: 'Could not save. Please try again.' }
  }
}
