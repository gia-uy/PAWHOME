import { AppError } from "../utils/appError.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordError(password) {
  return typeof password !== "string" || Buffer.byteLength(password, "utf8") < 8 || Buffer.byteLength(password, "utf8") > 72 || !/\p{L}/u.test(password) || !/[0-9]/.test(password);
}

export function validateRegister(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", [{ field: "body", message: "Dữ liệu gửi lên chưa hợp lệ." }]);
  }

  for (const field of Object.keys(input)) {
    if (!["name", "email", "password", "confirmPassword"].includes(field)) {
      errors.push({ field, message: "Trường này không được phép gửi." });
    }
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 80) errors.push({ field: "name", message: "Họ và tên phải dài từ 2 đến 80 ký tự." });

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !emailPattern.test(email)) errors.push({ field: "email", message: "Vui lòng nhập email hợp lệ (tối đa 254 ký tự)." });

  const password = input.password;
  if (passwordError(password)) {
    errors.push({ field: "password", message: "Mật khẩu phải dài 8–72 byte UTF-8, có chữ và số." });
  }
  if (typeof input.confirmPassword !== "string" || !input.confirmPassword) {
    errors.push({ field: "confirmPassword", message: "Vui lòng xác nhận mật khẩu." });
  } else if (input.confirmPassword !== password) {
    errors.push({ field: "confirmPassword", message: "Mật khẩu xác nhận chưa khớp." });
  }

  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", errors);
  return { name, email, password };
}

export function validateVerificationToken(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 1 || typeof input.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(input.token)) {
    throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  }
  return input.token;
}

export function validateResendVerification(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 1 || typeof input.email !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", [{ field: "email", message: "Vui lòng nhập email hợp lệ." }]);
  }
  const email = input.email.trim().toLowerCase();
  if (!email || email.length > 254 || !emailPattern.test(email)) {
    throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", [{ field: "email", message: "Vui lòng nhập email hợp lệ (tối đa 254 ký tự)." }]);
  }
  return email;
}

export function validateLogin(input) {
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = input?.password;
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some((key) => !["email", "password"].includes(key)) ||
      !email || email.length > 254 || !emailPattern.test(email) || typeof password !== "string" || !password) {
    throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin đăng nhập.");
  }
  return { email, password };
}

export function validateResetPassword(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.");
  for (const field of Object.keys(input)) {
    if (!["token", "password", "confirmPassword"].includes(field)) errors.push({ field, message: "Trường này không được phép gửi." });
  }
  if (typeof input.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(input.token)) throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  if (passwordError(input.password)) errors.push({ field: "password", message: "Mật khẩu phải dài 8–72 byte UTF-8, có chữ và số." });
  if (input.confirmPassword !== input.password || typeof input.confirmPassword !== "string") errors.push({ field: "confirmPassword", message: "Mật khẩu xác nhận chưa khớp." });
  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", errors);
  return { token: input.token, password: input.password };
}

export function validateChangePassword(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.");
  for (const field of Object.keys(input)) {
    if (!["currentPassword", "newPassword", "confirmPassword"].includes(field)) errors.push({ field, message: "Trường này không được phép gửi." });
  }
  if (typeof input.currentPassword !== "string" || !input.currentPassword) errors.push({ field: "currentPassword", message: "Vui lòng nhập mật khẩu hiện tại." });
  if (passwordError(input.newPassword)) errors.push({ field: "newPassword", message: "Mật khẩu phải dài 8–72 byte UTF-8, có chữ và số." });
  if (typeof input.confirmPassword !== "string" || input.confirmPassword !== input.newPassword) errors.push({ field: "confirmPassword", message: "Mật khẩu xác nhận chưa khớp." });
  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", errors);
  return { currentPassword: input.currentPassword, newPassword: input.newPassword };
}
