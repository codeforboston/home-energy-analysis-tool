/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { type SummaryOutputSchema } from '#/types/types.ts'
import {
	COLOR_TREND_LINE,
	TREND_LINE_STROKE_WIDTH,
} from '#app/components/ui/heat/CaseSummaryComponents/constants.ts'
import { WholeHomeUAComparison } from '#app/components/ui/heat/CaseSummaryComponents/Graphs/WholeHomeUAComparison.tsx'
import { WholeHomeUAComparisonLegend } from '#app/components/ui/heat/CaseSummaryComponents/Graphs/WholeHomeUAComparisonLegend.tsx'

const { capturedLineProps } = vi.hoisted(() => ({
	capturedLineProps: { current: null as Record<string, unknown> | null },
}))

vi.mock('recharts', () => {
	const passthrough = ({ children }: { children?: React.ReactNode }) =>
		children ?? null
	return {
		ComposedChart: passthrough,
		CartesianGrid: () => null,
		Tooltip: () => null,
		Scatter: () => null,
		Line: (props: Record<string, unknown>) => {
			capturedLineProps.current = props
			return null
		},
		XAxis: () => null,
		YAxis: () => null,
		ResponsiveContainer: passthrough,
		Label: () => null,
	}
})

const heatLoadSummaryOutput = {
	estimated_balance_point: 60,
	other_fuel_usage: 0,
	average_indoor_temperature: 68,
	difference_between_ti_and_tbp: 8,
	design_temperature: 10,
	whole_home_heat_loss_rate: 1000,
	standard_deviation_of_heat_loss_rate: 100,
	average_heat_load: 5000,
	maximum_heat_load: 8000,
} satisfies SummaryOutputSchema

describe('WholeHomeUAComparison trend line', () => {
	it('renders the trend line with the same color and thickness as the legend', () => {
		render(
			<WholeHomeUAComparison
				heatLoadSummaryOutput={heatLoadSummaryOutput}
				livingArea={2000}
			/>,
		)

		const lineProps = capturedLineProps.current
		expect(lineProps).not.toBeNull()
		expect(lineProps?.stroke).toBe(COLOR_TREND_LINE)
		expect(lineProps?.strokeWidth).toBe(TREND_LINE_STROKE_WIDTH)
	})

	it('renders a legend swatch matching the trend line color and thickness', () => {
		render(<WholeHomeUAComparisonLegend />)

		const trendLineLabel = screen.getByText('Trend Line')
		const swatch = trendLineLabel.previousElementSibling as HTMLElement
		const probe = document.createElement('div')
		probe.style.backgroundColor = COLOR_TREND_LINE

		expect(swatch.style.backgroundColor).toBe(probe.style.backgroundColor)
		expect(swatch.style.height).toBe(`${TREND_LINE_STROKE_WIDTH}px`)
	})
})
