// The one place stored metric values become the person's own units
// (ADR 0004: unit conversion is a shared, tested boundary, not widget code).
//
// The API stores and sends kilograms and centimetres whatever the person reads;
// `units` (metric or imperial) says what to show. Convert first, round after,
// never the other way round: that is how north-client writes the numbers in
// its own sentences (internal/trainingstats/tstat Mass), so a chart and the
// sentence under it agree.

import type { Translator } from '#lib/i18n/index.js';

export const UNITS_METRIC = 'metric';
export const UNITS_IMPERIAL = 'imperial';

/** Exact by definition (international pound, 1959). */
export const KG_PER_POUND = 0.45359237;
export const POUNDS_PER_KG = 1 / KG_PER_POUND;
export const CM_PER_INCH = 2.54;
export const INCHES_PER_CM = 1 / CM_PER_INCH;

/** True only for "imperial"; anything else (absent, unknown) reads metric. */
export const isImperial = (units: string | null | undefined) => units === UNITS_IMPERIAL;

/** A weight in kilograms, in the person's unit. */
export function massFromKg(kg: number, units: string | null | undefined): number {
	return isImperial(units) ? kg * POUNDS_PER_KG : kg;
}

/** A length in centimetres, in the person's unit. */
export function lengthFromCm(cm: number, units: string | null | undefined): number {
	return isImperial(units) ? cm * INCHES_PER_CM : cm;
}

export const massUnit = (units: string | null | undefined) => (isImperial(units) ? 'lb' : 'kg');
export const lengthUnit = (units: string | null | undefined) => (isImperial(units) ? 'in' : 'cm');

type Decimal = Pick<Translator, 'decimal'>;

/** "140.0 kg" / "308.6 lb", with the locale's decimal mark. */
export function formatMass(
	i18n: Decimal,
	kg: number,
	units: string | null | undefined,
	precision = 1
): string {
	return `${i18n.decimal(massFromKg(kg, units), precision)} ${massUnit(units)}`;
}

/** "86.0 cm" / "33.9 in". */
export function formatLength(
	i18n: Decimal,
	cm: number,
	units: string | null | undefined,
	precision = 1
): string {
	return `${i18n.decimal(lengthFromCm(cm, units), precision)} ${lengthUnit(units)}`;
}

/**
 * A change, signed with a true minus: "+0.31 kg", "−0.7 lb", "0.00 kg".
 * Precision defaults to the API's own for a weekly weight rate: two places in
 * kilograms, one in pounds (about the same resolution in either).
 */
export function formatMassChange(
	i18n: Decimal,
	kg: number,
	units: string | null | undefined,
	precision = isImperial(units) ? 1 : 2
): string {
	return signed(i18n, massFromKg(kg, units), precision, massUnit(units));
}

/** A length change, signed: "−1.5 cm". */
export function formatLengthChange(
	i18n: Decimal,
	cm: number,
	units: string | null | undefined,
	precision = 1
): string {
	return signed(i18n, lengthFromCm(cm, units), precision, lengthUnit(units));
}

function signed(i18n: Decimal, value: number, precision: number, unit: string): string {
	const text = i18n.decimal(Math.abs(value), precision);
	// A change that rounds to zero carries no sign.
	const zero = Number(text.replace(',', '.')) === 0;
	const sign = zero ? '' : value > 0 ? '+' : '−';
	return `${sign}${text} ${unit}`;
}
