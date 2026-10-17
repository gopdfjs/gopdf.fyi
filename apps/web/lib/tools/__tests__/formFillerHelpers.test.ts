import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import {
  findMissingRequiredFields,
  FormValidationError,
  initialValuesFromFields,
  listPdfFormFields,
  type FormFieldDescriptor,
} from "../helpers/formFillerHelpers";

describe("formFillerHelpers", () => {
  describe("findMissingRequiredFields", () => {
    it("identifies missing required fields", () => {
      const descriptors: FormFieldDescriptor[] = [
        {
          name: "firstName",
          kind: "text",
          value: "",
          options: [],
          readOnly: false,
          required: true,
          multiline: false,
          widgets: [],
        },
        {
          name: "agreeTerms",
          kind: "checkbox",
          value: false,
          options: [],
          readOnly: false,
          required: true,
          multiline: false,
          widgets: [],
        },
        {
          name: "notes",
          kind: "text",
          value: "",
          options: [],
          readOnly: false,
          required: false,
          multiline: false,
          widgets: [],
        },
        {
          name: "systemId",
          kind: "text",
          value: "",
          options: [],
          readOnly: true,
          required: true,
          multiline: false,
          widgets: [],
        },
      ];

      const missingInitial = findMissingRequiredFields(descriptors, {
        firstName: "",
        agreeTerms: false,
        notes: "",
        systemId: "",
      });
      expect(missingInitial).toEqual(["firstName", "agreeTerms"]);

      const missingFilled = findMissingRequiredFields(descriptors, {
        firstName: "Alice",
        agreeTerms: true,
        notes: "",
        systemId: "",
      });
      expect(missingFilled).toEqual([]);
    });
  });

  describe("initialValuesFromFields", () => {
    it("extracts initial values mapping correctly", () => {
      const descriptors: FormFieldDescriptor[] = [
        {
          name: "title",
          kind: "text",
          value: "Engineer",
          options: [],
          readOnly: false,
          required: false,
          multiline: false,
          widgets: [],
        },
        {
          name: "subscribed",
          kind: "checkbox",
          value: true,
          options: [],
          readOnly: false,
          required: false,
          multiline: false,
          widgets: [],
        },
      ];

      expect(initialValuesFromFields(descriptors)).toEqual({
        title: "Engineer",
        subscribed: true,
      });
    });
  });

  describe("FormValidationError", () => {
    it("stores missing fields and formats message", () => {
      const err = new FormValidationError(["field1", "field2"]);
      expect(err.name).toBe("FormValidationError");
      expect(err.missingFields).toEqual(["field1", "field2"]);
      expect(err.message).toContain("field1, field2");
    });
  });

  describe("listPdfFormFields", () => {
    it("parses fields and descriptors from AcroForm PDF", async () => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([500, 500]);
      const form = doc.getForm();

      const textField = form.createTextField("name");
      textField.setText("Jane Doe");
      textField.addToPage(page, { x: 50, y: 400, width: 200, height: 25 });

      const checkField = form.createCheckBox("subscribe");
      checkField.check();
      checkField.addToPage(page, { x: 50, y: 350, width: 20, height: 20 });

      const dropdownField = form.createDropdown("country");
      dropdownField.setOptions(["US", "CA", "UK"]);
      dropdownField.select("CA");
      dropdownField.addToPage(page, { x: 50, y: 300, width: 100, height: 25 });

      const pdfBytes = await doc.save();
      const descriptors = await listPdfFormFields(pdfBytes);

      expect(descriptors.length).toBe(3);

      const nameDesc = descriptors.find((f) => f.name === "name");
      expect(nameDesc).toBeDefined();
      expect(nameDesc?.kind).toBe("text");
      expect(nameDesc?.value).toBe("Jane Doe");
      expect(nameDesc?.widgets.length).toBe(1);

      const subDesc = descriptors.find((f) => f.name === "subscribe");
      expect(subDesc).toBeDefined();
      expect(subDesc?.kind).toBe("checkbox");
      expect(subDesc?.value).toBe(true);

      const countryDesc = descriptors.find((f) => f.name === "country");
      expect(countryDesc).toBeDefined();
      expect(countryDesc?.kind).toBe("dropdown");
      expect(countryDesc?.value).toBe("CA");
      expect(countryDesc?.options).toEqual(["US", "CA", "UK"]);
    });
  });
});
