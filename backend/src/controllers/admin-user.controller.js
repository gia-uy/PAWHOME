import { deleteAdminUser, listAdminUsers, setAdminUserLock } from "../services/admin-user.service.js";
import { success } from "../utils/response.js";

export async function listUsers(req, res) { return success(res, await listAdminUsers(req.query)); }
export async function lockUser(req, res) { return success(res, await setAdminUserLock(req.user.id, req.params.id, req.body)); }
export async function deleteUser(req, res) { return success(res, await deleteAdminUser(req.user.id, req.params.id)); }
