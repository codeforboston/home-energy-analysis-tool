/**
 * @vitest-environment jsdom
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import SingleCaseForm from './SingleCaseForm.tsx'

vi.mock('#app/utils/rules-engine.ts', () => ({
	executeLookupDesignTempToDisplay: async () => [4, 0],
}))

vi.mock('./EnergyUseHistory.tsx', () => ({
	EnergyUseHistory: () => null,
}))

afterEach(() => {
	vi.unstubAllGlobals()
})

it.each([
	{
		label: /Living Area/,
		invalid: '499',
		message: /greater than or equal to 500/,
		valid: '1500',
		name: 'living_area',
		stored: '1500',
	},
	{
		label: /Heating System Efficiency/,
		invalid: '59.9',
		message: /at least 60%/,
		valid: '90',
		name: 'heating_system_efficiency',
		stored: '0.9',
	},
])(
	'shows the $name error on blur and only saves a valid edit',
	async ({ label, invalid, message, valid, name, stored }) => {
		const save = vi.fn()
		vi.stubGlobal('fetch', async () =>
			Response.json({ coordinates: { x: 1, y: 1 } }),
		)
		const router = createMemoryRouter([
			{
				path: '/',
				action: async ({ request }) => {
					save((await request.formData()).get(name))
					return null
				},
				element: (
					<SingleCaseForm
						isEditMode
						beforeSubmit={vi.fn()}
						caseInfo={undefined}
						parsedAndValidatedFormSchema={undefined}
						usageData={undefined}
						lastResult={null}
						showSavedCaseIdMsg={false}
						showUsageData={false}
						onBillingRecordsChange={vi.fn()}
						defaultFormValues={{
							name: 'Example',
							street_address: '1 Main St',
							town: 'Boston',
							state: 'MA',
							fuel_type: 'GAS',
							heating_system_efficiency: 0.85,
							thermostat_set_point: 70,
							living_area: 1800,
						}}
					/>
				),
			},
		])
		render(<RouterProvider router={router} />)

		const input = screen.getByLabelText<HTMLInputElement>(label)
		function edit(value: string) {
			act(() => input.focus())
			fireEvent.input(input, { target: { value } })
			act(() => input.blur())
		}

		edit(invalid)
		expect(screen.getByText(message)).toBeVisible()
		expect(input).toHaveAccessibleDescription(message)
		expect(input).toHaveAttribute('aria-invalid', 'true')
		expect(save).not.toHaveBeenCalled()
		expect(screen.queryByText('Changes saved!')).not.toBeInTheDocument()

		edit(valid)
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
		expect(save).toHaveBeenCalledWith(stored)
		expect(screen.queryByText(message)).not.toBeInTheDocument()
		expect(input).not.toHaveAttribute('aria-invalid')

		// A second edit can fail while the previous save's toast is still up.
		edit(invalid)
		expect(screen.getByText(message)).toBeVisible()
		expect(save).toHaveBeenCalledTimes(1)
		expect(screen.queryByText('Changes saved!')).not.toBeInTheDocument()
	},
)
