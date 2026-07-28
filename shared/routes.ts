export const api = {
  users: {
    me: { method: 'GET' as const, path: '/api/users/me' as const },
    updateRole: { method: 'POST' as const, path: '/api/users/role' as const },
  },
  reports: {
    list: { method: 'GET' as const, path: '/api/reports' as const },
    listMyReports: { method: 'GET' as const, path: '/api/reports/me' as const },
    listAvailableContracts: { method: 'GET' as const, path: '/api/reports/contracts' as const },
    get: { method: 'GET' as const, path: '/api/reports/:id' as const },
    create: { method: 'POST' as const, path: '/api/reports' as const },
    generateAi: { method: 'POST' as const, path: '/api/reports/generate' as const },
    updateStatus: { method: 'PATCH' as const, path: '/api/reports/:id/status' as const },
    assignContractor: { method: 'POST' as const, path: '/api/reports/:id/assign' as const },
    submitFeedback: { method: 'POST' as const, path: '/api/reports/:id/feedback' as const },
    updateProgress: { method: 'PATCH' as const, path: '/api/reports/:id/progress' as const },
    verifyBlockchain: { method: 'GET' as const, path: '/api/blockchain/verify' as const },
  },
  bids: {
    submit: { method: 'POST' as const, path: '/api/reports/:id/bids' as const },
    listForReport: { method: 'GET' as const, path: '/api/reports/:id/bids' as const },
    accept: { method: 'POST' as const, path: '/api/bids/:bidId/accept' as const },
    myBids: { method: 'GET' as const, path: '/api/bids/mine' as const },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) url = url.replace(`:${key}`, String(value));
    });
  }
  return url;
}
