import api from './api'

export const reviewService = {
  async submitReview(prUrl) {
    const response = await api.post('/api/reviews', { prUrl })
    return response.data
  },

  async getAllReviews() {
    const response = await api.get('/api/reviews')
    return response.data
  },

  async getReviewById(id) {
    const response = await api.get(`/api/reviews/${id}`)
    return response.data
  },

  async deleteReview(id) {
    const response = await api.delete(`/api/reviews/${id}`)
    return response.data
  },
}

export const notificationService = {
  async getUnreadNotifications() {
    const response = await api.get('/api/notifications')
    return response.data
  },

  async getUnreadCount() {
    const response = await api.get('/api/notifications/count')
    return response.data
  },

  async markAsRead(id) {
    const response = await api.put(`/api/notifications/${id}/read`)
    return response.data
  },
}
