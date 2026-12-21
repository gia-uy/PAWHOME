export function success(res, data, message = "Thành công", status = 200) {
  return res.status(status).json({ success: true, data, message });
}
