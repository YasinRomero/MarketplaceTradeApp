export type FieldErrors = Record<string, string | undefined>;

export function getFieldErrors(fieldErrors: Record<string, string[] | undefined>): FieldErrors {
	const errors: FieldErrors = {};
	for (const field in fieldErrors) errors[field] = fieldErrors[field]?.[0];
	return errors;
}
