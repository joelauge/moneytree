import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { toast } from 'react-hot-toast';

// Create axios instance with default configuration
const apiClient: AxiosInstance = axios.create({
  timeout: 10000, // 10 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Log request in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    }
    
    // Add any authentication headers here if needed
    // Example: config.headers.Authorization = `Bearer ${getToken()}`;
    
    return config;
  },
  (error: AxiosError) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Log successful response in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Response: ${response.status} ${response.config.url}`);
    }
    
    return response;
  },
  (error: AxiosError) => {
    // Handle different types of errors
    handleApiError(error);
    return Promise.reject(error);
  }
);

/**
 * Handle API errors and show appropriate user feedback
 */
function handleApiError(error: AxiosError) {
  const { response, request, message } = error;
  
  // Log error for debugging
  console.error('API Error:', {
    status: response?.status,
    statusText: response?.statusText,
    url: response?.config?.url,
    message: message,
    data: response?.data,
  });

  // Network error (no response received)
  if (!response) {
    if (request) {
      // Request was made but no response received
      toast.error('Network error. Please check your connection and try again.', {
        duration: 5000,
        id: 'network-error',
      });
    } else {
      // Request setup error
      toast.error('Failed to send request. Please try again.', {
        duration: 4000,
        id: 'request-error',
      });
    }
    return;
  }

  // Handle specific HTTP status codes
  switch (response.status) {
    case 400:
      toast.error('Invalid request. Please check your input and try again.', {
        duration: 4000,
        id: 'bad-request',
      });
      break;
      
    case 401:
      toast.error('Authentication required. Please log in again.', {
        duration: 4000,
        id: 'unauthorized',
      });
      // Optionally redirect to login
      // window.location.href = '/login';
      break;
      
    case 403:
      toast.error('Access denied. You don\'t have permission to perform this action.', {
        duration: 4000,
        id: 'forbidden',
      });
      break;
      
    case 404:
      toast.error('Resource not found. Please check the URL and try again.', {
        duration: 4000,
        id: 'not-found',
      });
      break;
      
    case 429:
      toast.error('Too many requests. Please wait a moment and try again.', {
        duration: 6000,
        id: 'rate-limit',
      });
      break;
      
    case 500:
      toast.error('Server error. Please try again later.', {
        duration: 5000,
        id: 'server-error',
      });
      break;
      
    case 502:
    case 503:
    case 504:
      toast.error('Service temporarily unavailable. Please try again later.', {
        duration: 5000,
        id: 'service-unavailable',
      });
      break;
      
    default:
      // Generic error message for other status codes
      toast.error('An error occurred. Please try again.', {
        duration: 4000,
        id: 'generic-error',
      });
  }
}

/**
 * Retry configuration for failed requests
 */
const retryConfig = {
  retries: 3,
  retryDelay: 1000,
  retryCondition: (error: AxiosError) => {
    // Retry on network errors or 5xx server errors
    return !error.response || (error.response.status >= 500 && error.response.status < 600);
  },
};

/**
 * Create a retry wrapper for API calls
 */
export function withRetry<T>(
  apiCall: () => Promise<T>,
  retries: number = retryConfig.retries,
  delay: number = retryConfig.retryDelay
): Promise<T> {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    
    const attempt = async () => {
      try {
        const result = await apiCall();
        resolve(result);
      } catch (error) {
        attempts++;
        
        if (attempts <= retries && retryConfig.retryCondition(error as AxiosError)) {
          console.log(`Retrying request (attempt ${attempts}/${retries})...`);
          setTimeout(attempt, delay * attempts); // Exponential backoff
        } else {
          reject(error);
        }
      }
    };
    
    attempt();
  });
}

/**
 * API client with automatic retry functionality
 */
export const apiClientWithRetry = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    withRetry(() => apiClient.get<T>(url, config)),
    
  post: <T>(url: string, data?: any, config?: AxiosRequestConfig) =>
    withRetry(() => apiClient.post<T>(url, data, config)),
    
  put: <T>(url: string, data?: any, config?: AxiosRequestConfig) =>
    withRetry(() => apiClient.put<T>(url, data, config)),
    
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    withRetry(() => apiClient.delete<T>(url, config)),
    
  patch: <T>(url: string, data?: any, config?: AxiosRequestConfig) =>
    withRetry(() => apiClient.patch<T>(url, data, config)),
};

// Export the base client for direct use
export default apiClient;

// Export types for convenience
export type { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError };
