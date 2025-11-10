/**
 * Frontend input sanitization utilities for preventing XSS and other client-side attacks
 */

/**
 * Sanitize HTML content to prevent XSS attacks
 * @param input - Raw HTML string
 * @returns Sanitized HTML string
 */
export function sanitizeHtml(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  // Create a temporary div element to parse HTML
  const div = document.createElement('div');
  div.textContent = input; // This automatically escapes HTML
  return div.innerHTML;
}

/**
 * Sanitize plain text input by removing/escaping dangerous characters
 * @param input - Raw text input
 * @returns Sanitized text
 */
export function sanitizeText(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    // Remove null bytes
    .replace(/\0/g, '')
    // Remove control characters except newlines and tabs
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Limit length to prevent DoS
    .substring(0, 10000);
}

/**
 * Sanitize username input with strict validation
 * @param input - Raw username input
 * @returns Sanitized username
 */
export function sanitizeUsername(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    .toLowerCase()
    // Only allow alphanumeric, underscore, and hyphen
    .replace(/[^a-z0-9_-]/g, '')
    // Limit length
    .substring(0, 50);
}

/**
 * Sanitize password input (minimal sanitization to preserve special characters)
 * @param input - Raw password input
 * @returns Sanitized password
 */
export function sanitizePassword(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    // Remove null bytes and control characters
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Limit length
    .substring(0, 128);
}

/**
 * Sanitize EVM address input
 * @param input - Raw address input
 * @returns Sanitized address
 */
export function sanitizeEvmAddress(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    .toLowerCase()
    // Only allow hex characters and 0x prefix
    .replace(/[^0-9a-fx]/g, '')
    // Ensure proper length (42 characters for Ethereum addresses)
    .substring(0, 42);
}

/**
 * Sanitize search query input
 * @param input - Raw search query
 * @returns Sanitized search query
 */
export function sanitizeSearchQuery(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    // Remove dangerous characters but keep spaces and common punctuation
    .replace(/[<>'"&]/g, '')
    // Remove control characters
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Limit length
    .substring(0, 200);
}

/**
 * Sanitize form field names and IDs
 * @param input - Raw field name/ID
 * @returns Sanitized field name/ID
 */
export function sanitizeFieldName(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    // Only allow alphanumeric, underscore, and hyphen
    .replace(/[^a-zA-Z0-9_-]/g, '')
    // Limit length
    .substring(0, 100);
}

/**
 * Sanitize URL parameters
 * @param input - Raw URL parameter
 * @returns Sanitized URL parameter
 */
export function sanitizeUrlParam(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return encodeURIComponent(
    input
      .trim()
      // Remove control characters
      .replace(/[\x00-\x1F\x7F]/g, '')
      // Limit length
      .substring(0, 500)
  );
}

/**
 * Sanitize file names
 * @param input - Raw file name
 * @returns Sanitized file name
 */
export function sanitizeFileName(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    // Remove path traversal attempts
    .replace(/\.\./g, '')
    .replace(/[\/\\]/g, '')
    // Remove dangerous characters
    .replace(/[<>:"|?*]/g, '')
    // Remove control characters
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Limit length
    .substring(0, 255);
}

/**
 * Validate and sanitize MongoDB ObjectId
 * @param input - Raw ObjectId input
 * @returns Sanitized ObjectId or null if invalid
 */
export function sanitizeObjectId(input: string): string | null {
  if (typeof input !== 'string') {
    return null;
  }
  
  const sanitized = input
    .trim()
    // Only allow hex characters
    .replace(/[^0-9a-fA-F]/g, '')
    // Ensure proper length (24 characters for MongoDB ObjectId)
    .substring(0, 24);
  
  // Return null if not exactly 24 characters
  return sanitized.length === 24 ? sanitized : null;
}

/**
 * Sanitize numeric input
 * @param input - Raw numeric input
 * @returns Sanitized number string
 */
export function sanitizeNumeric(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    // Only allow digits, decimal point, and minus sign
    .replace(/[^0-9.-]/g, '')
    // Limit length
    .substring(0, 20);
}

/**
 * Sanitize pagination parameters
 * @param page - Raw page number
 * @param limit - Raw limit number
 * @returns Sanitized pagination parameters
 */
export function sanitizePagination(page?: string | number, limit?: string | number) {
  const sanitizedPage = Math.max(1, parseInt(String(page || 1), 10) || 1);
  const sanitizedLimit = Math.min(100, Math.max(1, parseInt(String(limit || 10), 10) || 10));
  
  return {
    page: sanitizedPage,
    limit: sanitizedLimit
  };
}

/**
 * Sanitize role input
 * @param input - Raw role input
 * @returns Sanitized role or null if invalid
 */
export function sanitizeRole(input: string): 'admin' | 'super' | null {
  if (typeof input !== 'string') {
    return null;
  }
  
  const sanitized = input.trim().toLowerCase();
  return sanitized === 'admin' || sanitized === 'super' ? sanitized as 'admin' | 'super' : null;
}

/**
 * Sanitize status input
 * @param input - Raw status input
 * @param validStatuses - Array of valid status values
 * @returns Sanitized status or null if invalid
 */
export function sanitizeStatus(input: string, validStatuses: string[]): string | null {
  if (typeof input !== 'string') {
    return null;
  }
  
  const sanitized = input.trim().toLowerCase();
  return validStatuses.includes(sanitized) ? sanitized : null;
}

/**
 * Comprehensive form data sanitization
 * @param formData - Raw form data object
 * @returns Sanitized form data object
 */
export function sanitizeFormData(formData: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(formData)) {
    const sanitizedKey = sanitizeFieldName(key);
    
    if (sanitizedKey) {
      if (typeof value === 'string') {
        sanitized[sanitizedKey] = sanitizeText(value);
      } else if (typeof value === 'number') {
        sanitized[sanitizedKey] = value;
      } else if (typeof value === 'boolean') {
        sanitized[sanitizedKey] = value;
      } else if (Array.isArray(value)) {
        sanitized[sanitizedKey] = value.map(item => 
          typeof item === 'string' ? sanitizeText(item) : item
        );
      } else if (value && typeof value === 'object') {
        sanitized[sanitizedKey] = sanitizeFormData(value);
      }
    }
  }
  
  return sanitized;
}