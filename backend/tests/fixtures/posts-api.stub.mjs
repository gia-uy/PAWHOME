import { createServer } from "node:http";
import {
    mockPosts,
    mockPostRecords,
} from "../../../frontend/src/mocks/posts.mock.ts";

const PORT = 5001;

let revision = 1;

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