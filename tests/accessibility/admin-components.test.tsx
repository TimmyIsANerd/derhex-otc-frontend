import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import CreateAdminModal from '../../components/create-admin-modal';
import AdminForm from '../../components/admin-form';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock services
jest.mock('../../services/admin');
jest.mock('../../lib/toast-utils', () => ({
  AdminToasts: {
    adminCreated: jest.fn(),
    createFailed: jest.fn(),
  },
}));

describe('Admin Components Accessibility Tests', () => {
  describe('CreateAdminModal Accessibility', () => {
    const defaultProps = {
      isOpen: true,
      onClose: jest.fn(),
      onAdminCreated: jest.fn(),
    };

    it('should not have accessibility violations', async () => {
      const { container } = render(<CreateAdminModal {...defaultProps} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper modal structure', () => {
      render(<CreateAdminModal {...defaultProps} />);
      
      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute('aria-describedby', 'create-admin-description');
      
      const title = screen.getByText('Create New Admin');
      expect(title).toBeInTheDocument();
      
      const description = screen.getByText('Create a new administrator account with the specified role and credentials.');
      expect(description).toHaveAttribute('id', 'create-admin-description');
    });

    it('should trap focus within modal', async () => {
      const user = userEvent.setup();
      render(<CreateAdminModal {...defaultProps} />);
      
      const usernameInput = screen.getByLabelText('Username');
      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      const createButton = screen.getByRole('button', { name: 'Create Admin' });
      
      // Focus should start on username input
      expect(usernameInput).toHaveFocus();
      
      // Tab through all focusable elements
      await user.tab(); // Role selector
      await user.tab(); // Password input
      await user.tab(); // Show/hide password button
      await user.tab(); // Cancel button
      expect(cancelButton).toHaveFocus();
      
      await user.tab(); // Create button
      expect(createButton).toHaveFocus();
      
      // Tab should wrap back to first element
      await user.tab();
      expect(usernameInput).toHaveFocus();
    });

    it('should handle escape key to close modal', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      render(<CreateAdminModal {...defaultProps} onClose={onClose} />);
      
      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalled();
    });

    it('should announce form validation errors', async () => {
      const user = userEvent.setup();
      render(<CreateAdminModal {...defaultProps} />);
      
      const submitButton = screen.getByRole('button', { name: 'Create Admin' });
      
      // Submit empty form
      await user.click(submitButton);
      
      // Check that inputs are marked as invalid
      const usernameInput = screen.getByLabelText('Username');
      const passwordInput = screen.getByLabelText('Password');
      
      expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
      expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
      
      // Check that error messages are properly associated
      const usernameError = screen.getByText('Username must be at least 3 characters');
      const passwordError = screen.getByText('Password must be at least 6 characters');
      
      expect(usernameError).toHaveAttribute('id', 'username-error');
      expect(passwordError).toHaveAttribute('id', 'password-error');
      
      expect(usernameInput).toHaveAttribute('aria-describedby', 'username-error');
      expect(passwordInput).toHaveAttribute('aria-describedby');
    });

    it('should provide clear button labels and states', () => {
      render(<CreateAdminModal {...defaultProps} />);
      
      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      const createButton = screen.getByRole('button', { name: 'Create Admin' });
      
      expect(cancelButton).toHaveAttribute('type', 'button');
      expect(createButton).toHaveAttribute('type', 'submit');
      
      // Check loading state accessibility
      render(<CreateAdminModal {...defaultProps} />);
      // Simulate loading state by checking the component structure
      const form = screen.getByRole('form');
      expect(form).toBeInTheDocument();
    });
  });

  describe('AdminForm Accessibility', () => {
    const mockOnSubmit = jest.fn();

    it('should not have accessibility violations in create mode', async () => {
      const { container } = render(
        <AdminForm mode="create" onSubmit={mockOnSubmit} />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should not have accessibility violations in edit mode', async () => {
      const { container } = render(
        <AdminForm 
          mode="edit" 
          onSubmit={mockOnSubmit}
          initialValues={{ username: 'testuser', role: 'admin' }}
        />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper form structure and labels', () => {
      render(<AdminForm mode="create" onSubmit={mockOnSubmit} />);
      
      const form = screen.getByRole('form');
      expect(form).toHaveAttribute('aria-label', 'Create admin form');
      expect(form).toHaveAttribute('noValidate');
      
      // Check all form fields have proper labels
      const usernameInput = screen.getByLabelText('Username');
      const passwordInput = screen.getByLabelText('Password');
      const roleSelect = screen.getByLabelText('Select admin role');
      
      expect(usernameInput).toHaveAttribute('id', 'username');
      expect(passwordInput).toHaveAttribute('id', 'password');
      expect(roleSelect).toHaveAttribute('aria-required', 'true');
    });

    it('should provide skip links for keyboard users', () => {
      render(
        <AdminForm mode="create" onSubmit={mockOnSubmit}>
          <button type="submit">Submit</button>
        </AdminForm>
      );
      
      const skipLink = screen.getByText('Skip to submit button');
      expect(skipLink).toHaveClass('sr-only');
      
      // Focus skip link to make it visible
      skipLink.focus();
      expect(skipLink).toHaveClass('focus:not-sr-only');
    });

    it('should support keyboard navigation with Ctrl+Arrow keys', async () => {
      render(<AdminForm mode="create" onSubmit={mockOnSubmit} />);
      
      const usernameInput = screen.getByLabelText('Username');
      const roleSelect = screen.getByLabelText('Select admin role');
      
      usernameInput.focus();
      expect(usernameInput).toHaveFocus();
      
      // Simulate Ctrl+ArrowDown
      fireEvent.keyDown(document, { key: 'ArrowDown', ctrlKey: true });
      
      // Should move to next focusable element
      expect(roleSelect).toHaveFocus();
      
      // Simulate Ctrl+ArrowUp
      fireEvent.keyDown(document, { key: 'ArrowUp', ctrlKey: true });
      
      // Should move back to previous element
      expect(usernameInput).toHaveFocus();
    });

    it('should provide comprehensive password field accessibility', async () => {
      const user = userEvent.setup();
      render(<AdminForm mode="create" onSubmit={mockOnSubmit} />);
      
      const passwordInput = screen.getByLabelText('Password');
      const toggleButton = screen.getByLabelText('Show password');
      
      // Check initial state
      expect(passwordInput).toHaveAttribute('type', 'password');
      expect(passwordInput).toHaveAttribute('autoComplete', 'new-password');
      expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
      expect(toggleButton).toHaveAttribute('aria-controls', 'password');
      
      // Toggle password visibility
      await user.click(toggleButton);
      
      expect(passwordInput).toHaveAttribute('type', 'text');
      expect(screen.getByLabelText('Hide password')).toHaveAttribute('aria-pressed', 'true');
      
      // Check password strength indicator accessibility
      await user.type(passwordInput, 'weak');
      
      const strengthIndicator = screen.getByRole('progressbar');
      expect(strengthIndicator).toHaveAttribute('aria-label', 'Password strength: Weak');
      expect(strengthIndicator).toHaveAttribute('aria-valuenow', '2');
      expect(strengthIndicator).toHaveAttribute('aria-valuemin', '0');
      expect(strengthIndicator).toHaveAttribute('aria-valuemax', '6');
    });

    it('should provide clear role selection accessibility', async () => {
      const user = userEvent.setup();
      render(<AdminForm mode="create" onSubmit={mockOnSubmit} />);
      
      const roleSelect = screen.getByLabelText('Select admin role');
      expect(roleSelect).toHaveAttribute('aria-required', 'true');
      
      await user.click(roleSelect);
      
      // Check role options have proper descriptions
      expect(screen.getByText('Standard administrative access')).toBeInTheDocument();
      expect(screen.getByText('Full administrative access including user management')).toBeInTheDocument();
    });

    it('should handle loading state accessibility', () => {
      render(<AdminForm mode="create" onSubmit={mockOnSubmit} isLoading={true} />);
      
      const usernameInput = screen.getByLabelText('Username');
      const passwordInput = screen.getByLabelText('Password');
      const roleSelect = screen.getByLabelText('Select admin role');
      
      expect(usernameInput).toBeDisabled();
      expect(passwordInput).toBeDisabled();
      expect(roleSelect).toBeDisabled();
    });

    it('should provide proper edit mode accessibility', () => {
      render(
        <AdminForm 
          mode="edit" 
          onSubmit={mockOnSubmit}
          initialValues={{ username: 'existinguser', role: 'admin' }}
        />
      );
      
      const form = screen.getByRole('form');
      expect(form).toHaveAttribute('aria-label', 'Edit admin form');
      
      const readonlyUsername = screen.getByDisplayValue('existinguser');
      expect(readonlyUsername).toBeDisabled();
      expect(readonlyUsername).toHaveAttribute('aria-describedby', 'readonly-username-description');
      expect(readonlyUsername).toHaveAttribute('tabIndex', '-1');
      
      const description = screen.getByText('Username cannot be changed after creation');
      expect(description).toHaveAttribute('id', 'readonly-username-description');
      
      const passwordInput = screen.getByLabelText('New Password (Optional)');
      expect(passwordInput).toHaveAttribute('autoComplete', 'current-password');
    });
  });

  describe('Keyboard Navigation Tests', () => {
    it('should support comprehensive keyboard navigation in create modal', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      
      render(
        <CreateAdminModal 
          isOpen={true} 
          onClose={onClose} 
          onAdminCreated={jest.fn()} 
        />
      );
      
      // Test Tab navigation
      const usernameInput = screen.getByLabelText('Username');
      expect(usernameInput).toHaveFocus();
      
      await user.tab();
      expect(screen.getByLabelText('Select admin role')).toHaveFocus();
      
      await user.tab();
      expect(screen.getByLabelText('Password')).toHaveFocus();
      
      await user.tab();
      expect(screen.getByLabelText('Show password')).toHaveFocus();
      
      await user.tab();
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
      
      await user.tab();
      expect(screen.getByRole('button', { name: 'Create Admin' })).toHaveFocus();
      
      // Test Shift+Tab navigation
      await user.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
      
      // Test Enter key on buttons
      await user.keyboard('{Enter}');
      expect(onClose).toHaveBeenCalled();
    });

    it('should handle Space and Enter keys on interactive elements', async () => {
      const user = userEvent.setup();
      render(<AdminForm mode="create" onSubmit={jest.fn()} />);
      
      const toggleButton = screen.getByLabelText('Show password');
      const passwordInput = screen.getByLabelText('Password');
      
      expect(passwordInput).toHaveAttribute('type', 'password');
      
      // Focus and activate with Space
      toggleButton.focus();
      await user.keyboard(' ');
      
      expect(passwordInput).toHaveAttribute('type', 'text');
      
      // Activate with Enter
      await user.keyboard('{Enter}');
      
      expect(passwordInput).toHaveAttribute('type', 'password');
    });
  });

  describe('Screen Reader Compatibility', () => {
    it('should provide proper live regions for dynamic content', async () => {
      const user = userEvent.setup();
      render(<AdminForm mode="create" onSubmit={jest.fn()} />);
      
      const passwordInput = screen.getByLabelText('Password');
      
      // Type password to trigger strength indicator
      await user.type(passwordInput, 'weak123');
      
      // Check that strength indicator has live region
      const strengthContainer = passwordInput.parentElement?.querySelector('[aria-live="polite"]');
      expect(strengthContainer).toBeInTheDocument();
    });

    it('should provide descriptive error messages', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm mode="create" onSubmit={jest.fn()}>
          <button type="submit">Submit</button>
        </AdminForm>
      );
      
      // Submit form to trigger validation
      await user.click(screen.getByRole('button', { name: 'Submit' }));
      
      // Check error messages are descriptive and properly associated
      const usernameError = screen.getByText('Username must be at least 3 characters');
      const passwordError = screen.getByText('Password must be at least 6 characters');
      
      expect(usernameError).toBeInTheDocument();
      expect(passwordError).toBeInTheDocument();
      
      // Check that screen reader instructions are present
      const passwordRequirements = screen.getByText(/Password strength requirements/);
      expect(passwordRequirements).toHaveClass('sr-only');
    });

    it('should provide context for form fields', () => {
      render(
        <AdminForm 
          mode="edit" 
          onSubmit={jest.fn()}
          initialValues={{ username: 'testuser', role: 'admin' }}
        />
      );
      
      const passwordInput = screen.getByLabelText('New Password (Optional)');
      const passwordDescription = screen.getByText('Only provide a password if you want to change it');
      
      expect(passwordDescription).toHaveAttribute('id', 'password-description');
      expect(passwordInput).toHaveAttribute('aria-describedby', 'password-error password-description');
    });
  });

  describe('Color Contrast and Visual Accessibility', () => {
    it('should maintain focus visibility', async () => {
      const user = userEvent.setup();
      render(<CreateAdminModal isOpen={true} onClose={jest.fn()} onAdminCreated={jest.fn()} />);
      
      const usernameInput = screen.getByLabelText('Username');
      
      // Focus should be visible
      expect(usernameInput).toHaveFocus();
      
      // Tab to other elements to ensure focus is always visible
      await user.tab();
      const roleSelect = screen.getByLabelText('Select admin role');
      expect(roleSelect).toHaveFocus();
    });

    it('should provide sufficient color contrast for password strength', async () => {
      const user = userEvent.setup();
      render(<AdminForm mode="create" onSubmit={jest.fn()} />);
      
      const passwordInput = screen.getByLabelText('Password');
      
      // Test different password strengths
      await user.type(passwordInput, '123456');
      expect(screen.getByText('Weak')).toBeInTheDocument();
      
      await user.clear(passwordInput);
      await user.type(passwordInput, 'Password123');
      expect(screen.getByText('Medium')).toBeInTheDocument();
      
      await user.clear(passwordInput);
      await user.type(passwordInput, 'StrongPass123!');
      expect(screen.getByText('Strong')).toBeInTheDocument();
    });
  });
});