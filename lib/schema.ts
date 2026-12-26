export type Schema = Record<string, unknown>;

// The model must return every field and nothing else
export const objectSchema = (properties: Schema): Schema => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
