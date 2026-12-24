import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";

import {
    createOwnerPostService,
    createPublicPostService,
} from "../src/services/post.service.js";

import {
    createPostRouter,
} from "../src/routes/post.routes.js";

const OWNER = "100000000000000000000001";
const OTHER = "100000000000000000000002";

const VISIBLE = "300000000000000000000001";
const HIDDEN = "300000000000000000000002";
const DELETED = "300000000000000000000003";
const OTHER_POST = "300000000000000000000004";
const COMPLETED = "300000000000000000000005";

const IMAGE = "200000000000000000000001";

function row(id, authorId, overrides = {}) {
    return {
        _id: id,
        authorId,
        type: "lost",
        title: "Tìm bé mèo thất lạc",
        species: "cat",
        gender: "unknown",
        colors: ["white"],
        description: "Bé mèo thất lạc gần nhà.",
        city: "01",
        area: "00004",
        eventDate: new Date("2026-12-12"),
        imageIds: [IMAGE],
        status: "active",
        isHidden: false,
        deletedAt: null,
        createdAt: new Date("2026-12-13"),
        updatedAt: new Date("2026-12-13"),
        _author: [{
            _id: authorId,
            name: "Fixture User",
        }],
        _images: [{
            _id: IMAGE,
            url: "/images/pets/cat_01.jpg",
        }],
        _comments: [],
        ...overrides,
    };
}

const rows = [
    row(VISIBLE, OWNER),
    row(HIDDEN, OWNER, {
        isHidden: true,
    }),
    row(DELETED, OWNER, {
        deletedAt: new Date(),
    }),
    row(OTHER_POST, OTHER),
    row(COMPLETED, OWNER, {
        status: "completed",
    }),
];

function matches(record, filter) {
    return Object.entries(filter).every(
        ([field, value]) => {
            if (value === null) {
                return record[field] == null;
            }

            return String(record[field]) === String(value);
        }
    );
}

// Mock model chỉ sử dụng trong bài test.
const PostModel = {
    db: { readyState: 1 },

    countDocuments(filter) {
        return {
            exec: async () => rows.filter(
                (record) => matches(record, filter)
            ).length,
        };
    },

    aggregate(pipeline) {
        let items = [...rows];

        for (const stage of pipeline) {
            if (stage.$match) {
                items = items.filter(
                    (record) => matches(record, stage.$match)
                );
            }

            if (stage.$sort) {
                items.sort((a, b) =>
                    b.createdAt - a.createdAt ||
                    b._id.localeCompare(a._id)
                );
            }

            if (stage.$skip !== undefined) {
                items = items.slice(stage.$skip);
            }

            if (stage.$limit !== undefined) {
                items = items.slice(0, stage.$limit);
            }
        }

        return {
            exec: async () => items,
        };
    },
};

const ownerService = createOwnerPostService({
    PostModel,
});

const publicService = createPublicPostService({
    PostModel,
});

// Middleware giả lập, chỉ tồn tại trong test.
function testAuth(req, res, next) {
    const actor = req.headers["x-test-actor"];

    if (actor === "owner") {
        req.user = { id: OWNER, role: "user" };
    }

    if (actor === "other") {
        req.user = { id: OTHER, role: "user" };
    }

    if (actor === "admin") {
        req.user = { id: OTHER, role: "admin" };
    }

    next();
}

let server;
let baseUrl;

before(async () => {
    const app = express();

    app.use("/api/posts", createPostRouter({
        requireAuth: testAuth,

        publicDependencies: {
            listPosts: publicService.listPublicPosts,
            getPost: publicService.getPublicPostById,
        },

        ownerDependencies: {
            listPosts: ownerService.listOwnerPosts,
            getPost: ownerService.getOwnerPostById,
        },
    }));

    server = app.listen(0, "127.0.0.1");

    await once(server, "listening");

    baseUrl =
        `http://127.0.0.1:${server.address().port}/api/posts`;
});

after(async () => {
    await new Promise((resolve) => {
        server.close(resolve);
    });
});

async function request(path, actor) {
    const response = await fetch(`${baseUrl}${path}`, {
        headers: actor
            ? { "x-test-actor": actor }
            : {},
    });

    return {
        status: response.status,
        body: await response.json(),
        cacheControl: response.headers.get("cache-control"),
    };
}

test("Khach chua dang nhap", async () => {
    const result = await request("/mine");

    assert.equal(result.status, 401);
});

test("Chi lay bai cua chinh minh", async () => {
    const result = await request("/mine", "owner");

    assert.equal(result.status, 200);
    assert.equal(result.body.data.total, 3);

    const ids = result.body.data.items.map(
        (post) => post._id
    );

    assert.ok(ids.includes(VISIBLE));
    assert.ok(ids.includes(HIDDEN));
    assert.ok(ids.includes(COMPLETED));
    assert.ok(!ids.includes(DELETED));
    assert.ok(!ids.includes(OTHER_POST));
});

test("Danh sach rieng khong cache chung", async () => {
    const result = await request("/mine", "owner");

    assert.equal(
        result.cacheControl,
        "private, no-store"
    );
});

test("Loc bai da hoan thanh", async () => {
    const result = await request(
        "/mine?status=completed",
        "owner"
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.data.total, 1);
    assert.equal(
        result.body.data.items[0]._id,
        COMPLETED
    );
});

test("Phan trang bai cua toi", async () => {
    const result = await request(
        "/mine?page=1&limit=1",
        "owner"
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.data.items.length, 1);
    assert.equal(result.body.data.totalPages, 3);
});

test("Khong cho truyen authorId tu query", async () => {
    const result = await request(
        `/mine?authorId=${OTHER}`,
        "owner"
    );

    assert.equal(result.status, 400);
});

test("Chu bai xem duoc bai bi an", async () => {
    const result = await request(
        `/mine/${HIDDEN}`,
        "owner"
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.data.isHidden, true);
});

test("Khong xem duoc bai cua nguoi khac", async () => {
    const result = await request(
        `/mine/${VISIBLE}`,
        "other"
    );

    assert.equal(result.status, 404);
});

test("Admin khong duoc dung mine de xem bai nguoi khac", async () => {
    const result = await request(
        `/mine/${VISIBLE}`,
        "admin"
    );

    assert.equal(result.status, 404);
});

test("Khong xem duoc bai da xoa", async () => {
    const result = await request(
        `/mine/${DELETED}`,
        "owner"
    );

    assert.equal(result.status, 404);
});

test("ID khong hop le", async () => {
    const result = await request(
        "/mine/invalid-id",
        "owner"
    );

    assert.equal(result.status, 400);
});

test("Public API van chan bai an", async () => {
    const result = await request(`/${HIDDEN}`);

    assert.equal(result.status, 404);
});