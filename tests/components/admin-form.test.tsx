import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminForm, { 
  PasswordStrengthIndicator, 
  RoleSelector, 
  PasswordField 
} from '../../components/admin-form';

describe('AdminForm', () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Create Mode', () => {
    it('should render all fields for create mode', () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByLabelText('Username')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Select admin role')).toBeInTheDocument();
    });

    it('should auto-focus username field in create mode', async () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
          autoFocus={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByLabelText('Username')).toHaveFocus();
      });
    });

    it('should validate required fields in create mode', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        >
          <button type="submit">Submit</button>
        </AdminForm>
      );

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      await waitFor(() => {
        expect(screen.getByText('Username must be at least 3 characters')).toBeInTheDocument();
        expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
      });
    });

    it('should submit valid data in create mode', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        >
          <button type="submit">Submit</button>
        </AdminForm>
      );

      await user.type(screen.getByLabelText('Username'), 'testuser');
      await user.type(screen.getByLabelText('Password'), 'password123');
      
      // Select super role
      await user.click(screen.getByLabelText('Select admin role'));
      await user.click(screen.getByText('Super Admin'));

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          username: 'testuser',
          password: 'password123',
          role: 'super',
        });
      });
    });
  });

  describe('Edit Mode', () => {
    const editProps = {
      mode: 'edit' as const,
      initialValues: {
        username: 'existinguser',
        role: 'admin' as const,
      },
      onSubmit: mockOnSubmit,
    };

    it('should render fields for edit mode', () => {
      render(<AdminForm {...editProps} />);

      expect(screen.getByDisplayValue('existinguser')).toBeInTheDocument();
      expect(screen.getByText('Username cannot be changed after creation')).toBeInTheDocument();
      expect(screen.getByLabelText('Select admin role')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password (Optional)')).toBeInTheDocument();
    });

    it('should auto-focus role field in edit mode', async () => {
      render(<AdminForm {...editProps} autoFocus={true} />);

      await waitFor(() => {
        expect(screen.getByLabelText('Select admin role')).toHaveFocus();
      });
    });

    it('should not require password in edit mode', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm {...editProps}>
          <button type="submit">Submit</button>
        </AdminForm>
      );

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          role: 'admin',
          password: '',
        });
      });
    });

    it('should validate password if provided in edit mode', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm {...editProps}>
          <button type="submit">Submit</button>
        </AdminForm>
      );

      await user.type(screen.getByLabelText('New Password (Optional)'), '123');
      await user.click(screen.getByRole('button', { name: 'Submit' }));

      await waitFor(() => {
        expect(screen.getByText('Password must be at least 6 characters if provided')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility Features', () => {
    it('should have proper ARIA labels and descriptions', () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const form = screen.getByRole('form');
      expect(form).toHaveAttribute('aria-label', 'Create admin form');

      const usernameInput = screen.getByLabelText('Username');
      expect(usernameInput).toHaveAttribute('aria-describedby', 'username-error');

      const passwordInput = screen.getByLabelText('Password');
      expect(passwordInput).toHaveAttribute('aria-describedby');
    });

    it('should update aria-invalid on validation errors', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        >
          <button type="submit">Submit</button>
        </AdminForm>
      );

      const usernameInput = screen.getByLabelText('Username');
      expect(usernameInput).toHaveAttribute('aria-invalid', 'false');

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      await waitFor(() => {
        expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const usernameInput = screen.getByLabelText('Username');
      const roleSelect = screen.getByLabelText('Select admin role');
      const passwordInput = screen.getByLabelText('Password');

      usernameInput.focus();
      expect(usernameInput).toHaveFocus();

      await user.tab();
      expect(roleSelect).toHaveFocus();

      await user.tab();
      expect(passwordInput).toHaveFocus();
    });

    it('should handle Ctrl+Arrow navigation', async () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const usernameInput = screen.getByLabelText('Username');
      usernameInput.focus();

      // Simulate Ctrl+ArrowDown
      fireEvent.keyDown(document, { key: 'ArrowDown', ctrlKey: true });

      await waitFor(() => {
        expect(screen.getByLabelText('Select admin role')).toHaveFocus();
      });
    });
  });

  describe('Loading State', () => {
    it('should disable fields when loading', () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
          isLoading={true}
        />
      );

      expect(screen.getByLabelText('Username')).toBeDisabled();
      expect(screen.getByLabelText('Password')).toBeDisabled();
      expect(screen.getByLabelText('Select admin role')).toBeDisabled();
    });

    it('should not auto-focus when loading', async () => {
      render(
        <AdminForm
          mode="create"
          onSubmit={mockOnSubmit}
          isLoading={true}
          autoFocus={true}
        />
      );

      // Wait a bit to ensure focus doesn't happen
      await new Promise(resolve => setTimeout(resolve, 200));
      
      expect(screen.getByLabelText('Username')).not.toHaveFocus();
    });
  });
});

describe('PasswordStrengthIndicator', () => {
  it('should not render for empty password', () => {
    render(<PasswordStrengthIndicator password="" />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('should show weak strength for simple passwords', () => {
    render(<PasswordStrengthIndicator password="123456" />);
    
    expect(screen.getByText('Weak')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
  });

  it('should show strong strength for complex passwords', () => {
    render(<PasswordStrengthIndicator password="StrongPass123!" />);
    
    expect(screen.getByText('Strong')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '6');
  });

  it('should have proper accessibility attributes', () => {
    render(<PasswordStrengthIndicator password="test123" />);
    
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-label', 'Password strength: Medium');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '6');
  });
});

describe('RoleSelector', () => {
  const mockOnValueChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render role options', async () => {
    const user = userEvent.setup();
    render(
      <RoleSelector
        value="admin"
        onValueChange={mockOnValueChange}
      />
    );

    await user.click(screen.getByRole('combobox'));

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Standard administrative access')).toBeInTheDocument();
    expect(screen.getByText('Super Admin')).toBeInTheDocument();
    expect(screen.getByText('Full administrative access including user management')).toBeInTheDocument();
  });

  it('should call onValueChange when selection changes', async () => {
    const user = userEvent.setup();
    render(
      <RoleSelector
        value="admin"
        onValueChange={mockOnValueChange}
      />
    );

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByText('Super Admin'));

    expect(mockOnValueChange).toHaveBeenCalledWith('super');
  });

  it('should be disabled when disabled prop is true', () => {
    render(
      <RoleSelector
        value="admin"
        onValueChange={mockOnValueChange}
        disabled={true}
      />
    );

    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});

describe('PasswordField', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should toggle password visibility', async () => {
    const user = userEvent.setup();
    render(
      <PasswordField
        value="password123"
        onChange={mockOnChange}
        placeholder="Enter password"
      />
    );

    const passwordInput = screen.getByDisplayValue('password123');
    const toggleButton = screen.getByLabelText('Show password');

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Hide password')).toBeInTheDocument();
  });

  it('should show strength indicator when enabled', () => {
    render(
      <PasswordField
        value="password123"
        onChange={mockOnChange}
        placeholder="Enter password"
        showStrengthIndicator={true}
      />
    );

    expect(screen.getByText('Medium')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should handle input changes', async () => {
    const user = userEvent.setup();
    render(
      <PasswordField
        value=""
        onChange={mockOnChange}
        placeholder="Enter password"
      />
    );

    const passwordInput = screen.getByPlaceholderText('Enter password');
    await user.type(passwordInput, 'newpassword');

    expect(mockOnChange).toHaveBeenCalledTimes(11); // Once for each character
  });

  it('should be disabled when disabled prop is true', () => {
    render(
      <PasswordField
        value="password123"
        onChange={mockOnChange}
        placeholder="Enter password"
        disabled={true}
      />
    );

    expect(screen.getByDisplayValue('password123')).toBeDisabled();
    expect(screen.getByLabelText('Show password')).toBeDisabled();
  });

  it('should have proper accessibility attributes', () => {
    render(
      <PasswordField
        value="password123"
        onChange={mockOnChange}
        placeholder="Enter password"
        required={true}
        showStrengthIndicator={true}
        id="test-password"
        aria-describedby="test-description"
      />
    );

    const passwordInput = screen.getByDisplayValue('password123');
    expect(passwordInput).toHaveAttribute('id', 'test-password');
    expect(passwordInput).toHaveAttribute('aria-describedby', 'test-description test-password-strength');
    expect(passwordInput).toHaveAttribute('aria-invalid', 'false');

    const toggleButton = screen.getByLabelText('Show password');
    expect(toggleButton).toHaveAttribute('aria-controls', 'test-password');
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
  });
});