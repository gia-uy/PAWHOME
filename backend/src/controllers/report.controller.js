import { success } from "../utils/response.js";

export function createReportController(service) {
  const run = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);
  return {
    create: run(async (req, res) => success(res, await service.create(req.user.id, req.body), "Đã ghi nhận báo cáo.", 201)),
    mine: run(async (req, res) => success(res, await service.mine(req.user.id, req.query.page === undefined ? 1 : Number(req.query.page), req.query.limit === undefined ? 12 : Number(req.query.limit)))),
  };
}
