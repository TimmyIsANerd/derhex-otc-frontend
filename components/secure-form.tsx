"use client";

import { ReactNode, FormEvent, useState } from "react";
import { useCSRFProtection } from "@/lib/csrf-protection";
import { sanitizeFormData } from "@/lib/sanitization";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Shield } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SecureFormProps {
  children: ReactNode;
  onSubmit: (data: Record<string, any>) => Promise<void> | void;
  className?: string;
  submitText?: string;
  isLoading?: boolean;
  disabled?: boolean;
  requireCSRF?: boolean;
  sanitizeInputs?: boolean;
}

/**
 * Secure form component with CSRF protection and input sanitization
 */
export default function SecureForm({
  children,
  onSubmit,
  className = "",
  submitText = "Submit",
  isLoading = false,
  disabled = false,
  requireCSRF = true,
  sanitizeInputs = true
}: SecureFormProps) {
  const { csrfToken, isReady, validateToken } = useCSRFProtection();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Extract form data
      const formData = new FormData(event.currentTarget);
      const data: Record<string, any> = {};
      
      formData.forEach((value, key) => {
        data[key] = value;
      });

      // Sanitize inputs if enabled
      const processedData = sanitizeInputs ? sanitizeFormData(data) : data;

      // Add CSRF token if required
      if (requireCSRF) {
        if (!csrfToken) {
          throw new Error('CSRF token not available');
        }
        
        processedData._csrf = csrfToken;
        
        // Validate CSRF token
        if (!validateToken(csrfToken)) {
          throw new Error('CSRF validation failed');
        }
      }

      // Submit the form
      await onSubmit(processedData);
    } catch (error: any) {
      console.error('Form submission error:', error);
      setError(error.message || 'An error occurred while submitting the form');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading state while CSRF token is being initialized
  if (requireCSRF && !isReady) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Shield className="h-4 w-4 animate-pulse" />
          Initializing security...
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      {/* CSRF Token Hidden Field */}
      {requireCSRF && csrfToken && (
        <input type="hidden" name="_csrf" value={csrfToken} />
      )}
      
      {/* Error Display */}
      {error && (
        <Alert className="mb-4 border-red-800 bg-red-900/20">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-red-300">
            {error}
          </AlertDescription>
        </Alert>
      )}
      
      {/* Form Content */}
      {children}
      
      {/* Submit Button */}
      <div className="flex justify-end pt-4">
        <Button
          type="submit"
          disabled={disabled || isLoading || isSubmitting}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting || isLoading ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Processing...
            </>
          ) : (
            submitText
          )}
        </Button>
      </div>
    </form>
  );
}

/**
 * Secure input component with built-in sanitization
 */
interface SecureInputProps {
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  sanitizer?: (value: string) => string;
  validator?: (value: string) => string | null;
  maxLength?: number;
  pattern?: string;
  autoComplete?: string;
}

export function SecureInput({
  name,
  type = "text",
  placeholder,
  required = false,
  className = "",
  sanitizer,
  validator,
  maxLength,
  pattern,
  autoComplete
}: SecureInputProps) {
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = event.target.value;
    
    // Apply sanitizer if provided
    if (sanitizer) {
      newValue = sanitizer(newValue);
    }
    
    // Apply validator if provided
    if (validator) {
      const validationError = validator(newValue);
      setError(validationError);
    } else {
      setError(null);
    }
    
    setValue(newValue);
  };

  return (
    <div className="space-y-1">
      <input
        type={type}
        name={name}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        pattern={pattern}
        autoComplete={autoComplete}
        className={`
          w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-white 
          placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 
          focus:ring-blue-500 disabled:opacity-50
          ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
          ${className}
        `}
      />
      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}
    </div>
  );
}

/**
 * Secure textarea component with built-in sanitization
 */
interface SecureTextareaProps {
  name: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  sanitizer?: (value: string) => string;
  validator?: (value: string) => string | null;
  maxLength?: number;
  rows?: number;
}

export function SecureTextarea({
  name,
  placeholder,
  required = false,
  className = "",
  sanitizer,
  validator,
  maxLength,
  rows = 3
}: SecureTextareaProps) {
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    let newValue = event.target.value;
    
    // Apply sanitizer if provided
    if (sanitizer) {
      newValue = sanitizer(newValue);
    }
    
    // Apply validator if provided
    if (validator) {
      const validationError = validator(newValue);
      setError(validationError);
    } else {
      setError(null);
    }
    
    setValue(newValue);
  };

  return (
    <div className="space-y-1">
      <textarea
        name={name}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        rows={rows}
        className={`
          w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-white 
          placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 
          focus:ring-blue-500 disabled:opacity-50 resize-vertical
          ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
          ${className}
        `}
      />
      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}
    </div>
  );
}