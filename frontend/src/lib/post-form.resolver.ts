import type {
  FieldErrors,
  Resolver,
} from "react-hook-form";

import {
  petFormSchema,
  defaultPetFormValues,
  type PetFormValues,
} from "@/lib/post-form.schema";

export const petFormResolver: Resolver<PetFormValues> =
  async (values) => {
    const result = petFormSchema.safeParse(values);

    if (result.success) {
      return {
        values: result.data,
        errors: {},
      };
    }

    const errors: FieldErrors<PetFormValues> = {};

    for (const issue of result.error.issues) {
      const field = issue.path[0];

      if (
        typeof field === "string" &&
        Object.hasOwn(defaultPetFormValues, field) &&
        !Object.hasOwn(errors, field)
      ) {
        Object.assign(errors, {
          [field]: {
            type: "validation",
            message: issue.message,
          },
        });
      }
    }

    return {
      values: {},
      errors,
    };
  };