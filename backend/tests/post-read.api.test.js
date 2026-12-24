import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";

import {
  createPublicPostRouter,
} from "../src/routes/post.routes.js";

const POST_ID = "300000000000000000000001";

test("Public Posts API", async (t) => {
  const app = express();

  const router = createPublicPostRouter({
    async listPosts(query) {
      if (query.keyword === "simulate-error") {
        throw new Error("Test internal error");
      }

      return {
        items: [],
        page: query.page,
        limit: query.limit,
        total: 0,
        totalPages: 0,
      };
    },

    async getPost(id) {
      if (id !== POST_ID) return null;

      return {
        _id: POST_ID,
        authorId: "100000000000000000000001",

        author: {
          _id: "100000000000000000000001",
          name: "Ngọc Anh",
          avatarUrl: null,
        },

        type: "lost",
        title: "Tìm bé mèo Mướp",
        petName: "Mướp",
        species: "cat",
        customSpecies: null,
        breed: null,
        gender: "male",
        ageMonths: 12,
        colors: ["yellow"],
        characteristics: "Có đốm trắng",
        description: "Bé bị thất lạc gần công viên",
        city: "01",
        area: "00004",
        eventDate: "2026-12-12",
        healthCondition: null,
        adoptionCondition: null,

        images: [
          {
            imageId: "200000000000000000000001",
            url: "/images/pets/cat_01.jpg",
          },
        ],

        status: "active",
        commentCount: 0,
        createdAt: "2026-12-13T08:00:00.000Z",
        updatedAt: "2026-12-13T08:00:00.000Z",
      };
    },
  });

  app.use("/api/posts", router);

  const server = app.listen(0, "127.0.0.1");

  t.after(
    () => new Promise((resolve) => {
      server.close(resolve);
    })
  );

  await once(server, "listening");

  const baseUrl =
    `http://127.0.0.1:${server.address().port}/api/posts`;

  async function request(path = "") {
    const response = await fetch(baseUrl + path);

    return {
      status: response.status,
      body: await response.json(),
    };
  }

  await t.test("GET danh sách bài đăng", async () => {
    const result = await request();

    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);
    assert.equal(result.body.data.page, 1);
    assert.equal(result.body.data.limit, 12);
  });

  await t.test("GET với bộ lọc hợp lệ", async () => {
    const result = await request(
      "?species=cat&city=01&area=00004&page=2&limit=5"
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.data.page, 2);
    assert.equal(result.body.data.limit, 5);
  });

  await t.test("Loài không hợp lệ", async () => {
    const result = await request("?species=invalid");

    assert.equal(result.status, 400);
    assert.equal(result.body.code, "VALIDATION_ERROR");
  });

  await t.test("Khu vực không thuộc tỉnh đã chọn", async () => {
    const result = await request(
      "?city=01&area=01273"
    );

    assert.equal(result.status, 400);
    assert.equal(result.body.code, "VALIDATION_ERROR");
  });

  await t.test("Limit vượt quá giới hạn", async () => {
    const result = await request("?limit=51");

    assert.equal(result.status, 400);
  });

  await t.test("Lấy chi tiết bài đăng", async () => {
    const result = await request(`/${POST_ID}`);

    assert.equal(result.status, 200);
    assert.equal(result.body.data._id, POST_ID);
  });

  await t.test("ID không hợp lệ", async () => {
    const result = await request("/invalid-id");

    assert.equal(result.status, 400);
    assert.equal(result.body.code, "VALIDATION_ERROR");
  });

  await t.test("Bài đăng không tồn tại", async () => {
    const result = await request(
      "/300000000000000000000099"
    );

    assert.equal(result.status, 404);
    assert.equal(result.body.code, "NOT_FOUND");
  });

  await t.test("Xử lý lỗi hệ thống", async () => {
    const result = await request(
      "?keyword=simulate-error"
    );

    assert.equal(result.status, 500);
    assert.equal(result.body.code, "INTERNAL_ERROR");
  });
});