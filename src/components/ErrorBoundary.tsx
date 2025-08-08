import React from 'react';
import { ErrorBoundary as ReactErrorBoundary, FallbackProps } from 'react-error-boundary';
import { toast } from 'react-hot-toast';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<FallbackProps>;
}

/**
 * Custom fallback component for error boundary
 */
function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  // Log error for debugging
  console.error('Error caught by ErrorBoundary:', error);

  // Show toast notification
  toast.error('Something went wrong. Please try refreshing the page.', {
    duration: 5000,
    id: 'error-boundary',
  });

  return (
    <div className="error-boundary">
      <div className="error-content">
        <div className="error-icon">⚠️</div>
        <h2>Oops! Something went wrong</h2>
        <p>We're sorry, but something unexpected happened. Please try refreshing the page.</p>
        
        {process.env.NODE_ENV === 'development' && (
          <details className="error-details">
            <summary>Error Details (Development)</summary>
            <pre>{error.message}</pre>
            <pre>{error.stack}</pre>
          </details>
        )}
        
        <div className="error-actions">
          <button 
            onClick={resetErrorBoundary}
            className="retry-button"
          >
            Try Again
          </button>
          <button 
            onClick={() => window.location.reload()}
            className="refresh-button"
          >
            Refresh Page
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Error handler function for the error boundary
 */
function handleError(error: Error, errorInfo: React.ErrorInfo) {
  // Log error details
  console.error('Error Boundary caught an error:', error);
  console.error('Error Info:', errorInfo);
  
  // In production, you would send this to your error reporting service
  // Example: Sentry.captureException(error, { extra: errorInfo });
  
  // Show user-friendly toast notification
  toast.error('An error occurred. Please try again.', {
    duration: 4000,
    id: 'error-boundary-toast',
  });
}

/**
 * Main Error Boundary component
 */
export function ErrorBoundary({ children, fallback }: ErrorBoundaryProps) {
  return (
    <ReactErrorBoundary
      FallbackComponent={fallback || ErrorFallback}
      onError={handleError}
      onReset={() => {
        // Clear any error state when reset is called
        console.log('Error boundary reset');
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}

/**
 * Hook for throwing errors from components
 * Useful for testing error boundaries
 */
export function useErrorThrower() {
  return (error: Error) => {
    throw error;
  };
}

/**
 * Component for testing error boundaries
 */
export function ErrorThrower({ message = 'Test error' }: { message?: string }) {
  throw new Error(message);
}
