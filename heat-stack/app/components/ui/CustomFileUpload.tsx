import { useRef, useState } from 'react'
import { HelpButton } from './HelpButton'

export function CustomFileUpload({ name }: { name: string }) {
	const [fileName, setFileName] = useState('No file chosen')
	const fileInputRef = useRef<HTMLInputElement>(null)

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		setFileName(file?.name || 'No file chosen')
	}

	return (
		<div>
			<div className="flex items-center gap-2">
				{/* Visually hidden file input */}
				<input
					data-testid="upload-billing"
					ref={fileInputRef}
					type="file"
					accept=".xml,.csv,application/xml,text/xml,text/csv,application/csv,application/x-csv,text/comma-separated-values,text/x-comma-separated-values"
					name={name}
					onChange={handleFileChange}
					className="hidden"
				/>

				{/* Custom label to trigger the file input */}
				<button
					type="button"
					className="rounded border bg-gray-100 px-2 py-1 text-sm hover:bg-gray-200"
					onClick={() => fileInputRef.current?.click()}
					aria-label="Upload your energy billing company's bill."
				>
					Choose File
				</button>

				{/* Display filename */}
				<span className="text-sm">{fileName}</span>
				<a
					className="ml-3 inline-flex items-center gap-1 rounded-md border border-transparent bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
					href="https://heatsmartalliance.org/wp-content/uploads/2026/07/HEAT-demo-gas-usage.csv"
				>
					Get demo CSV file
				</a>
				{/* Help icon immediately after filename */}
				<HelpButton keyName="download.help" />
			</div>

			<div className="mb-6 mt-1 text-sm text-gray-600">
				The file must be a CSV.
				<br />
				<strong>Using National Grid?</strong> Follow{" "}
				<a
					href="https://heatsmartalliance.org/wp-content/uploads/2026/05/How-to-Download-NatGrid-gas-data.pdf"
					target="_blank"
					rel="noopener noreferrer"
					className="text-blue-600 underline hover:text-blue-800"
				>
					these instructions
				</a>{" "}
				to fill out the{" "}
				<a
					href="https://heatsmartalliance.org/download/gas-usage-template-start-and-end-dates-xlsx-for-heat/?wpdmdl=4738&masterkey=Oquu55SMvv5_7pwEuY1s-YBPQZEhgiBcrLJrmScvFZV7RAW1nOgCq5g97VJ4elz5v-4YMOGk2NcTYDBrLTj_pxl-4blqwCIVvE-HN1j7HTno"
					className="text-blue-600 underline hover:text-blue-800"
				>
					template
				</a>
				, then save it as a CSV.
			</div>
		</div>
	)
}
