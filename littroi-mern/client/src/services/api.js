// Centralized API Client with Direct MongoDB Persistence

// Lazy-load static fallback modules only when the live API is unavailable
const loadFallbackCaseStudies = () => import("../data/caseStudies").then((m) => m.caseStudies);
const loadFallbackBlogs = () => import("../data/blogPosts").then((m) => m.blogPosts);
const loadFallbackJobs = () => import("../data/jobs").then((m) => m.jobs);
const loadFallbackServices = () => import("../data/services").then((m) => m.services);
const loadFallbackProjects = () => import("../data/projects").then((m) => m.fallbackProjects);
const loadFallbackTestimonials = () => import("../data/projects").then((m) => m.fallbackTestimonials);

// LocalStorage SWR Caching helper with instantaneous retrieval
export const swrCache = {
  get: (key) => {
    try {
      if (typeof window === "undefined") return null;
      const cached = localStorage.getItem(`swr_${key}`);
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      return parsed.data;
    } catch {
      return null;
    }
  },
  set: (key, data) => {
    try {
      if (typeof window === "undefined") return;
      localStorage.setItem(`swr_${key}`, JSON.stringify({ data, time: Date.now() }));
    } catch {}
  },
  clear: (prefix) => {
    try {
      if (typeof window === "undefined") return;
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(`swr_${prefix}`)) localStorage.removeItem(k);
      });
    } catch {}
  }
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = 12000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
};


const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return envUrl;
  }
  if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    return `${window.location.protocol}//${window.location.hostname}:5000/api`;
  }
  return envUrl || "http://localhost:5000/api";
};

const API_BASE_URL = getApiBaseUrl();

// Cookie utility functions for storing token in cookies (30-day persistence)
export const cookieUtils = {
  set: (name, value, days = 30) => {
    try {
      const expires = new Date(Date.now() + days * 864e5).toUTCString();
      document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    } catch {}
  },
  get: (name) => {
    try {
      const match = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]+)"));
      return match ? decodeURIComponent(match[2]) : null;
    } catch {
      return null;
    }
  },
  remove: (name) => {
    try {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
    } catch {}
  }
};

const getToken = () => {
  return localStorage.getItem("littroi_token") || cookieUtils.get("littroi_token");
};

const getAuthHeaders = () => {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

const getOptionalAuthHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ==================== AUTH API ====================
export const authAPI = {
  login: async (email, password) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Authentication failed. Check your credentials.");
    }

    localStorage.setItem("littroi_token", data.token);
    localStorage.setItem("littroi_user", JSON.stringify(data.user));
    return data;
  },

  getMe: async () => {
    const token = getToken();
    if (!token) return null;
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/auth/me`,
        {
          headers: getAuthHeaders(),
          credentials: "include"
        },
        8000
      );
      if (res.status === 401 || res.status === 403) {
        cookieUtils.remove("littroi_token");
        localStorage.removeItem("littroi_token");
        localStorage.removeItem("littroi_user");
        return null;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          localStorage.setItem("littroi_user", JSON.stringify(data.user));
          return data.user;
        }
      }
      const savedUser = localStorage.getItem("littroi_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (err) {
      console.warn("Auth check network notice:", err.message);
      const savedUser = localStorage.getItem("littroi_user");
      return savedUser ? JSON.parse(savedUser) : null;
    }
  },

  logout: async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include"
      }).catch(() => {});
    } catch {}
    cookieUtils.remove("littroi_token");
    localStorage.removeItem("littroi_token");
    localStorage.removeItem("littroi_user");
  }
};

// ==================== CASE STUDIES API ====================
export const caseStudiesAPI = {
  getAll: async (params = {}) => {
    try {
      const query = typeof params === "object" ? new URLSearchParams(params).toString() : "";
      const url = query ? `${API_BASE_URL}/case-studies?${query}` : `${API_BASE_URL}/case-studies`;
      const res = await fetchWithTimeout(url, { headers: getOptionalAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    } catch (err) {
      console.warn("Case studies fetch fallback:", err);
    }
    return await loadFallbackCaseStudies();
  },

  getBySlug: async (slug) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/case-studies/${slug}`, {
        headers: getOptionalAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.data) {
        return data.data;
      }
      if (res.status === 404) {
        return null;
      }
    } catch (err) {
      console.warn("Case study slug fetch fallback:", err);
    }
    const fallbackCaseStudies = await loadFallbackCaseStudies();
    return fallbackCaseStudies.find((s) => s.slug === slug || s.id === slug || s._id === slug) || null;
  },

  create: async (item) => {
    const res = await fetch(`${API_BASE_URL}/case-studies`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to save case study to MongoDB");
    }
    return data.data;
  },

  update: async (id, item) => {
    const res = await fetch(`${API_BASE_URL}/case-studies/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update case study in MongoDB");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/case-studies/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete case study from MongoDB");
    }
    return true;
  }
};

// ==================== BLOG API ====================
export const blogAPI = {
  getAll: async (params = {}) => {
    try {
      const query = typeof params === "object" ? new URLSearchParams(params).toString() : "";
      const url = query ? `${API_BASE_URL}/blog?${query}` : `${API_BASE_URL}/blog`;
      const res = await fetchWithTimeout(url, { headers: getOptionalAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    } catch (err) {
      console.warn("Blog fetch fallback:", err);
    }
    return await loadFallbackBlogs();
  },

  getBySlug: async (slug) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/blog/${slug}`, {
        headers: getOptionalAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.data) {
        return data.data;
      }
      if (res.status === 404) {
        return null;
      }
    } catch {
      // fallback
    }
    const fallbackBlogs = await loadFallbackBlogs();
    return fallbackBlogs.find((b) => b.slug === slug || b.id === slug || b._id === slug) || null;
  },

  recordView: async (slug) => {
    try {
      const res = await fetch(`${API_BASE_URL}/blog/${slug}/view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await res.json();
      if (data.success) {
        return data.views;
      }
    } catch {
      // ignore silently
    }
    return null;
  },

  create: async (item) => {
    const res = await fetch(`${API_BASE_URL}/blog`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to publish article to MongoDB");
    }
    return data.data;
  },

  update: async (id, item) => {
    const res = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update article in MongoDB");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete article from MongoDB");
    }
    return true;
  }
};

// ==================== JOBS / CAREERS API ====================
export const jobsAPI = {
  getAll: async (params = {}) => {
    try {
      const query = typeof params === "object" ? new URLSearchParams(params).toString() : "";
      const url = query ? `${API_BASE_URL}/jobs?${query}` : `${API_BASE_URL}/jobs`;
      const res = await fetchWithTimeout(url, { headers: getOptionalAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    } catch (err) {
      console.warn("Jobs fetch fallback:", err);
    }
    return await loadFallbackJobs();
  },

  create: async (item) => {
    const res = await fetch(`${API_BASE_URL}/jobs`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to save job opening to MongoDB");
    }
    return data.data;
  },

  update: async (id, item) => {
    const res = await fetch(`${API_BASE_URL}/jobs/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update job opening in MongoDB");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/jobs/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete job from MongoDB");
    }
    return true;
  }
};

// ==================== JOB APPLICATIONS API ====================
export const jobApplicationsAPI = {
  submit: async (formData) => {
    const trimmedName = (formData?.name || "").trim();
    const trimmedEmail = (formData?.email || "").trim();
    const trimmedJobTitle = (formData?.jobTitle || "").trim();
    const trimmedPhone = (formData?.phone || "").trim();
    const trimmedResume = (formData?.resumeUrl || "").trim();
    const trimmedExperience = (formData?.experience || "").trim();

    if (!trimmedName || trimmedName.length < 2) {
      throw new Error("Please enter your full name (at least 2 characters).");
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    if (!trimmedJobTitle) {
      throw new Error("Job position title is required.");
    }
    if (!trimmedPhone || trimmedPhone.replace(/\D/g, "").length < 7) {
      throw new Error("Please enter a valid phone number (minimum 7 digits).");
    }
    if (!trimmedExperience) {
      throw new Error("Please select your experience level.");
    }
    if (!trimmedResume || !/^https?:\/\//i.test(trimmedResume)) {
      throw new Error("Resume / CV link is required and must start with http:// or https://");
    }

    const res = await fetch(`${API_BASE_URL}/job-applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to submit application");
    }
    return data;
  },

  getAll: async (params = {}) => {
    try {
      const query = typeof params === "object" ? new URLSearchParams(params).toString() : "";
      const url = query ? `${API_BASE_URL}/job-applications?${query}` : `${API_BASE_URL}/job-applications`;
      const res = await fetch(url, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map((item) => ({
          id: item._id || item.id,
          _id: item._id || item.id,
          jobId: item.jobId,
          jobTitle: item.jobTitle,
          name: item.name,
          email: item.email,
          phone: item.phone || "",
          portfolioUrl: item.portfolioUrl || "",
          resumeUrl: item.resumeUrl || "",
          experience: item.experience || "",
          coverLetter: item.coverLetter || "",
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Recent",
          fullDate: item.createdAt ? new Date(item.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Recent",
          status: item.status || "New",
          isRead: item.isRead
        }));
      }
    } catch (err) {
      console.warn("Job applications fetch error:", err);
    }
    return [];
  },

  updateStatus: async (id, status) => {
    const res = await fetch(`${API_BASE_URL}/job-applications/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(typeof status === "string" ? { status } : status)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update application status");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/job-applications/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete job application");
    }
    return true;
  }
};

// ==================== CONTACT / INQUIRIES API ====================
export const contactAPI = {
  submit: async (formData) => {
    const res = await fetch(`${API_BASE_URL}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to submit inquiry");
    }
    return data;
  },

  getAll: async (params = {}) => {
    try {
      const query = typeof params === "object" ? new URLSearchParams(params).toString() : "";
      const url = query ? `${API_BASE_URL}/contact?${query}` : `${API_BASE_URL}/contact`;
      const res = await fetch(url, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map((item) => ({
          id: item._id || item.id,
          _id: item._id || item.id,
          name: item.name,
          email: item.email,
          phone: item.phone || "",
          company: item.company || "",
          message: item.message,
          source: item.source || "Website",
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Recent",
          fullDate: item.createdAt ? new Date(item.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Recent",
          status: item.status || (item.isRead ? "Reviewed" : "New"),
          isRead: item.isRead
        }));
      }
    } catch (err) {
      console.warn("Enquiries fetch error:", err);
    }
    return [];
  },

  updateStatus: async (id, status) => {
    const res = await fetch(`${API_BASE_URL}/contact/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update inquiry status");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/contact/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete inquiry");
    }
    return true;
  }
};

// ==================== SERVICES API ====================
export const servicesAPI = {
  getAll: async () => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/services`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    } catch {
      // fallback
    }
    return await loadFallbackServices();
  }
};

// ==================== PROJECTS / HOME VIDEOS API ====================
export const projectsAPI = {
  getAll: async (categoryOrParams = "") => {
    const isCategoryStr = typeof categoryOrParams === "string" && categoryOrParams.length > 0;
    const cacheKey = isCategoryStr ? `projects_${categoryOrParams}` : "projects_all";

    try {
      let url = `${API_BASE_URL}/projects`;
      if (isCategoryStr) {
        url = `${API_BASE_URL}/projects?category=${encodeURIComponent(categoryOrParams)}`;
      } else if (typeof categoryOrParams === "object" && categoryOrParams !== null) {
        const query = new URLSearchParams(categoryOrParams).toString();
        url = query ? `${API_BASE_URL}/projects?${query}` : url;
      }

      const res = await fetchWithTimeout(url, { headers: getOptionalAuthHeaders() }, 12000);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        swrCache.set(cacheKey, data.data);
        return data.data;
      }
    } catch (err) {
      console.warn("Live projects fetch notice:", err?.message || err);
      const cached = swrCache.get(cacheKey);
      if (Array.isArray(cached) && cached.length > 0) return cached;
    }
    const fallbackProjects = await loadFallbackProjects();
    if (isCategoryStr) {
      return fallbackProjects.filter((p) => p.category === categoryOrParams);
    }
    if (typeof categoryOrParams === "object" && categoryOrParams !== null && categoryOrParams.category) {
      return fallbackProjects.filter((p) => p.category === categoryOrParams.category);
    }
    return fallbackProjects;
  },

  getPaginated: async (category = "", page = 1, limit = 6) => {
    try {
      const params = { page, limit };
      if (category && category !== "all") params.category = category;
      const query = new URLSearchParams(params).toString();
      const res = await fetchWithTimeout(`${API_BASE_URL}/projects?${query}`, {}, 12000);
      const data = await res.json();
      if (data.success) {
        return {
          data: data.data || [],
          total: data.total || 0,
          totalPages: data.totalPages || 1,
          currentPage: data.currentPage || page
        };
      }
    } catch (err) {
      console.warn("Paginated projects fetch error:", err);
    }
    const fallbackProjects = await loadFallbackProjects();
    const filtered = category && category !== "all"
      ? fallbackProjects.filter((p) => p.category === category)
      : fallbackProjects;
    const start = (page - 1) * limit;
    return {
      data: filtered.slice(start, start + limit),
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      currentPage: page
    };
  },

  create: async (item) => {
    const res = await fetch(`${API_BASE_URL}/projects`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to save video project to MongoDB");
    }
    swrCache.clear("projects");
    return data.data;
  },

  update: async (id, item) => {
    const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update project in MongoDB");
    }
    swrCache.clear("projects");
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete project from MongoDB");
    }
    swrCache.clear("projects");
    return true;
  }
};

// ==================== TESTIMONIALS API ====================
export const testimonialsAPI = {
  getAll: async (allOrParams = false) => {
    try {
      let url = `${API_BASE_URL}/testimonials`;
      if (typeof allOrParams === "boolean") {
        url = `${API_BASE_URL}/testimonials${allOrParams ? "?all=true" : ""}`;
      } else if (typeof allOrParams === "object" && allOrParams !== null) {
        const query = new URLSearchParams(allOrParams).toString();
        url = query ? `${API_BASE_URL}/testimonials?${query}` : url;
      }
      const res = await fetchWithTimeout(url, {
        headers: getOptionalAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
      return await loadFallbackTestimonials();
    } catch (err) {
      console.warn("Failed to fetch testimonials from MongoDB:", err.message);
      return await loadFallbackTestimonials();
    }
  },

  create: async (item) => {
    const res = await fetch(`${API_BASE_URL}/testimonials`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to create testimonial in MongoDB");
    }
    return data.data;
  },

  update: async (id, item) => {
    const res = await fetch(`${API_BASE_URL}/testimonials/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to update testimonial in MongoDB");
    }
    return data.data;
  },

  delete: async (id) => {
    const res = await fetch(`${API_BASE_URL}/testimonials/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to delete testimonial from MongoDB");
    }
    return true;
  }
};

// ==================== UPLOAD / CLOUDINARY API ====================
export const uploadAPI = {
  uploadSingle: async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const token = getToken();
    const res = await fetch(`${API_BASE_URL}/upload/single`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.url) {
      throw new Error(data.message || "Image upload failed");
    }
    return data.url;
  },

  uploadMultiple: async (files) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("images", file));
    const token = getToken();
    const res = await fetch(`${API_BASE_URL}/upload/multiple`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    const data = await res.json();
    if (!res.ok || !data.success || !Array.isArray(data.urls)) {
      throw new Error(data.message || "Multiple upload failed");
    }
    return data.urls;
  },

  deleteImage: async (urlOrPublicId) => {
    if (!urlOrPublicId) return true;
    const token = getToken();
    try {
      const res = await fetch(`${API_BASE_URL}/upload/delete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ url: urlOrPublicId })
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn("Cloudinary delete request failed:", err.message);
      return false;
    }
  },

  deleteMultiple: async (urlsOrPublicIds) => {
    if (!urlsOrPublicIds || urlsOrPublicIds.length === 0) return true;
    const token = getToken();
    try {
      const res = await fetch(`${API_BASE_URL}/upload/delete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ urls: urlsOrPublicIds })
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn("Cloudinary multiple delete request failed:", err.message);
      return false;
    }
  }
};
