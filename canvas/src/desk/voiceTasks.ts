export interface VoiceTask { id: string; title: string; status?: string }
export interface VoiceTasks { delegation?: VoiceTask | null; delegations?: VoiceTask[] }

/** The server sends an active snapshot; old servers send the latest item only. */
export function visibleTasks(state: VoiceTasks | null): VoiceTask[] {
  return state?.delegations?.length ? state.delegations : state?.delegation ? [state.delegation] : [];
}
