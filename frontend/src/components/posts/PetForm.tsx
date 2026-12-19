"use client";

import type { ReactNode } from "react";
import { Cat, Dog, Rabbit } from "lucide-react";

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

const typeCardConfig = {
  lost: {
    title: "Tìm thú cưng thất lạc",
    description: "Bé nhà bạn bị lạc",
    icon: Cat,
    selectedClass: "border-danger bg-secondary-soft",
    iconClass: "text-danger",
    hint: "Khu vực và ngày thất lạc",
    hintClass: "bg-secondary-soft text-danger",
  },
  found: {
    title: "Tìm chủ cho thú cưng",
    description: "Bạn nhặt được bé đi lạc",
    icon: Dog,
    selectedClass: "border-primary bg-primary-soft",
    iconClass: "text-primary-dark",
    hint: "Khu vực và ngày tìm thấy",
    hintClass: "bg-primary-soft text-primary-dark",
  },
  adoption: {
    title: "Tìm người nhận nuôi",
    description: "Bé cần một mái nhà mới",
    icon: Rabbit,
    selectedClass: "border-success bg-success-soft",
    iconClass: "text-success",
    hint: "Tình trạng sức khỏe và điều kiện nhận nuôi (tùy chọn)",
    hintClass: "bg-success-soft text-success",
  },
};

const speciesOptions = POST_SPECIES.map((value) => ({
  value,
  label: speciesLabels[value],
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

  const title = useWatch({
    control,
    name: "title",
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
        {/* 1. Loại bài đăng */}
        <section className="space-y-4">
          <h2 className="font-heading text-xl font-bold text-text">
            {mode === "create"
            ? "1. Bạn muốn đăng bài gì?"
            : "1. Loại bài đăng"}

            {mode === "create" && (
            <span className="ml-1 text-danger">*</span>
          ) }
          </h2>

          {mode === "create" ? (
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                  <div
                    role="radiogroup"
                    aria-label="Loại bài đăng"
                    aria-invalid={Boolean(errors.type)}
                    className="grid gap-4 lg:grid-cols-3"
                  >
                    {POST_TYPES.map((value, index) => {
                      const config = typeCardConfig[value];
                      const Icon = config.icon;
                      const selected = field.value === value;

                      return (
                        <label
                          key={value}
                          className={`flex min-w-0 cursor-pointer items-center gap-3
                            rounded-card border-2 p-4 transition-colors sm:p-5
                            ${selected
                              ? config.selectedClass
                              : "border-border bg-card hover:border-primary"
                            }`}
                        >
                          <span
                            className={`flex size-12 shrink-0 items-center justify-center
                              rounded-full bg-card ${config.iconClass}`}
                          >
                            <Icon size={28} aria-hidden="true" />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block font-heading text-base font-bold text-text">
                              {config.title}
                            </span>
                            <span className="mt-1 block text-xs text-text-muted">
                              {config.description}
                            </span>
                          </span>

                          <input
                            ref={index === 0 ? field.ref : undefined}
                            type="radio"
                            name={field.name}
                            value={value}
                            checked={selected}
                            onBlur={field.onBlur}
                            className="size-4 shrink-0 accent-primary"
                            onChange={() => {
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
                        </label>
                      );
                    })}
                  </div>

                  {errors.type?.message && (
                    <p role="alert" className="text-xs text-danger">
                      {errors.type.message}
                    </p>
                  )}
                </div>
              )}
            />
          ) : (
            <div className="flex flex-wrap items-center gap-3">
  <input type="hidden" {...register("type")} />

  <span
    className={`rounded-full border px-4 py-2
      text-sm font-bold
      ${typeCardConfig[type].selectedClass}
      ${typeCardConfig[type].iconClass}`}
  >
    {typeLabels[type]}
  </span>

  <p className="text-sm text-text-muted">
    Không thể thay đổi loại bài sau khi đăng.
  </p>
</div>
          )}
        </section>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {/* 2. Thông tin thú cưng */}
          <section
            className="min-w-0 space-y-5 rounded-card border border-border bg-card p-5 sm:p-6"
          >
            <h2 className="font-heading text-xl font-bold text-text">
              2. Thông tin thú cưng
            </h2>

            <div className="space-y-1.5">
              <Input
                {...register("title")}
                label="Tiêu đề bài đăng"
                placeholder="Nhập tiêu đề bài đăng"
                required
                maxLength={100}
                error={errors.title?.message}
              />
              <p className="text-xs text-text-muted">
                {(title ?? "").length}/100 ký tự
              </p>
            </div>

            <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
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

              <Input
                {...register("breed")}
                label="Giống"
                placeholder="Ví dụ: Mèo ta"
                maxLength={80}
                error={errors.breed?.message}
              />

              {species === "other" && (
                <div className="sm:col-span-2 xl:col-span-3">
                  <Input
                    {...register("customSpecies")}
                    label="Tên loài khác"
                    required
                    maxLength={80}
                    error={errors.customSpecies?.message}
                  />
                </div>
              )}

              <div className="min-w-0 space-y-1.5 sm:col-span-2 xl:col-span-2">
                <p className="text-sm font-semibold text-text">
                  Giới tính <span className="text-danger">*</span>
                </p>
                <div
                  role="radiogroup"
                  aria-label="Giới tính"
                  aria-invalid={Boolean(errors.gender)}
                  className="grid grid-cols-3 gap-1 rounded-input border border-border p-1"
                >
                  {POST_GENDERS.map((value) => (
                    <label key={value} className="min-w-0 cursor-pointer">
                      <input
                        {...register("gender")}
                        type="radio"
                        value={value}
                        className="peer sr-only"
                      />
                      <span
                        className="flex min-h-10 items-center justify-center
                          rounded-lg px-1 py-2 text-center text-sm text-text-muted
                          transition-colors peer-checked:bg-primary-soft
                          peer-checked:font-bold peer-checked:text-primary-dark
                          peer-focus-visible:outline-2 peer-focus-visible:outline-primary
                          peer-disabled:cursor-not-allowed peer-disabled:opacity-60"
                      >
                        {value === "unknown" ? "Chưa rõ" : genderLabels[value]}
                      </span>
                    </label>
                  ))}
                </div>

                {errors.gender?.message && (
                  <p role="alert" className="text-xs text-danger">
                    {errors.gender.message}
                  </p>
                )}
              </div>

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
                    Màu lông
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
              rows={3}
              maxLength={500}
              error={errors.characteristics?.message}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                name="city"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Tỉnh/ thành phố"
                    placeholder="Chọn tỉnh/ thành phố"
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
                    label="Xã/ phường"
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

            <Textarea
              {...register("description")}
              label="Mô tả chi tiết"
              placeholder="Hoàn cảnh, tính cách hoặc khu vực tìm thấy thú cưng..."
              required
              rows={5}
              maxLength={2000}
              error={errors.description?.message}
            />

          </section>

          {/* 3. Hình ảnh và nút thao tác */}
          <aside className="min-w-0 space-y-5">
            <section className="space-y-4 rounded-card border border-border bg-card p-5 sm:p-6">
              <h2 className="font-heading text-xl font-bold text-text">
                3. Hình ảnh thú cưng <span className="text-danger">*</span>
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
                          border-primary/40 bg-primary-soft p-6 text-center"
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

            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-danger
                  bg-card p-4 text-sm text-danger"
              >
                {submitError}
              </p>
            )}

            <div
              className="grid grid-cols-2 gap-3"
            >
              <Button
                type="button"
                className="w-full"
                variant="outline"
                disabled={isSubmitting}
                onClick={onCancel}
              >
                Hủy
              </Button>

              <Button
                type="submit"
                className="w-full"
                isLoading={isSubmitting}
              >
                {mode === "create"
                  ? "Đăng bài"
                  : "Lưu thay đổi"}
              </Button>
            </div>

          </aside>
        </div>
      </fieldset>
    </form>
  );
}
