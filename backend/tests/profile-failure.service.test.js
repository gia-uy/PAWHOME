import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { AppError } from "../src/utils/appError.js";
import { User } from "../src/models/user.model.js";
import { configureUploadService } from "../src/services/upload.service.js";
import { updateCurrentUser } from "../src/services/user.service.js";

const userId = "690000000000000000000001";
const oldAvatarId = "690000000000000000000002";
const newAvatarId = "690000000000000000000003";

test("ảnh avatar không khả dụng thì Profile giữ ảnh cũ và không ghi User", async () => {
  const original = {
    findOne: User.findOne,
    findOneAndUpdate: User.findOneAndUpdate,
    transaction: mongoose.connection.transaction,
  };
  let writes = 0;
  const user = { _id: userId, avatarId: oldAvatarId, name: "An" };
  User.findOne = () => ({ session: async () => user });
  User.findOneAndUpdate = async () => { writes++; return null; };
  mongoose.connection.transaction = async (work) => work({ inTransaction: () => true });
  configureUploadService({
    AppError,
    UploadModel: {
      db: { readyState: 1 },
      find() { return { session() { return this; }, lean() { return this; }, async exec() { return []; } }; },
    },
  });
  try {
    await assert.rejects(
      updateCurrentUser(userId, { avatarId: newAvatarId }),
      { code: "UPLOAD_NOT_AVAILABLE" },
    );
    assert.equal(user.avatarId, oldAvatarId);
    assert.equal(writes, 0);
  } finally {
    User.findOne = original.findOne;
    User.findOneAndUpdate = original.findOneAndUpdate;
    mongoose.connection.transaction = original.transaction;
  }
});
