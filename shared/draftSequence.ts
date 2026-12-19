export interface DraftStep {
  side: 'blue' | 'red';
  phase: 'ban' | 'pick';
  slotIndex: number;
  label: string;
}

export const MLBB_SEQUENCE_10_BAN: DraftStep[] = [
  // Ban Phase 1 (B1, R1, B2, R2, B3, R3)
  { side: 'blue', phase: 'ban', slotIndex: 0, label: 'Ban Phase 1 • Blue Ban 1' },
  { side: 'red', phase: 'ban', slotIndex: 0, label: 'Ban Phase 1 • Red Ban 1' },
  { side: 'blue', phase: 'ban', slotIndex: 1, label: 'Ban Phase 1 • Blue Ban 2' },
  { side: 'red', phase: 'ban', slotIndex: 1, label: 'Ban Phase 1 • Red Ban 2' },
  { side: 'blue', phase: 'ban', slotIndex: 2, label: 'Ban Phase 1 • Blue Ban 3' },
  { side: 'red', phase: 'ban', slotIndex: 2, label: 'Ban Phase 1 • Red Ban 3' },
  // Pick Phase 1 (1-2-2-1: B1, R1, R2, B2, B3, R3)
  { side: 'blue', phase: 'pick', slotIndex: 0, label: 'Pick Phase 1 • Blue Pick 1' },
  { side: 'red', phase: 'pick', slotIndex: 0, label: 'Pick Phase 1 • Red Pick 1' },
  { side: 'red', phase: 'pick', slotIndex: 1, label: 'Pick Phase 1 • Red Pick 2' },
  { side: 'blue', phase: 'pick', slotIndex: 1, label: 'Pick Phase 1 • Blue Pick 2' },
  { side: 'blue', phase: 'pick', slotIndex: 2, label: 'Pick Phase 1 • Blue Pick 3' },
  { side: 'red', phase: 'pick', slotIndex: 2, label: 'Pick Phase 1 • Red Pick 3' },
  // Ban Phase 2 (R4, B4, R5, B5)
  { side: 'red', phase: 'ban', slotIndex: 3, label: 'Ban Phase 2 • Red Ban 4' },
  { side: 'blue', phase: 'ban', slotIndex: 3, label: 'Ban Phase 2 • Blue Ban 4' },
  { side: 'red', phase: 'ban', slotIndex: 4, label: 'Ban Phase 2 • Red Ban 5' },
  { side: 'blue', phase: 'ban', slotIndex: 4, label: 'Ban Phase 2 • Blue Ban 5' },
  // Pick Phase 2 (1-2-1: R4, B4, B5, R5)
  { side: 'red', phase: 'pick', slotIndex: 3, label: 'Pick Phase 2 • Red Pick 4' },
  { side: 'blue', phase: 'pick', slotIndex: 3, label: 'Pick Phase 2 • Blue Pick 4' },
  { side: 'blue', phase: 'pick', slotIndex: 4, label: 'Pick Phase 2 • Blue Pick 5' },
  { side: 'red', phase: 'pick', slotIndex: 4, label: 'Pick Phase 2 • Red Pick 5' },
];

export const MLBB_SEQUENCE_6_BAN: DraftStep[] = [
  // Ban Phase (B1, R1, B2, R2, B3, R3)
  { side: 'blue', phase: 'ban', slotIndex: 0, label: 'Ban Phase • Blue Ban 1' },
  { side: 'red', phase: 'ban', slotIndex: 0, label: 'Ban Phase • Red Ban 1' },
  { side: 'blue', phase: 'ban', slotIndex: 1, label: 'Ban Phase • Blue Ban 2' },
  { side: 'red', phase: 'ban', slotIndex: 1, label: 'Ban Phase • Red Ban 2' },
  { side: 'blue', phase: 'ban', slotIndex: 2, label: 'Ban Phase • Blue Ban 3' },
  { side: 'red', phase: 'ban', slotIndex: 2, label: 'Ban Phase • Red Ban 3' },
  // Pick Phase (1-2-2-2-2-1)
  { side: 'blue', phase: 'pick', slotIndex: 0, label: 'Pick Phase • Blue Pick 1' },
  { side: 'red', phase: 'pick', slotIndex: 0, label: 'Pick Phase • Red Pick 1' },
  { side: 'red', phase: 'pick', slotIndex: 1, label: 'Pick Phase • Red Pick 2' },
  { side: 'blue', phase: 'pick', slotIndex: 1, label: 'Pick Phase • Blue Pick 2' },
  { side: 'blue', phase: 'pick', slotIndex: 2, label: 'Pick Phase • Blue Pick 3' },
  { side: 'red', phase: 'pick', slotIndex: 2, label: 'Pick Phase • Red Pick 3' },
  { side: 'red', phase: 'pick', slotIndex: 3, label: 'Pick Phase • Red Pick 4' },
  { side: 'blue', phase: 'pick', slotIndex: 3, label: 'Pick Phase • Blue Pick 4' },
  { side: 'blue', phase: 'pick', slotIndex: 4, label: 'Pick Phase • Blue Pick 5' },
  { side: 'red', phase: 'pick', slotIndex: 4, label: 'Pick Phase • Red Pick 5' },
];

export function getDraftSequence(banMode: 6 | 10): DraftStep[] {
  return banMode === 6 ? MLBB_SEQUENCE_6_BAN : MLBB_SEQUENCE_10_BAN;
}
