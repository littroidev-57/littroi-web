import { BlogPost } from "../models/BlogPost.js";
import { escapeRegex, getOptionalUser, parsePagination, pickFields } from "../utils/helpers.js";

const BLOG_ALLOWED_FIELDS = [
  "title",
  "slug",
  "category",
  "readTime",
  "date",
  "author",
  "featuredImage",
  "coverImage",
  "excerpt",
  "content",
  "tags",
  "isPublished"
];

export const getBlogPosts = async (req, res, next) => {
  try {
    const { category, search, all, summary } = req.query;
    const isAdminOrEditor = all === "true" && Boolean(getOptionalUser(req));
    const filter = isAdminOrEditor ? {} : { isPublished: true };

    if (category && category !== "all" && typeof category === "string") {
      filter.category = category.trim();
    }

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { excerpt: { $regex: safeSearch, $options: "i" } },
        { author: { $regex: safeSearch, $options: "i" } },
        { tags: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    let query = BlogPost.find(filter).sort({ createdAt: -1 });
    if (summary === "true") {
      query = query.select("-content");
    }

    if (pagination) {
      const [total, posts] = await Promise.all([
        BlogPost.countDocuments(filter),
        query.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: posts.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: posts
      });
    }

    const posts = await query.lean();
    res.json({
      success: true,
      count: posts.length,
      total: posts.length,
      data: posts
    });
  } catch (error) {
    next(error);
  }
};

export const getBlogPostBySlug = async (req, res, next) => {
  try {
    const param = req.params.slug;
    const isAdminOrEditor = Boolean(getOptionalUser(req));
    const pubFilter = isAdminOrEditor ? {} : { isPublished: true };

    let post = await BlogPost.findOne({ slug: param, ...pubFilter }).lean();
    if (!post && param.match(/^[0-9a-fA-F]{24}$/)) {
      post = await BlogPost.findOne({ _id: param, ...pubFilter }).lean();
    }
    if (!post) {
      return res.status(404).json({ success: false, message: "Blog post not found" });
    }
    res.json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const recordBlogView = async (req, res, next) => {
  try {
    const param = req.params.slug;
    let query = { slug: param, isPublished: true };
    if (param.match(/^[0-9a-fA-F]{24}$/)) {
      query = { isPublished: true, $or: [{ slug: param }, { _id: param }] };
    }
    const post = await BlogPost.findOneAndUpdate(
      query,
      { $inc: { views: 1 } },
      { new: true, timestamps: false }
    ).select("views").lean();
    if (!post) {
      return res.status(404).json({ success: false, message: "Blog post not found" });
    }
    res.json({ success: true, views: post.views });
  } catch (error) {
    next(error);
  }
};

export const createBlogPost = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, BLOG_ALLOWED_FIELDS);
    const slug =
      payload.slug ||
      payload.title?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const post = await BlogPost.create({
      ...payload,
      slug,
      isPublished: payload.isPublished !== undefined ? Boolean(payload.isPublished) : true
    });
    res.status(201).json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const updateBlogPost = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, BLOG_ALLOWED_FIELDS);
    const post = await BlogPost.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!post) {
      return res.status(404).json({ success: false, message: "Blog post not found" });
    }
    res.json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const deleteBlogPost = async (req, res, next) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: "Blog post not found" });
    }

    // Automatically remove Cloudinary featured image
    if (post.featuredImage) {
      const { deleteFromCloudinary } = await import("../config/cloudinary.js");
      await deleteFromCloudinary(post.featuredImage);
    }

    res.json({ success: true, message: "Blog post and associated image deleted" });
  } catch (error) {
    next(error);
  }
};
