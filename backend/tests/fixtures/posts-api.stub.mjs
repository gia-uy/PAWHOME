import { createServer } from "node:http";
import {
    mockPosts,
    mockPostRecords,
} from "../../../frontend/src/mocks/posts.mock.ts";

const PORT = 5001;

let revision = 1;

let matchingMode = "normal";

const matchingFixtures = {
    "300000000000000000000001": [
        ["300000000000000000000002", 100],
        ["300000000000000000000005", 60],
    ],
    "300000000000000000000002": [
        ["300000000000000000000001", 100],
        ["300000000000000000000008", 60],
    ],
    "300000000000000000000005": [
        ["300000000000000000000001", 60],
    ],
    "300000000000000000000008": [
        ["300000000000000000000002", 60],
    ],
    "30000000000000000000000a": [
        ["300000000000000000000002", 60],
    ],
};

const target = mockPosts.find(
    (post) =>
        post.type === "lost" &&
        post.status === "active"
);

if (!target) {
    throw new Error("Missing lost post fixture.");
}

function getPosts() {
    return mockPosts.map((post) => {
        if (post._id !== target._id) {
            return post;
        }

        return {
            ...post,
            title: `${post.title} [REVISION ${revision}]`,
            description: `${post.description} [REVISION ${revision}]`,
        };
    });
}

function send(res, status, body) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
    });

    res.end(JSON.stringify(body));
}

function success(res, data) {
    send(res, 200, {
        success: true,
        data,
        message: "Fixture response",
    });
}

function notFound(res) {
    send(res, 404, {
        success: false,
        data: null,
        code: "NOT_FOUND",
        message: "Không tìm thấy bài đăng.",
    });
}

const server = createServer((req, res) => {
    const url = new URL(
        req.url,
        `http://127.0.0.1:${PORT}`
    );

    console.log(
        `[Fixture] ${req.method} ${url.pathname}${url.search}`
    );

    // Chỉ dùng để đổi dữ liệu kiểm thử.
    if (
        req.method === "POST" &&
        url.pathname === "/__fixture/advance"
    ) {
        revision++;

        return success(res, { revision });
    }

    if (
        req.method === "GET" &&
        url.pathname === "/api/posts"
    ) {
        const type = url.searchParams.get("type");

        const status =
            url.searchParams.get("status") || "active";

        const sort =
            url.searchParams.get("sort") || "newest";

        const page = Number(
            url.searchParams.get("page") || 1
        );

        const limit = Number(
            url.searchParams.get("limit") || 12
        );

        let posts = getPosts();

        if (type) {
            posts = posts.filter(
                (post) => post.type === type
            );
        }

        if (status !== "all") {
            posts = posts.filter(
                (post) => post.status === status
            );
        }

        posts.sort((a, b) => {
            const diff =
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime();

            return sort === "oldest" ? diff : -diff;
        });

        const total = posts.length;

        const start = (page - 1) * limit;

        return success(res, {
            items: posts.slice(start, start + limit),
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        });
    }

    // Điều chỉnh chế độ Matching khi kiểm thử.
if (
    req.method === "POST" &&
    url.pathname === "/__fixture/matching-mode"
) {
    const mode = url.searchParams.get("mode");

    if (
        !["normal", "empty", "error", "slow"]
            .includes(mode)
    ) {
        return send(res, 400, {
            success: false,
            data: null,
            code: "VALIDATION_ERROR",
            message: "Chế độ kiểm thử không hợp lệ.",
        });
    }

    matchingMode = mode;

    return success(res, { matchingMode });
}

// Fixture API Matching.
const matchingRoute = url.pathname.match(
    /^\/api\/posts\/([0-9a-f]{24})\/matches$/i
);

if (req.method === "GET" && matchingRoute) {
    res.setHeader("Cache-Control", "no-store");

    const postId = matchingRoute[1];
    const posts = getPosts();

    const source = posts.find(
        (post) => post._id === postId
    );

    if (!source) {
        return notFound(res);
    }

    if (
        source.type === "adoption" ||
        matchingMode === "empty"
    ) {
        return success(res, { items: [] });
    }

    if (matchingMode === "error") {
        return send(res, 500, {
            success: false,
            data: null,
            code: "INTERNAL_ERROR",
            message: "Không thể tải gợi ý tương đồng.",
        });
    }

    const items = (
        matchingFixtures[postId] ?? []
    ).flatMap(([id, matchScore]) => {
        const post = posts.find(
            (item) => item._id === id
        );

        return post
            ? [{ post, matchScore }]
            : [];
    });

    if (matchingMode === "slow") {
        setTimeout(() => {
            success(res, { items });
        }, 2500);

        return;
    }

    return success(res, { items });
}

    if (
        req.method === "GET" &&
        url.pathname.startsWith("/api/posts/")
    ) {
        const id = url.pathname.split("/").pop();

        const post = getPosts().find(
            (item) => item._id === id
        );

        if (!post) {
            return notFound(res);
        }

        return success(res, post);
    }

    return notFound(res);
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`Fixture API: http://127.0.0.1:${PORT}`);
    console.log("Test post ID:", target._id);

    console.log(
        "Hidden post ID:",
        mockPostRecords.find(
            (post) => post.isHidden
        )?._id
    );

    console.log(
        "Deleted post ID:",
        mockPostRecords.find(
            (post) => post.deletedAt !== null
        )?._id
    );
});