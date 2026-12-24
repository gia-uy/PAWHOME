import mongoose from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { Report } from "../models/report.model.js";
import { seedUserId } from "./content-fixtures.js";

const admin = seedUserId(1);
const post = (number) => `71${String(number).padStart(22, "0")}`;
const id = (prefix, number) => `${prefix}${String(number).padStart(22, "0")}`;

export const conversationFixtures = [
  { _id: id("76", 1), postId: post(1), ownerId: seedUserId(2), requesterId: seedUserId(12) },
  { _id: id("76", 2), postId: post(2), ownerId: seedUserId(6), requesterId: seedUserId(13) },
  { _id: id("76", 3), postId: post(6), ownerId: seedUserId(7), requesterId: seedUserId(14) },
  { _id: id("76", 4), postId: post(5), ownerId: seedUserId(3), requesterId: seedUserId(15) },
  { _id: id("76", 5), postId: post(8), ownerId: seedUserId(8), requesterId: seedUserId(12) },
];

const chatLines = [
  ["Chào bạn, mình thấy một bé mèo giống Mướp gần khu vực trong bài.", "Cảm ơn bạn. Bé có đeo vòng cổ không ạ?", "Mình không thấy vòng cổ, lông vàng trắng và khá nhỏ.", "Bạn thấy bé lúc khoảng mấy giờ?", "Khoảng 7 giờ sáng, bé đi về phía công viên.", "Mình sẽ đến kiểm tra ngay. Cảm ơn bạn nhiều!"],
  ["Chào bạn, mình vừa xem bài tìm bé chó đi lạc.", "Bạn có thông tin nào về bé không ạ?", "Mình thấy một bé lông nâu trắng gần chợ chiều qua.", "Bé có đi cùng ai không bạn?", "Không, bé đi một mình và có vẻ hơi sợ.", "Mình sẽ qua khu vực đó hỏi thêm. Cảm ơn bạn!"],
  ["Chào bạn, bé chó bạn tìm thấy hiện còn ở chỗ bạn chứ?", "Chào bạn, bé vẫn đang được mình chăm sóc tạm.", "Mình muốn đối chiếu vài đặc điểm để xem có phải bé nhà mình không.", "Bạn gửi giúp mình đặc điểm vòng cổ và ảnh gần đây nhé.", "Mình sẽ chuẩn bị ảnh rồi nhắn lại trong hôm nay.", "Được bạn, mình chờ thông tin để xác nhận."],
  ["Chào bạn, mình có thể hỏi thêm về bé mèo bạn tìm thấy không?", "Được bạn, bé đang an toàn và ăn uống bình thường.", "Bé có quen người lạ không ạ?", "Bé hơi nhát nhưng đã chịu ăn và nằm nghỉ.", "Mình sẽ hỏi người quen có ai bị lạc mèo không.", "Cảm ơn bạn đã hỗ trợ tìm chủ cho bé!"],
  ["Chào bạn, mình thấy bài về bé chim đi lạc.", "Chào bạn, mình đang giữ bé ở nơi an toàn.", "Bé có dấu hiệu bị thương không ạ?", "Mình chưa thấy vết thương, bé vẫn ăn được.", "Mình sẽ chia sẻ bài vào nhóm khu vực.", "Cảm ơn bạn, hy vọng sớm tìm được chủ của bé."],
];

export const messageFixtures = Array.from({ length: 30 }, (_, index) => {
  const number = index + 1;
  const conversation = conversationFixtures[Math.floor(index / 6)];
  return {
    _id: id("77", number),
    conversationId: conversation._id,
    senderId: index % 2 === 0 ? conversation.requesterId : conversation.ownerId,
    type: "text",
    content: chatLines[Math.floor(index / 6)][index % 6],
    clientMessageId: `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`,
    readAt: index % 6 < 3 ? new Date(Date.UTC(2026, 11, 20, 11, number)) : null,
    createdAt: new Date(Date.UTC(2026, 11, 20, 10, number)),
  };
});

export const reportFixtures = [
  { _id: id("78", 1), reporterId: seedUserId(13), postId: post(1), reason: "misleading", status: "pending" },
  { _id: id("78", 2), reporterId: seedUserId(14), postId: post(2), reason: "spam", status: "pending" },
  { _id: id("78", 3), reporterId: seedUserId(15), postId: post(3), reason: "inappropriate", status: "rejected", resolutionNote: "Không thấy vi phạm", resolvedBy: admin, resolvedAt: new Date() },
  { _id: id("78", 4), reporterId: seedUserId(12), postId: post(5), reason: "other", description: "Nội dung cần quản trị viên kiểm tra", status: "pending" },
];

function assertTarget() {
  if (process.env.NODE_ENV === "production" || mongoose.connection.readyState !== 1 ||
      !["pawhome_tv1_dev", "pawhome_tv2_dev", "pawhome_integration"].includes(mongoose.connection.db?.databaseName)) {
    throw new Error("Seed Chat/Reports chỉ chạy trên DB dev/integration đã kết nối.");
  }
}

async function insertMissing(Model, fixtures, references) {
  await Model.init();
  let inserted = 0;
  for (const fixture of fixtures) {
    const existing = await Model.findById(fixture._id);
    if (existing) {
      if (references.some((field) => String(existing[field]) !== String(fixture[field]))) {
        throw new Error(`${Model.modelName} seed trùng ID với dữ liệu khác.`);
      }
      continue;
    }
    await Model.create(fixture);
    inserted++;
  }
  return { total: fixtures.length, inserted };
}

export async function seedChatReports() {
  assertTarget();
  const conversations = await insertMissing(Conversation, conversationFixtures, ["postId", "ownerId", "requesterId"]);
  const messages = await insertMissing(Message, messageFixtures, ["conversationId", "senderId", "clientMessageId"]);
  for (const conversation of conversationFixtures) {
    const last = messageFixtures.filter((message) => message.conversationId === conversation._id).at(-1);
    await Conversation.updateOne({ _id: conversation._id, lastMessageId: null },
      { $set: { lastMessageId: last._id, lastMessageAt: last.createdAt } });
  }
  const reports = await insertMissing(Report, reportFixtures, ["reporterId", "postId", "reason"]);
  return { conversations, messages, reports };
}
