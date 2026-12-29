// A typed search is a catalog-wide operation, independent of manual filters.
export function productSearchParams(value, current = '') {
    const term = String(value ?? '').trim();
    if (term.length === 1) return null;
    const params = term ? new URLSearchParams() : new URLSearchParams(current);
    // Clearing an unsubmitted search preserves the current manual filter selection.
    params.delete('pid');
    params.delete('productId');
    params.delete('search');
    if (term) params.set('search', term);
    params.set('page', '1');
    return params;
}
