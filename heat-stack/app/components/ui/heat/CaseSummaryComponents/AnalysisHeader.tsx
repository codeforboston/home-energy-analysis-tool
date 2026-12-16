import { useEffect, useRef } from 'react'
import { SectionDivider, SectionTitle } from '#/app/components/forms.tsx'
import { DESIGN_SET_POINT } from '#/app/global_constants.ts'
import { type UsageDataSchema } from '#/types/types.ts'
import {
	calculateAvgHeatLoad,
	calculateMaxHeatLoad,
} from './utility/heat-load-calculations.ts'

interface AnalysisHeaderProps {
	usageData: UsageDataSchema
	scrollAfterSubmit: boolean
	setScrollAfterSubmit: React.Dispatch<React.SetStateAction<boolean>>
}

export function AnalysisHeader({
	usageData,
	scrollAfterSubmit,
	setScrollAfterSubmit,
}: AnalysisHeaderProps) {
	// Example usageData
	// new Map([[
	// 		"estimated_balance_point",
	// 		61.5
	// 	],[
	// 		"other_fuel_usage",
	// 		0.2857142857142857
	// 	],[
	// 		"average_indoor_temperature",
	// 		67
	// 	],[
	// 		"difference_between_ti_and_tbp",
	// 		5.5
	// 	],[
	// 		"design_temperature",
	// 		1
	// 	],[
	// 		"whole_home_heat_loss_rate",
	// 		48001.81184312083
	// 	],[
	// 		"standard_deviation_of_heat_loss_rate",
	// 		0.08066745182677547
	// 	],[
	// 		"average_heat_load",
	// 		3048115.0520381727
	// 	],[
	// 		"maximum_heat_load",
	// 		3312125.0171753373
	// 	]])

	// Extract the heat_load_output from usageData
	const summaryOutputs = usageData?.heat_load_output

	const totalRecords = usageData?.processed_energy_bills?.length || '-'
	// Each record has three options for Analysis Types:
	// Heating calculations (1)
	// Non-heating calculations (-1)
	// Not allowed in any calculations (0)

	// Get only the billing periods allowed in Heating calculations (Enum 1)
	const heatingAnalysisTypeRecords = usageData?.processed_energy_bills?.filter(
		(billingRecord) => billingRecord.analysis_type === 1,
		// Do wee need this code instead? (billingRecord) => billingRecord.analysis_type !== "NOT_ALLOWED_IN_CALCULATIONS",
		// Answer: No, that line would include billing periods from Heating calculations and from Non-heating calculation
		// Followup: Should extract this logic to the rules-engine and pass along as new variables?
	)

	// Now we have all billing periods that are allowed in Heating calculations,
	// Determine which are included by default and not overridden by the user
	const recordsIncludedByDefault = heatingAnalysisTypeRecords?.filter(
		(billingRecord) =>
			billingRecord.default_inclusion === true &&
			billingRecord.inclusion_override === false,
	).length

	// Determine which are not included by default but have been overridden by the user
	const recordsIncludedByOverride = heatingAnalysisTypeRecords?.filter(
		(billingRecord) =>
			billingRecord.default_inclusion === false &&
			billingRecord.inclusion_override === true,
	).length

	// Total of all billing periods that are allowed and included in Heating calculations
	const numRecordsForHeatingCalculations =
		(recordsIncludedByDefault || 0) + (recordsIncludedByOverride || 0)

	const targetRef = useRef<HTMLDivElement>(null)
	/*
	Scrolls down until the top of the Analysis Header is at the top of 
	the browser

	- After scrolling, resets dataLoaded and scrollAfterSubmit to false to 
	prevent unwanted scrolling
	- The targetRef is a hidden div at the bottom of the returned component

	This useEffect is part of a state machine to manage automatic scrolling
	after the user clicks the calculate button, with other, likewise-marked code
	new.tsx, $caseid.edit.tsx EnergyUseHistory.tsx.  Do not change it lightly.
	*/
	useEffect(() => {
		if (scrollAfterSubmit) {
			if (targetRef.current) {
				targetRef.current.scrollIntoView({ behavior: 'smooth' })
				setScrollAfterSubmit(false)
			}
		}
	}, [scrollAfterSubmit, setScrollAfterSubmit])

	// Calculate the value
	const value = summaryOutputs?.standard_deviation_of_heat_loss_rate * 100

	// Determine the text color based on the value
	// This red is very close to the error message red (`text-red-600`). Do we want them to be the same?
	const textColor = value <= 10 ? 'text-green-400' : 'text-red-500'

	const averageHeatLoad =
		summaryOutputs &&
		calculateAvgHeatLoad(
			summaryOutputs,
			summaryOutputs.design_temperature,
			DESIGN_SET_POINT,
		)
	const maximumHeatLoad =
		summaryOutputs &&
		calculateMaxHeatLoad(
			summaryOutputs.whole_home_heat_loss_rate,
			summaryOutputs.design_temperature,
			DESIGN_SET_POINT,
		)

	return (
		<div className="section-title" ref={targetRef}>
			<SectionDivider />
			<SectionTitle as="h2">Heat Load Analysis</SectionTitle>
			<div
				data-pw="analysis-header"
				data-testid="analysis-header"
				className="grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-4 gap-y-5 pb-5 md:grid-cols-3 md:grid-rows-3"
			>
				<div className="text-sm text-slate-500">
					Average Indoor Temperature
					<div className="text-xl font-bold">
						{summaryOutputs?.average_indoor_temperature.toFixed(1)} °F
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Balance Point Temperature
					<div className="text-xl font-bold">
						{summaryOutputs?.estimated_balance_point} °F
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Set Point
					<div className="text-xl font-bold">{DESIGN_SET_POINT} °F</div>
				</div>
				<div className="text-sm text-slate-500">
					Number of Periods Included
					<div className="text-xl font-bold">
						{numRecordsForHeatingCalculations} / {totalRecords}
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Daily Non-heating Usage
					<div className="text-xl font-bold">
						{/* Rounding to two decimal places */}
						{summaryOutputs?.other_fuel_usage?.toFixed(2)} therms
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Average Heat Load
					<div className="text-xl font-bold">
						{averageHeatLoad?.toLocaleString() ?? '-'} BTU/h
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Standard Deviation of UA
					<div className={`text-xl font-bold ${textColor}`}>
						{/* Rounding to two decimal places */}
						{value?.toFixed(2)} %
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Whole-home UA
					<div className="text-xl font-bold">
						{/* Rounding to zero decimal places */}
						{summaryOutputs?.whole_home_heat_loss_rate?.toFixed(0)} BTU/h-°F
					</div>
				</div>
				<div className="text-sm text-slate-500">
					Max Heat Load
					<div className="text-xl font-bold">
						{maximumHeatLoad?.toLocaleString() ?? '-'} BTU/h
					</div>
				</div>
			</div>
		</div>
	)
}
