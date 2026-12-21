import { success } from "../utils/response.js";

export function createConversationController(service) {
  const run = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);
  return {
    open: run(async (req, res) => success(res, await service.open(req.body?.postId, req.user.id))),
    list: run(async (req, res) => success(res, await service.list(req.user.id, req.query.page === undefined ? 1 : Number(req.query.page), req.query.limit === undefined ? 20 : Number(req.query.limit)))),
    detail: run(async (req, res) => success(res, await service.detail(req.params.id, req.user.id))),
    history: run(async (req, res) => success(res, await service.history(req.params.id, req.user.id, req.query.beforeId, req.query.limit === undefined ? 30 : Number(req.query.limit)))),
    send: run(async (req, res) => success(res, await service.send(req.params.id, req.user.id, req.body))),
    read: run(async (req, res) => success(res, await service.markRead(req.params.id, req.user.id, req.body?.lastReadMessageId))),
    unread: run(async (req, res) => success(res, { unreadCount: await service.unreadCount(req.user.id) })),
  };
}
