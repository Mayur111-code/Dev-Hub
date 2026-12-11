import API from "./axios";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
};

const request = async (promise) => (await promise).data;

export const auth = {
  register: (payload) => request(API.post("/auth/register", payload)),
  login: (payload) => request(API.post("/auth/login", payload)),
  logout: () => request(API.post("/auth/logout")),
  me: () => request(API.get("/auth/me")),
};

export const posts = {
  feed: (params = {}) => request(API.get(`/posts/feed${query(params)}`)),
  all: () => request(API.get("/posts/all")),
  byUser: (id) => request(API.get(`/posts/user/${id}`)),
  byId: (id) => request(API.get(`/posts/${id}`)),
  trendingTags: () => request(API.get("/posts/tags/trending")),
  create: (payload) => request(API.post("/posts/create", payload)),
  update: (id, payload) => request(API.put(`/posts/update/${id}`, payload)),
  remove: (id) => request(API.delete(`/posts/delete/${id}`)),
  like: (id) => request(API.put(`/posts/like/${id}`)),
  addComment: (id, payload) => request(API.put(`/posts/comment/${id}`, payload)),
  updateComment: (id, commentId, payload) =>
    request(API.put(`/posts/comment/${id}/${commentId}`, payload)),
  deleteComment: (id, commentId) =>
    request(API.delete(`/posts/comment/${id}/${commentId}`)),
};

export const projects = {
  all: (params = {}) => request(API.get(`/projects/all${query(params)}`)),
  byId: (id) => request(API.get(`/projects/${id}`)),
  create: (payload) => request(API.post("/projects/create", payload)),
  update: (id, payload) => request(API.put(`/projects/update/${id}`, payload)),
  remove: (id) => request(API.delete(`/projects/delete/${id}`)),
  apply: (id, payload) => request(API.post(`/projects/apply/${id}`, payload)),
  accept: (projectId, requestId) =>
    request(API.put(`/projects/accept/${projectId}/${requestId}`)),
  reject: (projectId, requestId) =>
    request(API.put(`/projects/reject/${projectId}/${requestId}`)),
  removeMember: (projectId, userId) =>
    request(API.delete(`/projects/remove-member/${projectId}/${userId}`)),
  like: (id) => request(API.put(`/projects/like/${id}`)),
  addComment: (id, payload) => request(API.post(`/projects/comment/${id}`, payload)),
  deleteComment: (id, commentId) =>
    request(API.delete(`/projects/comment/${id}/${commentId}`)),
};

export const questions = {
  list: (params = {}) => request(API.get(`/questions${query(params)}`)),
  byId: (id) => request(API.get(`/questions/${id}`)),
  create: (payload) => request(API.post("/questions", payload)),
  update: (id, payload) => request(API.put(`/questions/${id}`, payload)),
  remove: (id) => request(API.delete(`/questions/${id}`)),
  vote: (id) => request(API.put(`/questions/${id}/vote`)),
  addAnswer: (id, payload) => request(API.post(`/questions/${id}/answers`, payload)),
  voteAnswer: (id, answerId) =>
    request(API.put(`/questions/${id}/answers/${answerId}/vote`)),
  acceptAnswer: (id, answerId) =>
    request(API.put(`/questions/${id}/answers/${answerId}/accept`)),
  deleteAnswer: (id, answerId) =>
    request(API.delete(`/questions/${id}/answers/${answerId}`)),
};

export const users = {
  byId: (id) => request(API.get(`/user/${id}`)),
  updateProfile: (payload) => request(API.put("/user/update", payload)),
  follow: (id) => request(API.put(`/user/follow/${id}`)),
  unfollow: (id) => request(API.put(`/user/unfollow/${id}`)),
  followers: (id) => request(API.get(`/user/followers/${id}`)),
  following: (id) => request(API.get(`/user/following/${id}`)),
  bookmarks: () => request(API.get("/user/bookmarks")),
  toggleBookmark: (postId) => request(API.put(`/user/bookmarks/${postId}`)),
  all: (params = {}) => request(API.get(`/developers/all${query(params)}`)),
  suggestions: () => request(API.get("/developers/suggestions")),
  profile: (id) => request(API.get(`/developers/profile/${id}`)),
};

export const notifications = {
  my: () => request(API.get("/notifications/my")),
  unreadCount: () => request(API.get("/notifications/unread-count")),
  markRead: (id) => request(API.put(`/notifications/read/${id}`)),
  markAllRead: () => request(API.put("/notifications/read-all")),
  remove: (id) => request(API.delete(`/notifications/delete/${id}`)),
};

export const search = {
  global: (q, limit = 8) => request(API.get(`/search${query({ q, limit })}`)),
  users: (q) => request(API.get(`/search/users${query({ q })}`)),
};

export const meta = {
  overview: () => request(API.get("/meta/overview")),
};

export const upload = {
  file: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request(API.post("/upload/file", form));
  },
};

export const collab = {
  send: (payload) => request(API.post("/collab/send", payload)),
  my: () => request(API.get("/collab/my")),
  accept: (id) => request(API.put(`/collab/accept/${id}`)),
  reject: (id) => request(API.put(`/collab/reject/${id}`)),
};

export const health = () => request(API.get("/health"));
