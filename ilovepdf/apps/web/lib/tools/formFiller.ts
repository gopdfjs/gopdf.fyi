import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  findMissingRequiredFields,
  FormValidationError,
  initialValuesFromFields,
  listPdfFormFields,
  type FillPdfFormOptions,
  type FormFieldDescriptor,
  type FormFieldKind,
  type FormFieldValues,
  type FormWidgetRect,
} from "./helpers/formFillerHelpers";

export {
  findMissingRequiredFields,
  FormValidationError,
  initialValuesFromFields,
  listPdfFormFields,
  type FillPdfFormOptions,
  type FormFieldDescriptor,
  type FormFieldKind,
  type FormFieldValues,
  type FormWidgetRect,
};

export async function fillPdfForm(
  file: File,
  values: FormFieldValues,
  options: FillPdfFormOptions = {},
  fieldsForValidation?: FormFieldDescriptor[],
): Promise<Uint8Array> {
  const descriptors = fieldsForValidation ?? (await listPdfFormFields(await file.arrayBuffer()));
  const missing = findMissingRequiredFields(descriptors, values);
  if (missing.length > 0) {
    throw new FormValidationError(missing);
  }

  const engine = await getPdfEngine();
  return engine.fillPdfForm(
    await fileToBytes(file),
    values,
    options,
    descriptors.map((f) => ({
      name: f.name,
      required: f.required,
      kind: f.kind,
      value: f.value,
    })),
  );
}
