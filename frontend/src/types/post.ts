/**
 * PawHome - Post Types
 * Contract: v1.4
 *
 * Shared data structures for Posts/Community.
 * Keep these definitions aligned with:
 * docs/database-schema.md
 * docs/api-contract.md
 */

// ============================================
// 1. ENUMS
// ============================================

export type PostType =
  | "lost"
  | "found"
  | "adoption";

export type PostSpecies =
  | "dog"
  | "cat"
  | "bird"
  | "rabbit"
  | "hamster"
  | "other";

export type PostGender =
  | "male"
  | "female"
  | "unknown";

export type PostColor =
  | "white"
  | "black"
  | "yellow"
  | "brown"
  | "gray"
  | "orange"
  | "cream"
  | "other";

export type PostStatus =
  | "active"
  | "completed";

export type PostListStatus =
  | PostStatus
  | "all";

export type PostSort =
  | "newest"
  | "oldest";

// ============================================
// 2. SHARED OBJECTS
// ============================================

export interface PostAuthor {
  _id: string;
  name: string;
  avatarUrl: string | null;
}

export interface PostImage {
  imageId: string;
  url: string;
}

// ============================================
// 3. POST DTO
// Public Post Response
// ============================================

export interface PostDto {
  _id: string;
  authorId: string;

  author: PostAuthor;

  type: PostType;
  title: string;

  petName: string | null;
  species: PostSpecies;
  customSpecies: string | null;
  breed: string | null;

  gender: PostGender;
  ageMonths: number | null;

  colors: PostColor[];

  characteristics: string | null;
  description: string;

  city: string;
  area: string;

  eventDate: string | null;

  healthCondition: string | null;
  adoptionCondition: string | null;

  images: PostImage[];

  status: PostStatus;
  commentCount: number;

  createdAt: string;
  updatedAt: string;
}

// ============================================
// 4. OWNER POST DTO
// Used by owner-only endpoints
// ============================================

export interface OwnerPostDto extends PostDto {
  isHidden: boolean;
  deletedAt: null;
}

// ============================================
// 5. PAGINATION
// ============================================

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============================================
// 6. API ENVELOPE
// ============================================

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiValidationError {
  field: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  data: null;
  message: string;
  code: string;
  errors?: ApiValidationError[];
}

export type ApiResponse<T> =
  | ApiSuccess<T>
  | ApiFailure;

// ============================================
// 7. POSTS LIST QUERY
// GET /api/posts
// ============================================

export interface PostListQuery {
  keyword?: string;
  type?: PostType;
  species?: PostSpecies;
  city?: string;
  area?: string;
  status?: PostListStatus;
  sort?: PostSort;
  page?: number;
  limit?: number;
}

// ============================================
// 8. POST MUTATION PAYLOADS
// ============================================

export type CreatePostPayload = Pick<
  PostDto,
  | "type"
  | "title"
  | "petName"
  | "species"
  | "customSpecies"
  | "breed"
  | "gender"
  | "ageMonths"
  | "colors"
  | "characteristics"
  | "description"
  | "city"
  | "area"
  | "eventDate"
  | "healthCondition"
  | "adoptionCondition"
> & {
  imageIds: string[];
};

export type UpdatePostPayload = Partial<
  Omit<CreatePostPayload, "type">
>;

// PATCH /api/posts/:id/status
export interface UpdatePostStatusPayload {
  status: PostStatus;
}

// GET /api/posts/mine

export interface OwnerPostListQuery {
  status?: PostListStatus;
  page?: number;
  limit?: number;
}

// DELETE /api/posts/:id

export interface DeletePostResult {
  postId: string;
  deleted: true;
}

// GET /api/posts/:id/matches

export interface PostMatchDto {
  post: PostDto;
  matchScore: number;
}

export interface PostMatchesResult {
  items: PostMatchDto[];
}