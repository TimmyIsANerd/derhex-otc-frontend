import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { adminCreateAdmin } from '../../services/admin';
import CreateAdminModal from '../../components/create-admin-modal';

// Mock the admin service
jest.mock('../../services/admin');
const mockedAdminCreateAdmin = adminCreateAdmin as jest.MockedFunction<typeof adminCreateAdmin>;

// Mock toast utilities
jest.mock('../../lib/toast-utils', () => ({
  AdminToasts: {
    adminCreated: jest.fn(),
    createFailed: jest.fn(),
  },
}));

describe('CreateAdminModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    onAdminCreated: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render modal when open', () => {
    render(<CreateAdminModal {...defaultProps} />);
    
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create New Admin')).toBeInTheDocument();
    expect(screen.getByText('Create a new administrator account with the specified role and credentials.')).toBeInTheDocument();
  });

  it('should not render modal when closed', () => {
    render(<CreateAdminModal {...defaultProps} isOpen={false} />);
    
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render form fields correctly', () => {
    render(<CreateAdminModal {...defaultProps} />);
    
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Select admin role')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Admin' })).toBeInTheDocument();
  });

  it('should focus on username field when opened', async () => {
    render(<CreateAdminModal {...defaultProps} />);
    
    await waitFor(() => {
      expect(screen.getByLabelText('Username')).toHaveFocus();
    });
  });

  it('should validate form inputs', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const submitButton = screen.getByRole('button', { name: 'Create Admin' });
    
    // Try to submit empty form
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Username must be at least 3 characters')).toBeInTheDocument();
      expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
    });
  });

  it('should validate username format', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const usernameInput = screen.getByLabelText('Username');
    const submitButton = screen.getByRole('button', { name: 'Create Admin' });
    
    // Enter invalid username with special characters
    await user.type(usernameInput, 'admin@test');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Username can only contain letters, numbers, and underscores')).toBeInTheDocument();
    });
  });

  it('should show password strength indicator', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const passwordInput = screen.getByLabelText('Password');
    
    // Type weak password
    await user.type(passwordInput, '123456');
    
    await waitFor(() => {
      expect(screen.getByText('Weak')).toBeInTheDocument();
    });
    
    // Type stronger password
    await user.clear(passwordInput);
    await user.type(passwordInput, 'StrongPass123!');
    
    await waitFor(() => {
      expect(screen.getByText('Strong')).toBeInTheDocument();
    });
  });

  it('should toggle password visibility', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const passwordInput = screen.getByLabelText('Password');
    const toggleButton = screen.getByLabelText('Show password');
    
    expect(passwordInput).toHaveAttribute('type', 'password');
    
    await user.click(toggleButton);
    
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Hide password')).toBeInTheDocument();
  });

  it('should handle role selection', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const roleSelect = screen.getByLabelText('Select admin role');
    
    await user.click(roleSelect);
    
    expect(screen.getByText('Super Admin')).toBeInTheDocument();
    expect(screen.getByText('Full administrative access including user management')).toBeInTheDocument();
    
    await user.click(screen.getByText('Super Admin'));
    
    expect(roleSelect).toHaveTextContent('Super Admin');
  });

  it('should submit form with valid data', async () => {
    const user = userEvent.setup();
    mockedAdminCreateAdmin.mockResolvedValueOnce({
      success: true,
      admin: {
        id: '1',
        username: 'testadmin',
        role: 'admin',
        createdAt: '2024-01-01T00:00:00Z',
      },
    });

    render(<CreateAdminModal {...defaultProps} />);
    
    // Fill form
    await user.type(screen.getByLabelText('Username'), 'testadmin');
    await user.type(screen.getByLabelText('Password'), 'password123');
    
    // Submit form
    await user.click(screen.getByRole('button', { name: 'Create Admin' }));
    
    await waitFor(() => {
      expect(mockedAdminCreateAdmin).toHaveBeenCalledWith({
        username: 'testadmin',
        password: 'password123',
        role: 'admin',
      });
    });
    
    expect(defaultProps.onAdminCreated).toHaveBeenCalled();
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('should handle API errors', async () => {
    const user = userEvent.setup();
    const error = new Error('Username already exists');
    mockedAdminCreateAdmin.mockRejectedValueOnce(error);

    render(<CreateAdminModal {...defaultProps} />);
    
    // Fill and submit form
    await user.type(screen.getByLabelText('Username'), 'existingadmin');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Admin' }));
    
    await waitFor(() => {
      expect(mockedAdminCreateAdmin).toHaveBeenCalled();
    });
    
    // Should not close modal on error
    expect(defaultProps.onClose).not.toHaveBeenCalled();
    expect(defaultProps.onAdminCreated).not.toHaveBeenCalled();
  });

  it('should show loading state during submission', async () => {
    const user = userEvent.setup();
    let resolvePromise: (value: any) => void;
    const promise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    mockedAdminCreateAdmin.mockReturnValueOnce(promise);

    render(<CreateAdminModal {...defaultProps} />);
    
    // Fill and submit form
    await user.type(screen.getByLabelText('Username'), 'testadmin');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Admin' }));
    
    // Check loading state
    expect(screen.getByText('Creating...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Creating/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    
    // Resolve promise
    resolvePromise!({ success: true, admin: { id: '1', username: 'testadmin', role: 'admin' } });
    
    await waitFor(() => {
      expect(screen.queryByText('Creating...')).not.toBeInTheDocument();
    });
  });

  it('should prevent closing during loading', async () => {
    const user = userEvent.setup();
    let resolvePromise: (value: any) => void;
    const promise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    mockedAdminCreateAdmin.mockReturnValueOnce(promise);

    render(<CreateAdminModal {...defaultProps} />);
    
    // Start submission
    await user.type(screen.getByLabelText('Username'), 'testadmin');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Admin' }));
    
    // Try to close modal during loading
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    
    // Modal should still be open
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(defaultProps.onClose).not.toHaveBeenCalled();
    
    // Resolve promise
    resolvePromise!({ success: true, admin: { id: '1', username: 'testadmin', role: 'admin' } });
  });

  it('should handle keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const usernameInput = screen.getByLabelText('Username');
    const passwordInput = screen.getByLabelText('Password');
    const roleSelect = screen.getByLabelText('Select admin role');
    
    // Tab navigation
    expect(usernameInput).toHaveFocus();
    
    await user.tab();
    expect(roleSelect).toHaveFocus();
    
    await user.tab();
    expect(passwordInput).toHaveFocus();
  });

  it('should handle escape key to close modal', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    await user.keyboard('{Escape}');
    
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('should have proper ARIA attributes', () => {
    render(<CreateAdminModal {...defaultProps} />);
    
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-describedby', 'create-admin-description');
    
    const form = screen.getByRole('form');
    expect(form).toHaveAttribute('aria-label', 'Create admin form');
    
    const usernameInput = screen.getByLabelText('Username');
    expect(usernameInput).toHaveAttribute('aria-invalid', 'false');
    
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('aria-describedby');
  });

  it('should announce form errors to screen readers', async () => {
    const user = userEvent.setup();
    render(<CreateAdminModal {...defaultProps} />);
    
    const submitButton = screen.getByRole('button', { name: 'Create Admin' });
    
    // Submit empty form to trigger errors
    await user.click(submitButton);
    
    await waitFor(() => {
      const usernameInput = screen.getByLabelText('Username');
      expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
      
      const errorMessage = screen.getByText('Username must be at least 3 characters');
      expect(errorMessage).toHaveAttribute('id', 'username-error');
    });
  });
});