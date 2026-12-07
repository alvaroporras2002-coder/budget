export function getTotalSavedInHistory(state) {
  return state.history.reduce((sum, item) =>
    sum + (item.kind === 'goal' || (item.kind === 'envelopePayment' &&
      (item.envelopeId === 'savings' || item.envelopeId?.startsWith('goal:'))) ? item.income || 0 : 0), 0);
}
