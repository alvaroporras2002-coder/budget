export function getTotalSavedInHistory(state) {
  return state.history.reduce((sum, item) => {
    if (item.kind === 'periodClose') return sum + (item.closeGoalCredit || 0);
    if (item.kind === 'goal') return sum + (item.income || 0);
    if (item.kind !== 'envelopePayment') return sum;
    if (item.envelopeId?.startsWith('goal:')) return sum + (item.income || 0);
    if (item.envelopeId !== 'savings') return sum;
    const redirectedToSpending = item.creditedGoalId ? 0 : item.savingsRemainder || 0;
    return sum + (item.income || 0) - redirectedToSpending;
  }, 0);
}
