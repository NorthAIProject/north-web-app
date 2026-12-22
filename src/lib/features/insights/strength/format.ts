// Date words for the training-stats panels, kept apart from the chart
// builders so a panel that only needs dates does not pull in a chart.

import { formatTime } from '#lib/components/khepri/dates.js';
import type { Translator } from '#lib/i18n/index.js';

/** A calendar date ("2026-11-20") as "20 Nov" / "Nov 20". Date-only, so read in UTC. */
export function dayLabel(i18n: Pick<Translator, 'locale'>, date: string): string {
	return formatTime(i18n.locale, `${date}T00:00:00Z`, 'Jan 2', 'UTC');
}

/** A calendar date with its year, for tables that span more than one. */
export function fullDayLabel(i18n: Pick<Translator, 'locale'>, date: string): string {
	return formatTime(i18n.locale, `${date}T00:00:00Z`, '2 Jan 2006', 'UTC');
}

/** A month ("2026-11") as "November 2026", in the reader's language. */
export function monthLabel(i18n: Pick<Translator, 'locale'>, month: string): string {
	const [y, m] = month.split('-').map(Number);
	if (!y || !m) return month;
	return new Intl.DateTimeFormat(i18n.locale, {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(y, m - 1, 1)));
}
