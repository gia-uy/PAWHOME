import { success } from "../utils/response.js";

export function createAdminReportController(service) {
  return {
    list: async (req, res) => success(res, await service.list(req.query)),
    detail: async (req, res) => success(res, await service.detail(req.params.id)),
    resolve: async (req, res) => success(res, await service.resolve(req.params.id, req.user.id, req.body)),
    remove: async (req, res) => success(res, await service.remove(req.params.id)),
  };
}
