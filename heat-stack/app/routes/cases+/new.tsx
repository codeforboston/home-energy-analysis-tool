import { parseWithZod } from '@conform-to/zod'
import { parseMultipartFormData } from '@remix-run/server-runtime/dist/formData.js'
import { useEffect, useState } from 'react'
import { data, redirect } from 'react-router'
import { type z } from 'zod'

import { ErrorModal } from '#app/components/ui/ErrorModal.tsx'
import SingleCaseForm from '#app/components/ui/heat/CaseSummaryComponents/SingleCaseForm.tsx'
import { requireUserId } from '#app/utils/auth.server.ts'
import { uploadHandler } from '#app/utils/file-upload-handler.ts'
import { formatErrorMessage } from '#app/utils/hooks/use-fetcher-error-handler.ts'
import {
	type RulesEngineActionData,
	useRulesEngine,
} from '#app/utils/hooks/use-rules-engine.ts'
import { processNewCase } from '#app/utils/logic/case.logic.server.ts'
import { Schema } from '#types/single-form.ts'
import { type Route } from './+types/new'

export async function loader({ request }: Route.LoaderArgs) {
	let url = new URL(request.url)
	let isDevMode: boolean = url.searchParams.get('dev')?.toLowerCase() === 'true'
	return { isDevMode }
}

export async function action({ request }: Route.ActionArgs) {
	const userId = await requireUserId(request)
	const formData = await parseMultipartFormData(request, uploadHandler)
	const submission = parseWithZod(formData, { schema: Schema })

	if (submission.status !== 'success') {
		return data(
			{
				submitResult: submission.reply(),
				parsedAndValidatedFormSchema: undefined,
				data: undefined,
				convertedDatesTIWD: undefined,
				state_id: undefined,
				county_id: undefined,
				caseInfo: undefined,
			},
			{ status: submission.status === 'error' ? 400 : 200 },
		)
	}

	try {
		const result = await processNewCase({
			formData,
			parsedForm: submission.value,
			userId,
		})

		// Redirect to the edit page for the newly created case
		return redirect(`/cases/${result.newCase.id}/edit`)
	} catch (error: any) {
		console.error('❌ Case creation failed', error)
		const message = formatErrorMessage(error)
		return data(
			{
				submitResult: submission.reply({ formErrors: [message] }),
				parsedAndValidatedFormSchema: undefined,
				data: undefined,
				convertedDatesTIWD: undefined,
				state_id: undefined,
				county_id: undefined,
				caseInfo: undefined,
				error: message,
			},
			{ status: 500 },
		)
	}
}

export default function CreateCase({
	loaderData,
	actionData,
}: Route.ComponentProps) {
	type SchemaZodFromFormType = z.infer<typeof Schema>
	type MinimalFormData = { fuel_type: 'GAS' }

	const [errorModalOpen, setErrorModalOpen] = useState(false)

	useEffect(() => {
		if ((actionData as any)?.error) {
			setErrorModalOpen(true)
		}
	}, [actionData])

	const { lazyLoadRulesEngine, usageData } = useRulesEngine(
		actionData as RulesEngineActionData,
	)

	// ✅ Extract structured values from actionData

	// type SchemaZodFromFormType = z.infer<typeof Schema>
	// type MinimalFormData = { fuel_type: 'GAS' }

	// const defaultValue: SchemaZodFromFormType | MinimalFormData | undefined =
	// 	loaderData.isDevMode
	// 		? {
	// 				living_area: 2155,
	// 				street_address: '15 Dale Ave',
	// 				town: 'Gloucester',
	// 				state: 'MA',
	// 				name: 'CIC',
	// 				fuel_type: 'GAS',
	// 				heating_system_efficiency: 0.97,
	// 				thermostat_set_point: 68,
	// 				setback_temperature: 65,
	// 				setback_hours_per_day: 8,
	// 			}
	// 		: { fuel_type: 'GAS' }
	const defaultValue: SchemaZodFromFormType | MinimalFormData =
		loaderData?.isDevMode
			? {
					living_area: 2155,
					street_address: '15 Dale Ave',
					town: 'Gloucester',
					state: 'MA',
					name: 'CIC',
					fuel_type: 'GAS',
					heating_system_efficiency: 0.97,
					thermostat_set_point: 68,
					setback_temperature: 65,
					setback_hours_per_day: 8,
				}
			: { fuel_type: 'GAS' }

	// ✅ Pass `result` as `lastResult`
	return (
		<div>
			<SingleCaseForm
				// TODO: comment out this line?
				beforeSubmit={() => lazyLoadRulesEngine()}
				lastResult={actionData?.submitResult}
				defaultFormValues={defaultValue}
				showSavedCaseIdMsg={!!actionData}
				caseInfo={actionData?.caseInfo}
				usageData={usageData}
				showUsageData={!!usageData}
				parsedAndValidatedFormSchema={actionData?.parsedAndValidatedFormSchema}
				isEditMode={false}
				onBillingRecordsChange={() => {}}
			/>
			<ErrorModal
				isOpen={errorModalOpen}
				onClose={() => setErrorModalOpen(false)}
				title="Upload Error"
				message={
					typeof (actionData as any)?.error === 'string'
						? (actionData as any).error
						: 'Something went wrong while processing your CSV upload.'
				}
			/>
		</div>
	)
}
