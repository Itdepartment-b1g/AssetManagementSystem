// Logger utility for API requests
const IS_PRODUCTION = import.meta.env.PROD;
const ENABLE_API_LOGGING = !IS_PRODUCTION; // Disable in production

export const logger = {
  // API request logging
  apiRequest: (message: string, data?: any) => {
    if (ENABLE_API_LOGGING) {
      console.log(`🚀 ${message}`, data);
    }
  },

  // API response logging
  apiResponse: (message: string, data?: any) => {
    if (ENABLE_API_LOGGING) {
      console.log(`📊 ${message}`, data);
    }
  },

  // API URL logging
  apiUrl: (message: string, url?: string) => {
    if (ENABLE_API_LOGGING) {
      console.log(`📡 ${message}`, url);
    }
  },

  // Success logging
  success: (message: string, data?: any) => {
    if (ENABLE_API_LOGGING) {
      console.log(`✅ ${message}`, data);
    }
  },

  // Error logging (always enabled)
  error: (message: string, error?: any) => {
    console.error(`❌ ${message}`, error);
  },

  // Warning logging
  warn: (message: string, data?: any) => {
    if (ENABLE_API_LOGGING) {
      console.warn(`⚠️ ${message}`, data);
    }
  },

  // Info logging
  info: (message: string, data?: any) => {
    if (ENABLE_API_LOGGING) {
      console.info(`ℹ️ ${message}`, data);
    }
  }
};

export default logger; 