// The templUI chart's props (north-client web/shared/ui/chart/chart.templ
// chart.Props), drawn by spec-chart.svelte with LayerChart. Go's viz builders
// (internal/shared/viz/chartjs.go, ported in #lib/features/viz/chartjs.ts)
// produce this shape, so a page hands a builder's result straight over.

export type ChartSpecVariant = 'bar' | 'line';

/**
 * One series. Colours are CSS colours and may name tokens ("var(--north-signal)",
 * also inside color-mix()): LayerChart draws SVG, so they follow the theme.
 */
export type ChartSpecDataset = {
	label: string;
	/** null leaves a gap (Go viz.nullableSeries). */
	data: (number | null)[];
	borderWidth?: number;
	borderColor?: string;
	backgroundColor?: string;
	/** > 0 draws a smoothed line. */
	tension?: number;
	/** Fills under a line (Go viz.AreaLine). */
	fill?: boolean;
	/** Dot radius on a line; 0 (the Go default) shows dots only on hover. */
	pointRadius?: number;
	/**
	 * false draws this series as dots only, no line (Chart.js showLine): PR
	 * markers over an e1RM line, raw weigh-ins under a trend. Setting it on
	 * any series makes every series of a line chart read its own pointRadius,
	 * borderWidth and borderColor instead of the first series'.
	 */
	showLine?: boolean;
};

/**
 * A vertical rule at a point on the x axis: a plan change on an e1RM line.
 * `at` is a label index and may fall between two (1.5 is halfway from the
 * second label to the third); `label` is the short word drawn beside it.
 * Line charts only. Rules are not in the hidden table: whoever adds them puts
 * what they mean into the chart's `label`.
 */
export type ChartSpecRule = { at: number; label: string };

/**
 * Every show* flag defaults to false, exactly like the Go struct's zero value
 * (Go always serialised them, and chart.js read `!== false`), so an axis
 * appears only when asked for. beginAtZero defaults to true.
 */
export type ChartSpec = {
	id?: string;
	variant: ChartSpecVariant;
	data: { labels: string[]; datasets: ChartSpecDataset[] };
	showLegend?: boolean;
	showXAxis?: boolean;
	showYAxis?: boolean;
	showXLabels?: boolean;
	showYLabels?: boolean;
	showXGrid?: boolean;
	showYGrid?: boolean;
	horizontal?: boolean;
	stacked?: boolean;
	yMin?: number;
	yMax?: number;
	beginAtZero?: boolean;
	/** Vertical rules over a line chart (see ChartSpecRule). */
	rules?: ChartSpecRule[];
	/** The chart's title for screen readers; the series summary follows it. */
	label?: string;
	class?: string;
};
