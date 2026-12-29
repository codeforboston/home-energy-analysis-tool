import { getInputProps } from '@conform-to/react'
import { useEffect, useMemo, useState } from 'react'

import {
	Field,
	FieldErrors,
	SectionDivider,
	SectionTitle,
	SubsectionTitle,
} from '#/app/components/forms.tsx'
import { Input } from '#/app/components/ui/input.tsx'
import { Label } from '#/app/components/ui/label.tsx'
import {
	Select,
	SelectTrigger,
	SelectValue,
	SelectContent,
	SelectItem,
} from '#/app/components/ui/select.tsx'
import { HomeSchema } from '#types/index.ts'

type CurrentHeatingSystemProps = { fields: any }

export function CurrentHeatingSystem(props: CurrentHeatingSystemProps) {
	// Create a state to track the percentage value
	const [percentageValueDisplayed, setPercentageValueDisplayed] = useState(
		() => {
			const value =
				props.fields.heating_system_efficiency.value ||
				props.fields.heating_system_efficiency.defaultValue
			return value ? Math.round(parseFloat(value) * 100).toString() : ''
		},
	)

	// Calculate the decimal value whenever percentage changes
	const decimalValueHidden = useMemo(() => {
		const percentNum = parseFloat(percentageValueDisplayed)
		return !isNaN(percentNum) ? (percentNum / 100).toString() : ''
	}, [percentageValueDisplayed])

	// Update percentage when the underlying field changes (e.g., from form reset)
	useEffect(() => {
		const value =
			props.fields.heating_system_efficiency.value ||
			props.fields.heating_system_efficiency.defaultValue
		// Keep an out-of-range edit like 59.9% visible for validation. Rounding
		// it to 60% here would silently turn it into a valid autosave.
		const efficiency = HomeSchema.shape.heating_system_efficiency.safeParse(
			Number(value),
		)
		if (efficiency.success) {
			setPercentageValueDisplayed(Math.round(efficiency.data * 100).toString())
		}
	}, [
		props.fields.heating_system_efficiency.value,
		props.fields.heating_system_efficiency.defaultValue,
	])

	// Handle the percentage input change
	const handlePercentageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setPercentageValueDisplayed(e.target.value)
	}

	const [fuelType, setFuelType] = useState('GAS')

	const efficiencyErrorId = props.fields.heating_system_efficiency.errors
		?.length
		? props.fields.heating_system_efficiency.errorId
		: undefined

	return (
		<>
			<SectionDivider />
			<fieldset>
				<SectionTitle>Existing Heating System</SectionTitle>

				<div>
					<Label htmlFor="fuel_type">Fuel Type</Label>
					<div className="mt-2 flex space-x-4">
						<div className="basis-1/4">
							<Select
								onValueChange={(val) => setFuelType(val)}
								value={fuelType}
							>
								<SelectTrigger className="w-[180px]">
									<SelectValue placeholder="Fuel Type" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="GAS">Natural Gas</SelectItem>
								</SelectContent>
							</Select>

							{/* This hidden field submits the same value instead. */}
							<Input type="hidden" name="fuel_type" value={fuelType} />
						</div>
					</div>
					<FieldErrors
						id={props.fields.fuel_type.errorId}
						errors={props.fields.fuel_type.errors}
						collapseWhenEmpty
					/>
				</div>

				<SubsectionTitle
					as="label"
					htmlFor="heating_system_efficiency_display"
					help={{ keyName: 'heating_system_efficiency.help' }}
					className="mt-[25px]"
				>
					Heating System Efficiency %
				</SubsectionTitle>
				<div className="mt-[5px] flex space-x-4">
					<div className="basis-full md:basis-1/3">
						{/* Display percentage to the user */}
						<Input
							id="heating_system_efficiency_display"
							name="heating_system_efficiency_with_percentage_mark"
							placeholder="Enter a percentage (60-100)"
							aria-invalid={efficiencyErrorId ? true : undefined}
							aria-describedby={efficiencyErrorId}
							type="number"
							value={percentageValueDisplayed}
							onChange={handlePercentageChange}
						/>

						{/* Use the actual field from Conform but with our calculated decimal value */}
						<Input
							type="hidden"
							name={props.fields.heating_system_efficiency.name}
							value={decimalValueHidden}
						/>
						<span className="mt-2 text-sm text-slate-500">
							Enter efficiency as a percentage (60-100).
						</span>
						<FieldErrors
							id={props.fields.heating_system_efficiency.errorId}
							errors={props.fields.heating_system_efficiency.errors}
							collapseWhenEmpty
						/>
					</div>
				</div>

				<fieldset className="mt-[25px]">
					<SubsectionTitle as="legend">Thermostat Settings</SubsectionTitle>
					<div className="mt-[5px] grid grid-cols-1 gap-4 md:grid-cols-3">
						<div>
							<Field
								labelProps={{ children: 'Set Point Temperature (°F)' }}
								inputProps={{
									placeholder: '(Fahrenheit)',
									...getInputProps(props.fields.thermostat_set_point, {
										type: 'text',
									}),
									className: 'mt-2',
								}}
								collapseEmptyErrors
								errors={props.fields.thermostat_set_point.errors}
								description="Usual thermostat setting for heating (50-80)"
							/>
						</div>

						<div>
							<Field
								labelProps={{ children: 'Setback Temperature (°F)' }}
								inputProps={{
									placeholder: 'Optional',
									...getInputProps(props.fields.setback_temperature, {
										type: 'text',
									}),
									className: 'mt-2',
								}}
								collapseEmptyErrors
								errors={props.fields.setback_temperature.errors}
								description="Enter if thermostat is programmed to a lower or higher temperature during work or sleep hours (50-80)"
							/>
						</div>

						<div>
							<Field
								labelProps={{ children: 'Setback hours per day' }}
								inputProps={{
									placeholder: 'Optional',
									...getInputProps(props.fields.setback_hours_per_day, {
										type: 'text',
									}),
									className: 'mt-2',
								}}
								collapseEmptyErrors
								errors={props.fields.setback_hours_per_day.errors}
								description="Average hours per day that a lower or higher temperature setting is in effect (0-12)"
							/>
						</div>
					</div>
				</fieldset>
			</fieldset>
		</>
	)
}
