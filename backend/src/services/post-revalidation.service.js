const MAX_ATTEMPTS = 2;
const TIMEOUT_MS = 3000;
const RETRY_DELAY_MS = 250;

export async function revalidatePosts() {
    const frontendUrl = process.env.FRONTEND_URL;
    const secret = process.env.REVALIDATION_SECRET;

    if (!frontendUrl?.trim() || !secret?.trim()) {
        console.warn("[posts] Missing revalidation configuration.");
        return false;
    }

    let endpoint;

    try {
        endpoint = new URL("/api/revalidate", frontendUrl);

        if (!["http:", "https:"].includes(endpoint.protocol)) {
            throw new Error("Invalid protocol");
        }
    } catch {
        console.warn("[posts] Invalid frontend URL.");
        return false;
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${secret}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tag: "posts",
                }),
                signal: AbortSignal.timeout(TIMEOUT_MS),
                redirect: "error",
            });

            const result = await response.json().catch(() => null);

            if (
                response.ok &&
                result?.success === true &&
                result?.data?.tag === "posts" &&
                result?.data?.revalidated === true
            ) {
                return true;
            }

            console.warn(
                `[posts] Revalidation failed: HTTP ${response.status}.`
            );

            // Không thử lại lỗi request hoặc xác thực.
            if (
                response.status >= 400 &&
                response.status < 500 &&
                response.status !== 429
            ) {
                return false;
            }
        } catch {
            console.warn(
                `[posts] Revalidation attempt ${attempt} failed.`
            );
        }

        if (attempt < MAX_ATTEMPTS) {
            await new Promise((resolve) =>
                setTimeout(resolve, RETRY_DELAY_MS)
            );
        }
    }

    return false;
}