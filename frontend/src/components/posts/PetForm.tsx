"use client";

import type { ReactNode } from "react";

import type { ApiFailure } from "@/types/post";

import {
  Controller,
  useForm,
  useWatch,
} from "react-hook-form";

import {
  Input,
  Select,
  Textarea,
  Button,
} from "@/components/ui";

import {
  provinces,
  getWards,
} from "@/lib/locations";

import {
  POST_TYPES,
  POST_SPECIES,
  POST_GENDERS,
  POST_COLORS,
  defaultPetFormValues,
  type PetFormValues,
} from "@/lib/post-form.schema";

import {
  petFormResolver,
} from "@/lib/post-form.resolver";

// Nhãn hiển thị tiếng Việt

const typeLabels = {
  lost: "Thất lạc",
  found: "Tìm chủ",
  adoption: "Nhận nuôi",
};

const speciesLabels = {
  dog: "Chó",
  cat: "Mèo",
  bird: "Chim",
  rabbit: "Thỏ",
  hamster: "Hamster",
  other: "Khác",
};

const genderLabels = {
  male: "Đực",
  female: "Cái",
  unknown: "Chưa xác định",
};

const colorLabels = {
  white: "Trắng",
  black: "Đen",
  yellow: "Vàng",
  brown: "Nâu",
  gray: "Xám",
  orange: "Cam",
  cream: "Kem",
  other: "Khác",
};

const typeOptions = POST_TYPES.map((value) => ({
  value,
  label: typeLabels[value],
}));

const speciesOptions = POST_SPECIES.map((value) => ({
  value,
  label: speciesLabels[value],
}));

const genderOptions = POST_GENDERS.map((value) => ({
  value,
  label: genderLabels[value],
}));

const provinceOptions = provinces.map((province) => ({
  value: province.code,
  label: province.name,
}));

// Điểm tích hợp quản lý ảnh của TV1-07

export interface PetFormImagesProps {
  imageIds: string[];
  onChange: (imageIds: string[]) => void;
  disabled: boolean;
  error?: string;
}

interface PetFormProps {
  mode: "create" | "edit";

  initialValues?: PetFormValues;

  onSubmit: (
  values: PetFormValues
) => void | ApiFailure | Promise<void | ApiFailure>;

  onCancel: () => void;

  submitError?: string;

  renderImages?: (
    props: PetFormImagesProps
  ) => ReactNode;
}

// Form dùng chung

export default function PetForm({
  mode,
  initialValues,
  onSubmit,
  onCancel,
  submitError,
  renderImages,
}: PetFormProps) {
  const {
  register,
  control,
  handleSubmit,
  setValue,
  setError,
  clearErrors,
  formState: {
    errors,
    isSubmitting,
  },
} = useForm<PetFormValues>({
    defaultValues:
      initialValues ?? defaultPetFormValues,

    resolver: petFormResolver,

    mode: "onSubmit",

    shouldUnregister: false,
  });

  const type = useWatch({
    control,
    name: "type",
  });

  const species = useWatch({
    control,
    name: "species",
  });

  const city = useWatch({
    control,
    name: "city",
  });

  const isAdoption = type === "adoption";

  const wardOptions = getWards(city).map((ward) => ({
    value: ward.code,
    label: ward.name,
  }));

  async function submitForm(values: PetFormValues) {
  const result = await onSubmit(values);

  if (result?.success === false) {
    for (const error of result.errors ?? []) {
      if (
        Object.hasOwn(
          defaultPetFormValues,
          error.field
        )
      ) {
        setError(
          error.field as keyof PetFormValues,
          {
            type: "server",
            message: error.message,
          }
        );
      }
    }
  }
}

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submitForm)}
      className="space-y-6"
    >
      <fieldset
        disabled={isSubmitting}
        className="min-w-0 space-y-6"
      >
        {/* Thông tin bài đăng */}

        <section
          className="space-y-5 rounded-2xl border
            border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-xl font-bold text-text">
            Thông tin bài đăng
          </h2>

          {mode === "create" ? (
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Loại bài đăng"
                  required
                  options={typeOptions}
                  error={errors.type?.message}
                  onChange={(event) => {
                    const value = event.target.value;

                    field.onChange(value);

                    if (value === "adoption") {
                      setValue("eventDate", "", {
                        shouldDirty: true,
                      });

                      clearErrors("eventDate");
                    } else {
                      setValue("adoptionCondition", "", {
                        shouldDirty: true,
                      });

                      clearErrors("adoptionCondition");
                    }
                  }}
                />
              )}
            />
          ) : (
            <>
              <input
                type="hidden"
                {...register("type")}
              />

              <Input
                label="Loại bài đăng"
                value={typeLabels[type]}
                readOnly
              />

              <p className="text-xs text-text-muted">
                Không thể thay đổi loại bài sau khi đăng.
              </p>
            </>
          )}

          <Input
            {...register("title")}
            label="Tiêu đề bài đăng"
            placeholder="Nhập tiêu đề bài đăng"
            required
            maxLength={100}
            error={errors.title?.message}
          />

          <Textarea
            {...register("description")}
            label="Mô tả"
            placeholder="Mô tả chi tiết về thú cưng..."
            required
            rows={5}
            maxLength={2000}
            error={errors.description?.message}
          />
        </section>

        {/* Thông tin thú cưng */}

        <section
          className="space-y-5 rounded-2xl border
            border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-xl font-bold text-text">
            Thông tin thú cưng
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              {...register("petName")}
              label="Tên thú cưng"
              placeholder="Ví dụ: Mướp"
              maxLength={80}
              error={errors.petName?.message}
            />

            <Controller
              name="species"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Loài"
                  options={speciesOptions}
                  required
                  error={errors.species?.message}
                  onChange={(event) => {
                    const value = event.target.value;

                    field.onChange(value);

                    if (value !== "other") {
                      setValue("customSpecies", "", {
                        shouldDirty: true,
                      });

                      clearErrors("customSpecies");
                    }
                  }}
                />
              )}
            />

            {species === "other" && (
              <Input
                {...register("customSpecies")}
                label="Tên loài khác"
                required
                maxLength={80}
                error={errors.customSpecies?.message}
              />
            )}

            <Input
              {...register("breed")}
              label="Giống"
              placeholder="Ví dụ: Mèo ta"
              maxLength={80}
              error={errors.breed?.message}
            />

            <Select
              {...register("gender")}
              label="Giới tính"
              options={genderOptions}
              required
              error={errors.gender?.message}
            />

            <Input
              {...register("ageMonths")}
              label="Tuổi (tháng)"
              type="number"
              min={0}
              step={1}
              placeholder="Ví dụ: 12"
              error={errors.ageMonths?.message}
            />
          </div>

          {/* Chọn nhiều màu */}

          <Controller
            name="colors"
            control={control}
            render={({ field }) => (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-text">
                  Màu sắc
                  <span className="ml-1 text-danger">
                    *
                  </span>
                </p>

                <div className="flex flex-wrap gap-3">
                  {POST_COLORS.map((color) => {
                    const checked =
                      field.value.includes(color);

                    return (
                      <label
                        key={color}
                        className={`
                          flex cursor-pointer items-center
                          gap-2 rounded-full border
                          px-4 py-2 text-sm
                          ${
                            checked
                              ? "border-primary bg-primary-soft text-primary"
                              : "border-border text-text"
                          }
                        `}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          className="accent-primary"
                          onChange={(event) => {
                            if (event.target.checked) {
                              field.onChange([
                                ...field.value,
                                color,
                              ]);
                            } else {
                              field.onChange(
                                field.value.filter(
                                  (item) => item !== color
                                )
                              );
                            }
                          }}
                        />

                        {colorLabels[color]}
                      </label>
                    );
                  })}
                </div>

                {errors.colors?.message && (
                  <p
                    role="alert"
                    className="text-xs text-danger"
                  >
                    {errors.colors.message}
                  </p>
                )}
              </div>
            )}
          />

          <Textarea
            {...register("characteristics")}
            label="Đặc điểm nhận dạng"
            placeholder="Màu lông, vòng cổ, dấu hiệu đặc biệt..."
            required={!isAdoption}
            maxLength={500}
            error={errors.characteristics?.message}
          />
        </section>

        {/* Khu vực */}

        <section
          className="space-y-5 rounded-2xl border
            border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-xl font-bold text-text">
            Khu vực
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Controller
              name="city"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Tỉnh/thành phố"
                  placeholder="Chọn tỉnh/thành phố"
                  options={provinceOptions}
                  required
                  error={errors.city?.message}
                  onChange={(event) => {
                    field.onChange(event.target.value);

                    setValue("area", "", {
                      shouldDirty: true,
                    });

                    clearErrors("area");
                  }}
                />
              )}
            />

            <Controller
              name="area"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Xã/phường/đặc khu"
                  placeholder={
                    city
                      ? "Chọn khu vực"
                      : "Chọn tỉnh/thành phố trước"
                  }
                  options={wardOptions}
                  disabled={!city}
                  required
                  error={errors.area?.message}
                />
              )}
            />
          </div>

          {!isAdoption && (
            <Input
              {...register("eventDate")}
              label={
                type === "lost"
                  ? "Ngày thất lạc"
                  : "Ngày tìm thấy"
              }
              type="date"
              required
              error={errors.eventDate?.message}
            />
          )}
        </section>

        {/* Sức khỏe và nhận nuôi */}

        <section
          className="space-y-5 rounded-2xl border
            border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-xl font-bold text-text">
            {isAdoption
              ? "Thông tin nhận nuôi"
              : "Tình trạng sức khỏe"}
          </h2>

          <Textarea
            {...register("healthCondition")}
            label="Tình trạng sức khỏe"
            placeholder="Mô tả tình trạng sức khỏe..."
            required={isAdoption}
            maxLength={500}
            error={errors.healthCondition?.message}
          />

          {isAdoption && (
            <Textarea
              {...register("adoptionCondition")}
              label="Điều kiện nhận nuôi"
              placeholder="Các điều kiện dành cho người nhận nuôi..."
              maxLength={500}
              error={errors.adoptionCondition?.message}
            />
          )}
        </section>

        {/* Hình ảnh */}

        <section
          className="space-y-4 rounded-2xl border
            border-border bg-card p-5 sm:p-6"
        >
          <h2 className="text-xl font-bold text-text">
            Hình ảnh thú cưng
          </h2>

          <p className="text-sm text-text-muted">
            Sử dụng từ 1 đến 5 hình ảnh.
          </p>

          <Controller
            name="imageIds"
            control={control}
            render={({ field }) => (
              <>
                {renderImages ? (
                  renderImages({
                    imageIds: field.value,
                    onChange: field.onChange,
                    disabled: isSubmitting,
                    error: errors.imageIds?.message,
                  })
                ) : (
                  <div
                    className="rounded-xl border border-dashed
                      border-border p-6 text-center"
                  >
                    <p className="text-sm text-text">
                      Đã chọn {field.value.length}/5 ảnh.
                    </p>

                    <p className="mt-2 text-xs text-text-muted">
                      Chức năng tải ảnh chưa được tích hợp.
                    </p>
                  </div>
                )}

                {!renderImages && errors.imageIds?.message && (
                  <p
                    role="alert"
                    className="text-xs text-danger"
                  >
                    {errors.imageIds.message}
                  </p>
                )}
              </>
            )}
          />
        </section>
      </fieldset>

      {submitError && (
        <p
          role="alert"
          className="rounded-xl border border-danger
            bg-card p-4 text-sm text-danger"
        >
          {submitError}
        </p>
      )}

      {/* Nút thao tác */}

      <div
        className="flex flex-wrap justify-end gap-3"
      >
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Hủy
        </Button>

        <Button
          type="submit"
          isLoading={isSubmitting}
        >
          {mode === "create"
            ? "Đăng bài"
            : "Lưu thay đổi"}
        </Button>
      </div>
    </form>
  );
}