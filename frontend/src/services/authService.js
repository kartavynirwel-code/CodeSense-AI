import api from './api'

export const authService = {
  async login(email, password) {
    const response = await api.post('/api/auth/login', { email, password })
    return response.data
  },

  async register(name, email, password, githubUsername) {
    const response = await api.post('/api/auth/register', {
      name,
      email,
      password,
      githubUsername,
    })
    return response.data
  },

  async getProfile() {
    const response = await api.get('/api/auth/profile')
    return response.data
  },
}
