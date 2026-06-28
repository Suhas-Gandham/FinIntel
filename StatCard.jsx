import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8001',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('finintel_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If token expires, redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('finintel_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api