// Express 4 không tự bắt lỗi của hàm async: chuyển lỗi cho errorHandler để server không sập
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
