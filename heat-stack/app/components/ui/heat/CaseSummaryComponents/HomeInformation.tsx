import { getInputProps } from '@conform-to/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NumericFormat } from 'react-number-format'
import { Link } from 'react-router'
import {
	Field,
	FieldErrors,
	LabelWithHelp,
	SectionTitle,
	SubsectionTitle,
} from '#/app/components/forms.tsx'
import { Input } from '#/app/components/ui/input.tsx'
import { Label } from '#/app/components/ui/label.tsx'
import { executeLookupDesignTempToDisplay } from '#app/utils/rules-engine.ts'
import { StateDropdown } from './StateDropdown.tsx'

type HomeInformationProps = {
	fields: any
	storedDesignTemperature?: number
}

// The Names row and the address row both use these columns, so Names lines up
// with Street Address. Street grows; City is a third; State is as wide as its dropdown.
// On narrow screens the columns stack so each field gets the full width.
const nameAndAddressColumns =
	'grid grid-cols-1 gap-4 md:grid-cols-[1fr_33.333%_180px]'

function roundTo(n: number, decimals = 0) {
	const factor = 10 ** decimals
	return Math.round(n * factor) / factor
}

export function HomeInformation(props: HomeInformationProps) {
	const [livingAreaStringDisplayed, setLivingAreaStringDisplayed] = useState(
		() => {
			const string =
				props.fields.living_area.value || props.fields.living_area.defaultValue
			return string ? string.replace(/,/g, '') : ''
		},
	)

	const livingAreaNumberHidden = useMemo(() => {
		const commaFreeString = livingAreaStringDisplayed.replace(/,/g, '')
		if (!commaFreeString) return ''
		const convertedNumber = Number(commaFreeString)
		return !isNaN(convertedNumber) ? convertedNumber.toString() : ''
	}, [livingAreaStringDisplayed])

	const [streetAddress, setStreetAddress] = useState(
		props.fields.street_address.value ||
			props.fields.street_address.defaultValue,
	)
	const [town, setTown] = useState(
		props.fields.town.value || props.fields.town.defaultValue?.town,
	)
	const [usaStateAbbrev, setUsaStateAbbrev] = useState(
		props.fields.state.value || props.fields.state.defaultValue?.state,
	)
	const [geoError, setGeoError] = useState<string | null>(null)
	const [geoCoordinates, setGeoCoordinates] = useState<{
		x: number
		y: number
	} | null>(null)
	const [calcedDesignTemp, setCalcedDesignTemp] = useState<
		[number, number] | null
	>(null) // add this
	const lastRequestedAddressRef = useRef<string | null>(null)

	useEffect(() => {
		if (props.storedDesignTemperature != null) {
			setCalcedDesignTemp([props.storedDesignTemperature, 0])
			return
		}
		if (!geoCoordinates) return
		executeLookupDesignTempToDisplay(geoCoordinates).then((result: any) => {
			setCalcedDesignTemp(result)
		})
	}, [geoCoordinates, props.storedDesignTemperature])

	// Geocode automatically as the user types (debounced), instead of waiting
	// for the address fields to lose focus.
	useEffect(() => {
		const timeoutId = setTimeout(() => {
			void validateGeocode()
		}, 600)
		return () => clearTimeout(timeoutId)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [streetAddress, town, usaStateAbbrev])

	async function validateGeocode() {
		console.log('validateGeocode fired', {
			streetAddress,
			town,
			usaStateAbbrev,
		})
		if (!streetAddress || !town || !usaStateAbbrev) {
			console.log('bailed — a field is empty')
			setGeoError(null)
			return
		}
		const address = `${streetAddress}, ${town}, ${usaStateAbbrev}`
		if (address === lastRequestedAddressRef.current) {
			// Already requested (or in flight) for this exact address — the
			// onBlur trigger and the debounced onChange trigger can both fire
			// for the same final address; skip the duplicate expensive lookup.
			return
		}
		lastRequestedAddressRef.current = address
		try {
			const res = await fetch(`/geocode?address=${encodeURIComponent(address)}`)
			const data: any = await res.json()
			if (!data.coordinates && !data.state_id && !data.county_id) {
				setGeoError(data.message)
			} else {
				console.log('geo', data)
				setGeoError(null)
				setGeoCoordinates(data.coordinates)
				setCalcedDesignTemp(null)
			}
		} catch (error) {
			lastRequestedAddressRef.current = null
			setGeoError('Error connecting to geocoding service' + error)
		}
	}

	// Update percentage when the underlying field changes (e.g., from form reset)
	useEffect(() => {
		const value =
			props.fields.living_area.value || props.fields.living_area.defaultValue
		if (value) {
			setLivingAreaStringDisplayed(Math.round(parseFloat(value)).toString())
		}
	}, [props.fields.living_area.value, props.fields.living_area.defaultValue])

	const handleLivingAreaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setLivingAreaStringDisplayed(e.target.value)
	}

	const livingAreaErrorId = props.fields.living_area.errors?.length
		? props.fields.living_area.errorId
		: undefined

	return (
		<fieldset>
			<div className="mb-[10px] flex flex-wrap items-center justify-between gap-4">
				<SectionTitle className="mb-0">Home Information</SectionTitle>

				<Link
					to="/cases/new?dev=true"
					reloadDocument
					className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white transition-all hover:bg-emerald-700"
					data-testid="get-started-demo-data"
				>
					Autofill With Demo Data
				</Link>
			</div>

			<div className={nameAndAddressColumns}>
				<Field
					labelProps={{ children: 'Resident/Client Name(s)' }}
					inputProps={{
						...getInputProps(props.fields.name, { type: 'text' }),
						className: 'mt-2',
					}}
					errors={props.fields.name.errors}
					collapseEmptyErrors
				/>
			</div>

			<div className="mt-[25px]">
				<div className={nameAndAddressColumns}>
					<div>
						<Label htmlFor={props.fields.street_address.id}>
							Street Address
						</Label>
						<div className="mt-2">
							<Input
								id={props.fields.street_address.id}
								name={props.fields.street_address.name}
								type="text"
								value={streetAddress}
								onChange={(e) => setStreetAddress(e.target.value)}
								onBlur={() => validateGeocode()}
								aria-invalid={
									props.fields.street_address.errors?.length ? true : undefined
								}
								aria-describedby={props.fields.street_address.errorId}
							/>
							{geoError && <div className="mt-2 text-red-600">{geoError}</div>}
							<FieldErrors
								id={props.fields.street_address.errorId}
								errors={props.fields.street_address.errors}
								collapseWhenEmpty
							/>
						</div>
					</div>

					<div>
						<Label htmlFor={props.fields.town.id}>City/Town</Label>
						<div className="mt-2">
							<Input
								id={props.fields.town.id}
								name={props.fields.town.name}
								type="text"
								value={town}
								onChange={(e) => setTown(e.target.value)}
								onBlur={() => validateGeocode()}
								aria-invalid={
									props.fields.town.errors?.length ? true : undefined
								}
								aria-describedby={props.fields.town.errorId}
							/>
							<FieldErrors
								id={props.fields.town.errorId}
								errors={props.fields.town.errors}
								collapseWhenEmpty
							/>
						</div>
					</div>

					<div>
						<Label htmlFor="state">State</Label>
						<div className="mt-2">
							<StateDropdown
								fields={props.fields}
								value={usaStateAbbrev}
								onChange={(val) => setUsaStateAbbrev(val)}
								onBlur={() => validateGeocode()}
							/>
							<FieldErrors
								id={props.fields.state.errorId}
								errors={props.fields.state.errors}
								collapseWhenEmpty
							/>
						</div>
					</div>
				</div>
			</div>
			<div className="mt-[25px]">
				<div className={nameAndAddressColumns}>
					<div>
						<LabelWithHelp
							htmlFor="living_area"
							help={{ keyName: 'living_area.help' }}
						>
							Living Area (sf)
						</LabelWithHelp>
						<NumericFormat
							id="living_area"
							placeholder="Enter a number 500-10000"
							aria-invalid={livingAreaErrorId ? true : undefined}
							aria-describedby={livingAreaErrorId}
							value={livingAreaStringDisplayed}
							className="mt-2 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-base file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid]:border-input-invalid md:text-sm md:file:text-sm"
							onChange={handleLivingAreaChange}
							thousandSeparator={true}
							valueIsNumericString={true}
							allowNegative={false}
							decimalScale={0}
							fixedDecimalScale={true}
						/>

						<Input
							type="hidden"
							name={props.fields.living_area.name}
							value={livingAreaNumberHidden}
						/>

						<FieldErrors
							id={props.fields.living_area.errorId}
							errors={props.fields.living_area.errors}
							collapseWhenEmpty
						/>

						<span className="mt-2 text-sm text-slate-500">
							<span className="my-8">
								The home's above-grade, conditioned space
							</span>
						</span>
					</div>
				</div>
			</div>
			<fieldset className="mt-[25px]">
				<SubsectionTitle as="legend">
					Heating Design Temperature
				</SubsectionTitle>

				<div className="mt-[5px] grid grid-cols-1 gap-4 md:grid-cols-2">
					<div>
						<LabelWithHelp
							help={{ keyName: 'calculated_design_temperature.help' }}
						>
							Calculated Design Temperature (℉)
						</LabelWithHelp>
						<div className="mt-2 flex h-10 w-full items-center text-base font-bold md:text-sm">
							{geoCoordinates === null ? (
								<>Enter address above</>
							) : calcedDesignTemp === null ? (
								<>Calculating...</>
							) : (
								<>{JSON.stringify(roundTo(calcedDesignTemp[0], 2))} °F</>
							)}
						</div>

						<div className="mt-2 text-sm text-slate-500">
							This value is calculated from the address and will be used unless
							an override value is entered.
						</div>
					</div>

					<div>
						<Field
							labelProps={{ children: 'Design Temperature Override (℉)' }}
							inputProps={{
								...getInputProps(props.fields.design_temperature_override, {
									type: 'number',
								}),
								className: 'mt-2',
							}}
							errors={props.fields.design_temperature_override.errors}
							collapseEmptyErrors
							help={{ keyName: 'design_temperature_override.help' }}
							description="Leave blank or enter a value in the range -10 to 32"
						/>
					</div>
				</div>
			</fieldset>
		</fieldset>
	)
}
