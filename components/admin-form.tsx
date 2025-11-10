"use client"

import { useState, useEffect, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Schema for creating new admin
const createAdminSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be less than 100 characters"),
  role: z.enum(["admin", "super"], {
    required_error: "Please select a role",
  }),
  evmAddress: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? v : undefined))
    .refine((v) => !v || /^0x[a-fA-F0-9]{40}$/.test(v), {
      message: "Invalid wallet address",
    }),
});

// Schema for editing existing admin
const editAdminSchema = z.object({
  role: z.enum(["admin", "super"], {
    required_error: "Please select a role",
  }),
  password: z
    .string()
    .optional()
    .refine((val) => !val || val.length >= 6, {
      message: "Password must be at least 6 characters if provided",
    }),
});

export type CreateAdminFormValues = z.infer<typeof createAdminSchema>;
export type EditAdminFormValues = z.infer<typeof editAdminSchema>;

// Password strength indicator component with accessibility enhancements
const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const getStrength = (password: string) => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getStrength(password);
  const getStrengthText = () => {
    if (strength <= 2) return "Weak";
    if (strength <= 4) return "Medium";
    return "Strong";
  };

  const getStrengthColor = () => {
    if (strength <= 2) return "bg-red-500";
    if (strength <= 4) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getStrengthPercentage = () => (strength / 6) * 100;

  if (!password) return null;

  const strengthText = getStrengthText();
  const strengthPercentage = getStrengthPercentage();

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2">
        <div 
          className="flex-1 bg-gray-200 rounded-full h-2"
          role="progressbar"
          aria-valuenow={strength}
          aria-valuemin={0}
          aria-valuemax={6}
          aria-label={`Password strength: ${strengthText}`}
        >
          <div
            className={`h-2 rounded-full transition-all duration-300 ${getStrengthColor()}`}
            style={{ width: `${strengthPercentage}%` }}
          />
        </div>
        <span 
          className="text-xs text-muted-foreground"
          aria-label={`Password strength is ${strengthText.toLowerCase()}`}
        >
          {strengthText}
        </span>
      </div>
      <div className="sr-only">
        Password strength requirements: Use at least 6 characters, include uppercase and lowercase letters, numbers, and special characters for a strong password.
      </div>
    </div>
  );
};

// Role selector component with enhanced accessibility
const RoleSelector = ({ 
  value, 
  onValueChange, 
  disabled = false,
  id,
  "aria-describedby": ariaDescribedBy
}: { 
  value: string; 
  onValueChange: (value: string) => void; 
  disabled?: boolean;
  id?: string;
  "aria-describedby"?: string;
}) => (
  <Select
    onValueChange={onValueChange}
    value={value}
    disabled={disabled}
  >
    <SelectTrigger 
      id={id}
      aria-label="Select admin role"
      aria-describedby={ariaDescribedBy}
      aria-required="true"
    >
      <SelectValue placeholder="Select a role" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="admin">
        <div className="flex flex-col">
          <span>Admin</span>
          <span className="text-xs text-muted-foreground">
            Standard administrative access
          </span>
        </div>
      </SelectItem>
      <SelectItem value="super">
        <div className="flex flex-col">
          <span>Super Admin</span>
          <span className="text-xs text-muted-foreground">
            Full administrative access including user management
          </span>
        </div>
      </SelectItem>
    </SelectContent>
  </Select>
);

// Password field with show/hide toggle and enhanced accessibility
const PasswordField = ({ 
  value, 
  onChange, 
  placeholder, 
  disabled = false,
  showStrengthIndicator = false,
  required = false,
  "aria-describedby": ariaDescribedBy,
  id
}: { 
  value: string; 
  onChange: (value: string) => void; 
  placeholder: string; 
  disabled?: boolean;
  showStrengthIndicator?: boolean;
  required?: boolean;
  "aria-describedby"?: string;
  id?: string;
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const passwordId = id || "password-input";
  const toggleId = `${passwordId}-toggle`;
  const strengthId = `${passwordId}-strength`;

  // Combine aria-describedby with strength indicator if present
  const combinedAriaDescribedBy = [
    ariaDescribedBy,
    showStrengthIndicator ? strengthId : null
  ].filter(Boolean).join(" ");

  return (
    <div>
      <div className="relative">
        <Input
          id={passwordId}
          type={showPassword ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
          aria-describedby={combinedAriaDescribedBy || undefined}
          aria-invalid={required && !value ? "true" : "false"}
          autoComplete={required ? "new-password" : "current-password"}
        />
        <Button
          id={toggleId}
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
          onClick={() => setShowPassword(!showPassword)}
          disabled={disabled}
          aria-label={showPassword ? "Hide password" : "Show password"}
          aria-controls={passwordId}
          aria-pressed={showPassword}
          tabIndex={0}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      {showStrengthIndicator && (
        <div id={strengthId} aria-live="polite">
          <PasswordStrengthIndicator password={value} />
        </div>
      )}
    </div>
  );
};

interface AdminFormProps {
  mode: 'create' | 'edit';
  initialValues?: {
    username?: string;
    role?: 'admin' | 'super';
  };
  onSubmit: (data: CreateAdminFormValues | EditAdminFormValues) => Promise<void>;
  isLoading?: boolean;
  children?: React.ReactNode;
  autoFocus?: boolean;
}

// Hook for keyboard navigation and focus management
const useKeyboardNavigation = (formRef: React.RefObject<HTMLFormElement>) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!formRef.current) return;

    const focusableElements = formRef.current.querySelectorAll(
      'input:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])'
    );
    
    const focusableArray = Array.from(focusableElements) as HTMLElement[];
    const currentIndex = focusableArray.indexOf(document.activeElement as HTMLElement);

    if (event.key === 'ArrowDown' && event.ctrlKey) {
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % focusableArray.length;
      focusableArray[nextIndex]?.focus();
    } else if (event.key === 'ArrowUp' && event.ctrlKey) {
      event.preventDefault();
      const prevIndex = currentIndex === 0 ? focusableArray.length - 1 : currentIndex - 1;
      focusableArray[prevIndex]?.focus();
    }
  }, [formRef]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};

export default function AdminForm({
  mode,
  initialValues,
  onSubmit,
  isLoading = false,
  children,
  autoFocus = true,
}: AdminFormProps) {
  const schema = mode === 'create' ? createAdminSchema : editAdminSchema;
  const formRef = useRef<HTMLFormElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: mode === 'create' 
      ? {
          username: initialValues?.username || "",
          password: "",
          role: initialValues?.role || "admin",
        }
      : {
          role: initialValues?.role || "admin",
          password: "",
        },
  });

  const watchedPassword = form.watch("password");

  // Enable keyboard navigation
  useKeyboardNavigation(formRef);

  // Enable accessibility testing in development
  useAccessibilityTesting();

  // Auto-focus first field when form loads
  useEffect(() => {
    if (autoFocus && firstFieldRef.current && !isLoading) {
      const timer = setTimeout(() => {
        firstFieldRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [autoFocus, isLoading]);

  // Reset form when initial values change (for edit mode)
  useEffect(() => {
    if (mode === 'edit' && initialValues) {
      form.reset({
        role: initialValues.role || "admin",
        password: "",
      });
    }
  }, [initialValues, form, mode]);

  const handleSubmit = async (data: any) => {
    try {
      await onSubmit(data);
    } catch (error) {
      // Focus first field with error
      const firstErrorField = formRef.current?.querySelector('[aria-invalid="true"]') as HTMLElement;
      if (firstErrorField) {
        firstErrorField.focus();
      }
    }
  };

  return (
    <Form {...form}>
      <div>
        <SkipLink targetId="admin-form-submit">Skip to submit button</SkipLink>
        <form 
          ref={formRef}
          onSubmit={form.handleSubmit(handleSubmit)} 
          className="space-y-4"
          noValidate
          role="form"
          aria-label={`${mode === 'create' ? 'Create' : 'Edit'} admin form`}
        >
        {mode === 'create' && (
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="username">Username</FormLabel>
                <FormControl>
                  <Input
                    ref={firstFieldRef}
                    id="username"
                    placeholder="Enter username"
                    disabled={isLoading}
                    aria-describedby="username-error"
                    aria-invalid={!!form.formState.errors.username}
                    {...field}
                  />
                </FormControl>
                <FormMessage id="username-error" />
              </FormItem>
            )}
          />
        )}

        {mode === 'edit' && initialValues?.username && (
          <FormItem>
            <FormLabel htmlFor="readonly-username">Username</FormLabel>
            <FormControl>
              <Input
                ref={mode === 'edit' ? firstFieldRef : undefined}
                id="readonly-username"
                value={initialValues.username}
                disabled
                className="bg-muted"
                aria-describedby="readonly-username-description"
                tabIndex={-1}
              />
            </FormControl>
            <FormDescription id="readonly-username-description">
              Username cannot be changed after creation
            </FormDescription>
          </FormItem>
        )}

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="role">Role</FormLabel>
              <FormControl>
                <div ref={mode === 'edit' ? firstFieldRef : undefined}>
                  <RoleSelector
                    id="role"
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isLoading}
                    aria-describedby="role-error"
                  />
                </div>
              </FormControl>
              <FormMessage id="role-error" />
            </FormItem>
          )}
        />

        {mode === 'create' && (
          <FormField
            control={form.control}
            name="evmAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="evmAddress">Wallet Address (optional)</FormLabel>
                <FormControl>
                  <Input
                    id="evmAddress"
                    placeholder="0x..."
                    disabled={isLoading}
                    aria-describedby="evmAddress-error"
                    aria-invalid={!!form.formState.errors.evmAddress}
                    {...field}
                  />
                </FormControl>
                <FormDescription>Provide the admin's wallet to grant on-chain factory admin privileges automatically.</FormDescription>
                <FormMessage id="evmAddress-error" />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="password">
                {mode === 'create' ? 'Password' : 'New Password (Optional)'}
              </FormLabel>
              <FormControl>
                <PasswordField
                  id="password"
                  value={field.value || ""}
                  onChange={field.onChange}
                  placeholder={
                    mode === 'create' 
                      ? "Enter password" 
                      : "Leave empty to keep current password"
                  }
                  disabled={isLoading}
                  showStrengthIndicator={true}
                  required={mode === 'create'}
                  aria-describedby={mode === 'edit' ? "password-error password-description" : "password-error"}
                />
              </FormControl>
              {mode === 'edit' && (
                <FormDescription id="password-description">
                  Only provide a password if you want to change it
                </FormDescription>
              )}
              <FormMessage id="password-error" />
            </FormItem>
          )}
        />

        {children && (
          <div id="admin-form-submit">
            {children}
          </div>
        )}
      </form>
      </div>
    </Form>
  );
}

// Skip link component for keyboard navigation
const SkipLink = ({ targetId, children }: { targetId: string; children: React.ReactNode }) => (
  <a
    href={`#${targetId}`}
    className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:text-sm"
    onFocus={(e) => {
      // Ensure the target element exists and is focusable
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        target.focus();
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }}
  >
    {children}
  </a>
);

// Accessibility testing utility (development only)
const useAccessibilityTesting = (enabled: boolean = process.env.NODE_ENV === 'development') => {
  useEffect(() => {
    if (!enabled) return;

    const checkAccessibility = () => {
      const form = document.querySelector('[role="form"]');
      if (!form) return;

      // Check for missing labels
      const inputs = form.querySelectorAll('input, select, textarea');
      inputs.forEach((input) => {
        const hasLabel = input.getAttribute('aria-label') || 
                        input.getAttribute('aria-labelledby') ||
                        form.querySelector(`label[for="${input.id}"]`);
        if (!hasLabel) {
          console.warn('Accessibility: Input missing label', input);
        }
      });

      // Check for missing error descriptions
      const errorElements = form.querySelectorAll('[aria-invalid="true"]');
      errorElements.forEach((element) => {
        const hasErrorDescription = element.getAttribute('aria-describedby');
        if (!hasErrorDescription) {
          console.warn('Accessibility: Invalid element missing error description', element);
        }
      });
    };

    const timer = setTimeout(checkAccessibility, 1000);
    return () => clearTimeout(timer);
  }, [enabled]);
};

// Export individual components for reuse
export { PasswordStrengthIndicator, RoleSelector, PasswordField, SkipLink };
export { createAdminSchema, editAdminSchema, useAccessibilityTesting };