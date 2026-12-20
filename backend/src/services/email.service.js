import { readFile } from "node:fs/promises";
import { AppError } from "../utils/appError.js";

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&#39;" })[character]);
}

function emailConfig() {
  const { GMAIL_CLIENT_ID: clientId, GMAIL_CLIENT_SECRET: clientSecret, GMAIL_REFRESH_TOKEN: refreshToken,
    EMAIL_FROM: from, EMAIL_FROM_NAME: fromName, FRONTEND_URL: frontendUrl } = process.env;
  if (!clientId || !clientSecret || !refreshToken || !from || !frontendUrl) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Dịch vụ email chưa được cấu hình.");
  }
  let origin;
  try { origin = new URL(frontendUrl).origin; }
  catch { throw new AppError(503, "SERVICE_UNAVAILABLE", "Địa chỉ website chưa được cấu hình hợp lệ."); }
  return { clientId, clientSecret, refreshToken, from, fromName: fromName || "PawHome", origin };
}

export function assertEmailConfigured() {
  return emailConfig();
}

function mimeWord(value) {
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function address(email, name) {
  if (/[^\x21-\x7e]|[<>\r\n]/.test(email)) throw new AppError(503, "SERVICE_UNAVAILABLE", "Địa chỉ email không hợp lệ.");
  return `${mimeWord(name)} <${email}>`;
}

function rawMessage({ from, fromName, email, name, subject, htmlContent }) {
  const lines = [
    `From: ${address(from, fromName)}`,
    `To: ${address(email, name)}`,
    `Subject: ${mimeWord(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(htmlContent, "utf8").toString("base64").match(/.{1,76}/g)?.join("\r\n") || "",
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

async function request(url, options, stage) {
  let response;
  try { response = await fetch(url, { ...options, signal: AbortSignal.timeout(10000) }); }
  catch {
    console.error("Gmail email request failed:", { stage, reason: "network_or_timeout" });
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Chưa thể gửi email. Vui lòng thử lại sau.");
  }
  if (!response.ok) {
    console.error("Gmail email request failed:", { stage, status: response.status });
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Chưa thể gửi email. Vui lòng thử lại sau.");
  }
  return response;
}

async function sendEmail({ clientId, clientSecret, refreshToken, from, fromName, email, name, subject, htmlContent }) {
  const tokenResponse = await request("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
  }, "token");
  let accessToken;
  try { accessToken = (await tokenResponse.json()).access_token; } catch { /* Handled below. */ }
  if (typeof accessToken !== "string" || !accessToken) {
    console.error("Gmail email request failed:", { stage: "token", reason: "invalid_response" });
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Chưa thể gửi email. Vui lòng thử lại sau.");
  }
  await request("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: rawMessage({ from, fromName, email, name, subject, htmlContent }) }),
  }, "send");
}

export async function sendVerificationEmail({ name, email, token }) {
  const config = emailConfig();
  const verifyUrl = new URL("/verify-email", config.origin);
  verifyUrl.searchParams.set("token", token);
  const logoUrl = new URL("/images/logo/logo-white.png", config.origin).toString();
  const template = await readFile(new URL("../templates/email/verify-email.html", import.meta.url), "utf8");
  const htmlContent = template
    .replaceAll("{{name}}", escapeHtml(name))
    .replaceAll("{{verifyUrl}}", escapeHtml(verifyUrl.toString()))
    .replaceAll("{{logoUrl}}", escapeHtml(logoUrl));
  await sendEmail({ ...config, email, name, subject: "Xác minh tài khoản PawHome", htmlContent });
}

export async function sendPasswordResetEmail({ name, email, token }) {
  const config = emailConfig();
  const resetUrl = new URL("/reset-password", config.origin);
  resetUrl.searchParams.set("token", token);
  const htmlContent = `<p>Xin chào ${escapeHtml(name)},</p><p>Bạn đã yêu cầu đặt lại mật khẩu PawHome.</p><p><a href="${escapeHtml(resetUrl.toString())}">Đặt lại mật khẩu</a></p><p>Liên kết có hiệu lực 15 phút và chỉ dùng một lần. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`;
  await sendEmail({ ...config, email, name, subject: "Đặt lại mật khẩu PawHome", htmlContent });
}
