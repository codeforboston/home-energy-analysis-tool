/**
 * @vitest-environment jsdom
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
	Field,
	FieldErrors,
	LabelWithHelp,
	SectionTitle,
	SubsectionTitle,
} from './forms.tsx'

describe('SectionTitle', () => {
	it('renders as a legend by default', () => {
		render(<SectionTitle>Home Information</SectionTitle>)
		expect(screen.getByText('Home Information').tagName).toBe('LEGEND')
	})

	it('renders as an h2 when as="h2" is passed', () => {
		render(<SectionTitle as="h2">Heat Load Analysis</SectionTitle>)
		expect(screen.getByText('Heat Load Analysis').tagName).toBe('H2')
	})

	it('names its fieldset when it is the first child', () => {
		render(
			<fieldset>
				<SectionTitle>Existing Heating System</SectionTitle>
				<input />
			</fieldset>,
		)
		expect(
			screen.getByRole('group', { name: 'Existing Heating System' }),
		).toBeInTheDocument()
	})

	it('renders the help button inside the legend when help is passed', () => {
		render(
			<SectionTitle help={{ keyName: 'energy_use_history.help' }}>
				Energy Use History
			</SectionTitle>,
		)
		const legend = screen.getByText('Energy Use History').closest('legend')
		expect(within(legend!).getByRole('button')).toBeInTheDocument()
	})
})

describe('SubsectionTitle', () => {
	it('renders as an h3 by default', () => {
		render(<SubsectionTitle>Thermostat Settings</SubsectionTitle>)
		expect(
			screen.getByRole('heading', { level: 3, name: 'Thermostat Settings' }),
		).toBeInTheDocument()
	})

	it('renders as a legend when as="legend" is passed', () => {
		render(<SubsectionTitle as="legend">Address Information</SubsectionTitle>)
		expect(screen.getByText('Address Information').tagName).toBe('LEGEND')
	})

	it('renders as a label for the given control when as="label" is passed', () => {
		render(
			<>
				<SubsectionTitle as="label" htmlFor="living_area">
					Living Area (sf)
				</SubsectionTitle>
				<input id="living_area" />
			</>,
		)
		expect(screen.getByLabelText('Living Area (sf)').id).toBe('living_area')
	})

	it('renders the help button beside, not inside, a label title', () => {
		render(
			<SubsectionTitle
				as="label"
				htmlFor="living_area"
				help={{ keyName: 'living_area.help' }}
			>
				Living Area (sf)
			</SubsectionTitle>,
		)
		const label = screen.getByText('Living Area (sf)')
		const button = screen.getByRole('button')
		expect(label.tagName).toBe('LABEL')
		expect(label.contains(button)).toBe(false)
		expect(button.parentElement).toBe(label.parentElement)
	})

	it('renders the help button inside a heading title', () => {
		render(
			<SubsectionTitle help={{ keyName: 'heat_load.help' }}>
				Heat Load
			</SubsectionTitle>,
		)
		const heading = screen.getByRole('heading', { level: 3 })
		expect(within(heading).getByRole('button')).toBeInTheDocument()
	})

	it('does not render a help button when help is omitted', () => {
		render(<SubsectionTitle>Address Information</SubsectionTitle>)
		expect(screen.queryByRole('button')).toBeNull()
	})
})

describe('LabelWithHelp', () => {
	it('renders a plain label when help is omitted', () => {
		render(<LabelWithHelp htmlFor="town">City/Town</LabelWithHelp>)
		expect(screen.getByText('City/Town').tagName).toBe('LABEL')
		expect(screen.queryByRole('button')).toBeNull()
	})

	it('renders the help button beside, not inside, the label', () => {
		render(
			<LabelWithHelp
				htmlFor="design_temperature_override"
				help={{ keyName: 'design_temperature_override.help' }}
			>
				Design Temperature Override (℉)
			</LabelWithHelp>,
		)
		const label = screen.getByText('Design Temperature Override (℉)')
		const button = screen.getByRole('button')
		expect(label.contains(button)).toBe(false)
		expect(button.parentElement).toBe(label.parentElement)
	})
})

describe('FieldErrors', () => {
	it('keeps an empty error container in the document so its live region can announce', () => {
		const { container } = render(<FieldErrors id="x-error" errors={[]} />)
		const region = container.firstElementChild as HTMLElement
		expect(region).toBeEmptyDOMElement()
		expect(region).toHaveAttribute('id', 'x-error')
		expect(region).toHaveAttribute('aria-live', 'polite')
	})

	it('drops the reserved slot, not the live region, when collapseWhenEmpty is set', () => {
		const { container } = render(
			<FieldErrors id="x-error" errors={[null, undefined]} collapseWhenEmpty />,
		)
		const region = container.firstElementChild as HTMLElement
		expect(region).toBeEmptyDOMElement()
		expect(region).toHaveAttribute('aria-live', 'polite')
		expect(region.getAttribute('class')).toBeNull()
	})

	it('renders the errors inside the live region', () => {
		render(<FieldErrors id="x-error" errors={['Required']} />)
		const region = document.getElementById('x-error')!
		expect(region).toHaveAttribute('aria-live', 'polite')
		expect(within(region).getByText('Required')).toBeInTheDocument()
	})
})

describe('Field', () => {
	const label = 'Design Temperature Override (℉)'
	const description = 'Leave blank or enter a value in the range -10 to 32'

	it('renders the help button beside, not inside, the label', () => {
		render(
			<Field
				labelProps={{ children: label }}
				inputProps={{ name: 'design_temperature_override' }}
				help={{ keyName: 'design_temperature_override.help' }}
			/>,
		)
		const labelEl = screen.getByText(label)
		expect(labelEl.contains(screen.getByRole('button'))).toBe(false)
		expect(screen.getByLabelText(label).tagName).toBe('INPUT')
	})

	it('renders the description after the input and links it via aria-describedby', () => {
		render(
			<Field
				labelProps={{ children: label }}
				inputProps={{ name: 'design_temperature_override' }}
				description={description}
			/>,
		)
		const input = screen.getByLabelText(label)
		const descriptionEl = screen.getByText(description)
		expect(
			input.compareDocumentPosition(descriptionEl) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy()
		// The error region is in aria-describedby from the first render, empty
		// and waiting, so the description is no longer the whole of the
		// accessible description: it is the part of it that has words.
		expect(input).toHaveAccessibleDescription(
			expect.stringContaining(description),
		)
	})

	it('keeps a caller-supplied aria-describedby alongside the description', () => {
		render(
			<Field
				labelProps={{ children: label }}
				inputProps={{ id: 'dto', 'aria-describedby': 'dto-error' }}
				errors={['Required']}
				description={description}
			/>,
		)
		expect(screen.getByLabelText(label)).toHaveAttribute(
			'aria-describedby',
			'dto-error dto-description',
		)
		expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
			`Required ${description}`,
		)
	})

	it('uses the caller-supplied aria-describedby instead of the error id', () => {
		render(
			<Field
				labelProps={{ children: label }}
				inputProps={{ id: 'dto', 'aria-describedby': 'custom-hint' }}
				errors={['Required']}
				description={description}
			/>,
		)
		expect(screen.getByLabelText(label)).toHaveAttribute(
			'aria-describedby',
			'custom-hint dto-description',
		)
	})

	it('omits the help button and the description when not passed, and still names the error region', () => {
		render(<Field labelProps={{ children: 'Name' }} inputProps={{}} />)
		expect(screen.queryByRole('button')).toBeNull()
		const describedBy = screen
			.getByLabelText('Name')
			.getAttribute('aria-describedby')
		expect(describedBy).toBeTruthy()
		expect(document.getElementById(describedBy!)).toHaveAttribute(
			'aria-live',
			'polite',
		)
	})

	it('keeps the error region in the document and collapses only its slot', () => {
		const { container, rerender } = render(
			<Field labelProps={{ children: 'Name' }} inputProps={{}} />,
		)
		const wrapper = container.firstElementChild!
		expect(wrapper.lastElementChild?.tagName).toBe('DIV')
		expect(wrapper.lastElementChild).toBeEmptyDOMElement()
		expect(wrapper.lastElementChild).toHaveAttribute('aria-live', 'polite')

		rerender(
			<Field
				labelProps={{ children: 'Name' }}
				inputProps={{}}
				collapseEmptyErrors
			/>,
		)
		expect(wrapper.lastElementChild?.tagName).toBe('DIV')
		expect(wrapper.lastElementChild).toBeEmptyDOMElement()
		expect(wrapper.lastElementChild).toHaveAttribute('aria-live', 'polite')
		expect(
			(wrapper.lastElementChild as HTMLElement).getAttribute('class'),
		).toBeNull()
	})
})
