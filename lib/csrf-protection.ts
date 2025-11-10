/**
 * CSRF Protection utilities for admin forms
 */

// Generate a random CSRF token
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Store CSRF token in session storage
export function storeCSRFToken(token: string): void {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('csrf_token', token);
  }
}

// Retrieve CSRF token from session storage
export function getCSRFToken(): string | null {
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem('csrf_token');
  }
  return null;
}

// Validate CSRF token
export function validateCSRFToken(token: string): boolean {
  const storedToken = getCSRFToken();
  return storedToken !== null && storedToken === token;
}

// Clear CSRF token
export function clearCSRFToken(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('csrf_token');
  }
}

// Generate and store a new CSRF token
export function initializeCSRFToken(): string {
  const token = generateCSRFToken();
  storeCSRFToken(token);
  return token;
}

// Hook for CSRF protection in React components
import { useEffect, useState } from 'react';

export function useCSRFProtection() {
  const [csrfToken, setCSRFToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Initialize CSRF token on component mount
    let token = getCSRFToken();
    if (!token) {
      token = initializeCSRFToken();
    }
    setCSRFToken(token);
    setIsReady(true);
  }, []);

  const refreshToken = () => {
    const newToken = initializeCSRFToken();
    setCSRFToken(newToken);
    return newToken;
  };

  const validateToken = (token: string) => {
    return validateCSRFToken(token);
  };

  return {
    csrfToken,
    isReady,
    refreshToken,
    validateToken
  };
}

// Add CSRF token to form data
export function addCSRFToken(formData: Record<string, any>): Record<string, any> {
  const token = getCSRFToken();
  if (token) {
    return {
      ...formData,
      _csrf: token
    };
  }
  return formData;
}

// Validate form submission with CSRF protection
export function validateFormSubmission(formData: Record<string, any>): boolean {
  const token = formData._csrf;
  if (!token || typeof token !== 'string') {
    console.warn('CSRF token missing from form submission');
    return false;
  }
  
  if (!validateCSRFToken(token)) {
    console.warn('Invalid CSRF token in form submission');
    return false;
  }
  
  return true;
}

// Enhanced form submission with CSRF protection
export async function secureFormSubmit<T>(
  submitFunction: (data: Record<string, any>) => Promise<T>,
  formData: Record<string, any>
): Promise<T> {
  // Add CSRF token to form data
  const secureData = addCSRFToken(formData);
  
  // Validate CSRF token
  if (!validateFormSubmission(secureData)) {
    throw new Error('CSRF validation failed');
  }
  
  // Submit the form
  return await submitFunction(secureData);
}