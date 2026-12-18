import { Job } from "../models/Job.js";
import { escapeRegex, getOptionalUser, parsePagination, pickFields } from "../utils/helpers.js";

const JOB_ALLOWED_FIELDS = [
  "title",
  "department",
  "location",
  "type",
  "employmentType",
  "experience",
  "salary",
  "overview",
  "description",
  "responsibilities",
  "requirements",
  "slug",
  "applyEmail",
  "isActive"
];

export const getJobs = async (req, res, next) => {
  try {
    const { department, search, all } = req.query;
    const isAdminOrEditor = all === "true" && Boolean(getOptionalUser(req));
    const filter = isAdminOrEditor ? {} : { isActive: true };

    if (department && department !== "all" && typeof department === "string") {
      filter.department = department.trim();
    }

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { department: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { type: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    const baseQuery = Job.find(filter).sort({ createdAt: -1 });

    if (pagination) {
      const [total, jobs] = await Promise.all([
        Job.countDocuments(filter),
        baseQuery.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: jobs.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: jobs
      });
    }

    const jobs = await baseQuery.lean();
    res.json({
      success: true,
      count: jobs.length,
      total: jobs.length,
      data: jobs
    });
  } catch (error) {
    next(error);
  }
};

export const createJob = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, JOB_ALLOWED_FIELDS);
    const job = await Job.create(payload);
    res.status(201).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, JOB_ALLOWED_FIELDS);
    const job = await Job.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }
    res.json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }
    res.json({ success: true, message: "Job deleted" });
  } catch (error) {
    next(error);
  }
};
