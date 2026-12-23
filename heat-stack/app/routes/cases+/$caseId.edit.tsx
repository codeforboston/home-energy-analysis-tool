import { parseWithZod } from '@conform-to/zod'
import { parseMultipartFormData } from '@remix-run/server-runtime/dist/formData.js'
import { useEffect, useState } from 'react'
import { data } from 'react-router'

import { ErrorModal } from '#app/components/ui/ErrorModal.tsx'
import SingleCaseForm from '#app/components/ui/heat/CaseSummaryComponents/SingleCaseForm.tsx'
import { requireUserId } from '#app/utils/auth.server.ts'
import { deserializeUsageData } from '#app/utils/convert/deserializeUsageData.ts'
import {
	getCaseForEditing,
	getLoggedInUserFromRequest,
} from '#app/utils/db/case.server.ts'
import { uploadHandler } from '#app/utils/file-upload-handler.ts'
import GeocodeUtil from '#app/utils/GeocodeUtil.ts'
import { formatErrorMessage } from '#app/utils/hooks/use-fetcher-error-handler.ts'
import { processCaseUpdate } from '#app/utils/logic/case.logic.server.ts'
import { hasAdminRole } from '#app/utils/user.ts'
import { invariantResponse } from '#node_modules/@epic-web/invariant/dist'
import { Schema, SaveOnlySchema } from '#types/single-form.ts'
import { type BillingRecordsSchema } from '#types/types.ts'
import { type Route } from './+types/$caseId.edit'

export async function loader({ params, request }: Route.LoaderArgs) {
	const userId = await requireUserId(request)
	const caseId = parseInt(params.caseId)
	const user = await getLoggedInUserFromRequest(request)
	const isAdmin = hasAdminRole(user)

	invariantResponse(!isNaN(caseId), 'Invalid case ID', { status: 400 })

	const caseRecord = await getCaseForEditing(caseId, userId, isAdmin)
	if (!caseRecord) throw new Response('Case not found', { status: 404 })

	const analysis = caseRecord.analysis?.[0]
	invariantResponse(analysis, 'Invalid analysis detected', { status: 500 })

	const heatingInput = analysis.heatingInput?.[0]
	invariantResponse(heatingInput, 'Invalid heating input detected', {
		status: 500,
	})

	const heatingOutput = analysis.heatingOutput?.[0]

	// Transform billing records from database format to BillingRecordsSchema format
	const billingRecords: BillingRecordsSchema = (
		heatingInput.processedEnergyBill || []
	).map((bill) => ({
		period_start_date: bill.periodStartDate?.toISOString().split('T')[0] || '', // Convert to YYYY-MM-DD format
		period_end_date: bill.periodEndDate?.toISOString().split('T')[0] || '', // Convert to YYYY-MM-DD format
		usage: bill.usageQuantity,
		inclusion_override: bill.invertDefaultInclusion,
		analysis_type: bill.analysisType,
		default_inclusion: bill.defaultInclusion,
		eliminated_as_outlier: false, // Default value as it's not stored in DB yet
		whole_home_heat_loss_rate: bill.wholeHomeHeatLossRate || 0, // Handle null values
	}))

	// Calculate geographic data for rules engine recalculation
	const geocodeUtil = new GeocodeUtil()
	const combined_address = `${caseRecord.location.address}, ${caseRecord.location.city}, ${caseRecord.location.state}`
	const { coordinates } = await geocodeUtil.getLL(combined_address)

	// Get temperature data for the billing period date range
	// We need this for recalculation when checkboxes are toggled
	let convertedDatesTIWD = {
		dates: [] as string[],
		temperatures: [] as number[],
	}

	if (
		heatingInput.processedEnergyBill &&
		heatingInput.processedEnergyBill.length > 0
	) {
		// Find the earliest and latest dates from billing records
		const dates = heatingInput.processedEnergyBill
			.map((bill) => [bill.periodStartDate, bill.periodEndDate])
			.flat()
			.filter((date): date is Date => date !== null && date !== undefined)

		if (dates.length > 0) {
			const startDate = new Date(Math.min(...dates.map((d) => d.getTime())))
			const endDate = new Date(Math.max(...dates.map((d) => d.getTime())))

			// Fetch weather data for the billing period
			const { x, y } = coordinates ?? { x: 0, y: 0 }
			if (x !== 0 && y !== 0) {
				const WeatherUtil = (await import('#app/utils/WeatherUtil.ts')).default
				const weatherUtil = new WeatherUtil()

				const weatherData = await weatherUtil.getThatWeathaData(
					x,
					y,
					startDate,
					endDate,
				)

				if (weatherData) {
					const datesFromTIWD = weatherData.dates
						.map(
							(datestring) => new Date(datestring).toISOString().split('T')[0],
						)
						.filter((date): date is string => date !== undefined)
					convertedDatesTIWD = {
						dates: datesFromTIWD,
						temperatures: weatherData.temperatures.filter(
							(temp): temp is number => temp !== null,
						),
					}
				}
			}
		}
	}

	const schemaValues = {
		// Placeholder for energy_use_upload since it's required by schema but not needed for edit
		energy_use_upload: {
			name: 'existing-energy-data.csv',
			size: 0,
			type: 'text/csv',
		},
		name: `${caseRecord.homeOwner.firstName1} ${caseRecord.homeOwner.lastName1}`,
		living_area: caseRecord.location.livingAreaSquareFeet,
		street_address: caseRecord.location.address,
		town: caseRecord.location.city,
		state: caseRecord.location.state,
		fuel_type: heatingInput.fuelType,
		heating_system_efficiency: heatingInput.heatingSystemEfficiency
			? heatingInput.heatingSystemEfficiency / 100
			: undefined,
		thermostat_set_point: heatingInput.thermostatSetPoint,
		setback_temperature: heatingInput.setbackTemperature ?? undefined,
		setback_hours_per_day: heatingInput.setbackHoursPerDay ?? undefined,
		design_temperature_override:
			heatingInput.designTemperatureOverride ?? undefined,
		// design_temperature: 12 /* TODO:  see #162 and esp. #123*/
	}
	const parsedAndValidatedFormData = Schema.parse(schemaValues)

	// Convert heating output from database format to UI format if available
	const heatLoadOutput = heatingOutput
		? {
				estimated_balance_point: heatingOutput.estimatedBalancePoint,
				other_fuel_usage: heatingOutput.otherFuelUsage,
				average_indoor_temperature: heatingOutput.averageIndoorTemperature,
				difference_between_ti_and_tbp: heatingOutput.differenceBetweenTiAndTbp,
				design_temperature: heatingOutput.designTemperature,
				whole_home_heat_loss_rate: heatingOutput.wholeHomeHeatLossRate,
				standard_deviation_of_heat_loss_rate:
					heatingOutput.standardDeviationOfHeatLossRate,
				average_heat_load: heatingOutput.averageHeatLoad,
				maximum_heat_load: heatingOutput.maximumHeatLoad,
			}
		: undefined

	return {
		defaultFormValues: parsedAndValidatedFormData,
		caseInfo: {
			caseId: caseRecord.id,
			analysisId: analysis.id,
			heatingInputId: heatingInput.id,
		},
		billingRecords,
		heatLoadOutput,
		coordinates,
		convertedDatesTIWD,
	}
}

export async function action({ request, params }: Route.ActionArgs) {
	const userId = await requireUserId(request)
	const caseId = parseInt(params.caseId)

	invariantResponse(!isNaN(caseId), 'Invalid case ID', { status: 400 })

	// Parse form data based on content type
	// useFetcher sends regular form data, file uploads send multipart
	const contentType = request.headers.get('content-type') || ''
	const formData = contentType.includes('multipart/form-data')
		? await parseMultipartFormData(request, uploadHandler)
		: await request.formData()

	// This route only ever saves an existing case, so file validation is
	// never required here (unlike the new-case route).
	const submission = parseWithZod(formData, { schema: SaveOnlySchema })

	if (submission.status !== 'success') {
		return data(
			{
				submitResult: submission.reply(),
				parsedAndValidatedFormSchema: undefined,
				data: undefined,
				gasBillData: undefined,
				convertedDatesTIWD: undefined,
				state_id: undefined,
				county_id: undefined,
				caseInfo: undefined,
			},
			{ status: submission.status === 'error' ? 400 : 200 },
		)
	}

	// Parse billing records from form data if present
	const billingRecordsJson = formData.get('billing_records') as string | null
	// Create bills array with start_date and end_date replaced by Dates
	const billsWithStringDates: BillingRecordsSchema = billingRecordsJson
		? (JSON.parse(billingRecordsJson) as BillingRecordsSchema)
		: []
	const bills = billsWithStringDates
		.filter((bill) => bill.period_start_date && bill.period_end_date)
		.map((bill) => ({
			...bill,
			period_start_date: new Date(bill.period_start_date),
			period_end_date: new Date(bill.period_end_date),
		}))
	const user = await getLoggedInUserFromRequest(request)

	const existingCase = await getCaseForEditing(
		caseId,
		userId,
		hasAdminRole(user),
	)

	// True if this save keeps the same address as the database.
	// Design temp depends on location, so a new address must recalculate it.
	const addressUnchanged =
		existingCase?.location.address === formData.get('street_address') &&
		existingCase?.location.city === formData.get('town') &&
		existingCase?.location.state === formData.get('state')

	// The override box value from the last save (HeatingInput table).
	// A number: the saved design temp is that typed value, so recalculate.
	// Without this, clearing an override would keep the old typed value.
	const previousOverride =
		existingCase?.analysis?.[0]?.heatingInput?.[0]?.designTemperatureOverride

	// Reuse the saved design temp (#772) only if the address is the same
	// and it wasn't a typed-in override last time.
	// undefined tells processCaseUpdate to recalculate.
	const savedDesignTemperature =
		addressUnchanged && previousOverride == null
			? existingCase?.analysis?.[0]?.heatingOutput?.[0]?.designTemperature
			: undefined

	// processCaseUpdate geocodes the address, fetches weather and runs the rules
	// engine, any of which can throw (e.g. an address that can't be geocoded).
	// An uncaught throw here escapes to the route ErrorBoundary and replaces the
	// whole page, losing the user's in-progress edits. Catch it and return it as
	// actionData.error instead so the ErrorModal below can show it in place.
	let caseUpdateResult: Awaited<ReturnType<typeof processCaseUpdate>>
	try {
		//  TODO: instead of individual variables, use a single argument, an obj, with the variables as keys and pass to processCaseUpdate
		caseUpdateResult = await processCaseUpdate(
			caseId,
			formData,
			userId,
			bills,
			savedDesignTemperature,
		)
	} catch (error: any) {
		console.error('❌ Case update failed', error)
		const message = formatErrorMessage(error)
		return data(
			{
				submitResult: submission.reply({ formErrors: [message] }),
				parsedAndValidatedFormSchema: undefined,
				data: undefined,
				gasBillData: undefined,
				convertedDatesTIWD: undefined,
				state_id: undefined,
				county_id: undefined,
				caseInfo: undefined,
				error: message,
			},
			{ status: 500 },
		)
	}

	const formDataWithFile = {
		...submission.value,
		energy_use_upload: {
			name: 'existing-data.csv',
			size: 0,
			type: 'text/csv',
		},
	}

	const result = {
		submitResult: submission.reply(),
		data: undefined, // No new calculation data
		parsedAndValidatedFormSchema: formDataWithFile,
		gasBillData: caseUpdateResult.gasBillData,
		convertedDatesTIWD: undefined,
		state_id: undefined,
		county_id: undefined,
		caseInfo: {
			caseId: caseUpdateResult.updatedCase?.id,
			analysisId: caseUpdateResult.updatedCase?.analysis?.[0]?.id,
		},
	}
	return result
}

export default function EditCase({
	loaderData,
	actionData,
}: Route.ComponentProps) {
	// Get parsedAndValidatedFormSchema early for use in effects
	const parsedAndValidatedFormSchemaForEffects =
		actionData?.parsedAndValidatedFormSchema || loaderData.defaultFormValues

	// Local state for billing records to handle checkbox toggling
	const [localBillingRecords, setLocalBillingRecords] = useState(
		loaderData.billingRecords,
	)

	// Local state for calculated usage data
	const [calculatedUsageData] = useState<any>(undefined)

	// Track if initial calculation is complete
	const [isInitialCalculationComplete, setIsInitialCalculationComplete] =
		useState(false)

	// Error modal state
	const [errorModal, setErrorModal] = useState<{
		isOpen: boolean
		title: string
		message: string
	}>({
		isOpen: false,
		title: '',
		message: '',
	})

	// Update local state when loader or action data changes
	useEffect(() => {
		if (actionData && actionData.parsedAndValidatedFormSchema) {
			setLocalBillingRecords(loaderData.billingRecords)
		} else {
			setLocalBillingRecords(loaderData.billingRecords)
		}
	}, [loaderData.billingRecords, actionData])

	// Mark initial load as complete immediately - we'll use database data
	useEffect(() => {
		setIsInitialCalculationComplete(true)
	}, [])

	// Handle errors from regular form submissions (save, process-file)
	useEffect(() => {
		if (actionData && (actionData as any).error) {
			const errorMessage = (actionData as any).error
			setErrorModal({
				isOpen: true,
				title: 'Error',
				message:
					typeof errorMessage === 'string' ? errorMessage : 'An error occurred',
			})
		}
	}, [actionData])

	// On initial load, don't show any data until calculation completes to avoid flash
	// After initial load, use calculated data or fallback

	// Prefer actionData.gasBillData if present, else fallback

	let gasBillData = actionData?.gasBillData
	// Deeply convert any Maps in gasBillData to plain objects
	if (
		gasBillData instanceof Map ||
		(gasBillData &&
			typeof gasBillData === 'object' &&
			Object.values(gasBillData).some((v) => v instanceof Map))
	) {
		console.log('[EditCase] Deep converting gasBillData Maps to objects')
		gasBillData = deserializeUsageData(gasBillData)
	}

	// Coerce actionData if present
	console.log('Action data before coercion2:', actionData)
	let coercedActionData = actionData
		? deserializeUsageData(actionData)
		: undefined
	console.log('Coerced action data 2:', coercedActionData)

	const usageData = !isInitialCalculationComplete
		? undefined
		: calculatedUsageData ||
			(coercedActionData?.gasBillData
				? coercedActionData.gasBillData
				: gasBillData
					? gasBillData
					: localBillingRecords && localBillingRecords.length > 0
						? {
								heat_load_output: loaderData.heatLoadOutput || {
									estimated_balance_point: 1,
									other_fuel_usage: 1,
									average_indoor_temperature: 70,
									difference_between_ti_and_tbp: 1,
									design_temperature: 10, // Non-zero placeholder value
									whole_home_heat_loss_rate: 1, // Non-zero placeholder value
									standard_deviation_of_heat_loss_rate: 1,
									average_heat_load: 1,
									maximum_heat_load: 1,
								},
								balance_point_graph: {
									records: [],
								},
								processed_energy_bills: localBillingRecords,
							}
						: undefined)

	// Custom toggle function for edit mode that updates billing record state and triggers autosave (no recalculation)

	return (
		<>
			<SingleCaseForm
				beforeSubmit={() => {}}
				lastResult={actionData?.submitResult}
				defaultFormValues={loaderData.defaultFormValues}
				showSavedCaseIdMsg={!!actionData}
				caseInfo={actionData?.caseInfo || loaderData.caseInfo}
				usageData={usageData}
				showUsageData={!!usageData}
				onBillingRecordsChange={setLocalBillingRecords}
				parsedAndValidatedFormSchema={
					parsedAndValidatedFormSchemaForEffects as any
				}
				isEditMode={true}
				billingRecords={localBillingRecords}
				storedDesignTemperature={loaderData.heatLoadOutput?.design_temperature}
			/>

			<ErrorModal
				isOpen={errorModal.isOpen}
				onClose={() => setErrorModal((prev) => ({ ...prev, isOpen: false }))}
				title={errorModal.title}
				message={errorModal.message}
			/>
		</>
	)
}
