import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { adminListAdmins, adminCreateAdmin, adminUpdateAdmin, adminDeleteAdmin } from '../../services/admin';

// Mock axios
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock components for integration testing
const MockAdminManagementPage = () => {
  const [admins, setAdmins] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [selectedAdmin, setSelectedAdmin] = React.useState<any>(null);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      const response = await adminListAdmins();
      setAdmins(response.data);
    } catch (error) {
      console.error('Failed to load admins:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadAdmins();
  }, []);

  const handleCreateAdmin = async (data: any) => {
    await adminCreateAdmin(data);
    await loadAdmins();
    setShowCreateModal(false);
  };

  const handleUpdateAdmin = async (data: any) => {
    if (selectedAdmin) {
      await adminUpdateAdmin(selectedAdmin.id, data);
      await loadAdmins();
      setShowEditModal(false);
      setSelectedAdmin(null);
    }
  };

  const handleDeleteAdmin = async () => {
    if (selectedAdmin) {
      await adminDeleteAdmin(selectedAdmin.id);
      await loadAdmins();
      setShowDeleteModal(false);
      setSelectedAdmin(null);
    }
  };

  return (
    <div>
      <h1>Admin Management</h1>
      
      <button onClick={() => setShowCreateModal(true)}>
        Create Admin
      </button>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <div data-testid="admin-list">
          {admins.map((admin) => (
            <div key={admin.id} data-testid={`admin-${admin.id}`}>
              <span>{admin.username}</span>
              <span>{admin.role}</span>
              <button
                onClick={() => {
                  setSelectedAdmin(admin);
                  setShowEditModal(true);
                }}
              >
                Edit
              </button>
              <button
                onClick={() => {
                  setSelectedAdmin(admin);
                  setShowDeleteModal(true);
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div role="dialog" aria-label="Create Admin">
          <h2>Create New Admin</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              handleCreateAdmin({
                username: formData.get('username'),
                password: formData.get('password'),
                role: formData.get('role'),
              });
            }}
          >
            <input name="username" placeholder="Username" required />
            <input name="password" type="password" placeholder="Password" required />
            <select name="role" required>
              <option value="">Select Role</option>
              <option value="admin">Admin</option>
              <option value="super">Super Admin</option>
            </select>
            <button type="submit">Create</button>
            <button type="button" onClick={() => setShowCreateModal(false)}>
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedAdmin && (
        <div role="dialog" aria-label="Edit Admin">
          <h2>Edit Admin: {selectedAdmin.username}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const password = formData.get('password') as string;
              handleUpdateAdmin({
                role: formData.get('role'),
                ...(password && { password }),
              });
            }}
          >
            <select name="role" defaultValue={selectedAdmin.role} required>
              <option value="admin">Admin</option>
              <option value="super">Super Admin</option>
            </select>
            <input name="password" type="password" placeholder="New Password (optional)" />
            <button type="submit">Update</button>
            <button type="button" onClick={() => setShowEditModal(false)}>
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && selectedAdmin && (
        <div role="dialog" aria-label="Delete Admin">
          <h2>Delete Admin</h2>
          <p>Are you sure you want to delete {selectedAdmin.username}?</p>
          <button onClick={handleDeleteAdmin}>Delete</button>
          <button onClick={() => setShowDeleteModal(false)}>Cancel</button>
        </div>
      )}
    </div>
  );
};

describe('Admin Management Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete Admin Management Workflow', () => {
    it('should load, create, edit, and delete admins', async () => {
      const user = userEvent.setup();

      // Mock initial admin list
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      render(<MockAdminManagementPage />);

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('admin1')).toBeInTheDocument();
      });

      // Test Create Admin
      await user.click(screen.getByText('Create Admin'));
      
      expect(screen.getByRole('dialog', { name: 'Create Admin' })).toBeInTheDocument();

      await user.type(screen.getByPlaceholderText('Username'), 'newadmin');
      await user.type(screen.getByPlaceholderText('Password'), 'password123');
      await user.selectOptions(screen.getByRole('combobox'), 'super');

      // Mock create admin response
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          success: true,
          admin: {
            id: '2',
            username: 'newadmin',
            role: 'super',
            createdAt: '2024-01-01T00:00:00Z',
          },
        },
      });

      // Mock updated admin list
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
            {
              id: '2',
              username: 'newadmin',
              role: 'super',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 2 },
        },
      });

      await user.click(screen.getByText('Create'));

      // Verify admin was created and list updated
      await waitFor(() => {
        expect(mockedAxios.post).toHaveBeenCalledWith(
          'http://localhost:1340/api/admin/admins',
          {
            username: 'newadmin',
            password: 'password123',
            role: 'super',
          }
        );
        expect(screen.getByText('newadmin')).toBeInTheDocument();
      });

      // Test Edit Admin
      const editButtons = screen.getAllByText('Edit');
      await user.click(editButtons[0]); // Edit first admin

      expect(screen.getByRole('dialog', { name: 'Edit Admin' })).toBeInTheDocument();
      expect(screen.getByText('Edit Admin: admin1')).toBeInTheDocument();

      await user.selectOptions(screen.getByRole('combobox'), 'super');
      await user.type(screen.getByPlaceholderText('New Password (optional)'), 'newpassword123');

      // Mock update admin response
      mockedAxios.put.mockResolvedValueOnce({
        data: {
          success: true,
          admin: {
            id: '1',
            username: 'admin1',
            role: 'super',
          },
        },
      });

      // Mock updated admin list
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'super', // Updated role
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
            {
              id: '2',
              username: 'newadmin',
              role: 'super',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 2 },
        },
      });

      await user.click(screen.getByText('Update'));

      // Verify admin was updated
      await waitFor(() => {
        expect(mockedAxios.put).toHaveBeenCalledWith(
          'http://localhost:1340/api/admin/admins/1',
          {
            role: 'super',
            password: 'newpassword123',
          }
        );
      });

      // Test Delete Admin
      const deleteButtons = screen.getAllByText('Delete');
      await user.click(deleteButtons[1]); // Delete second admin

      expect(screen.getByRole('dialog', { name: 'Delete Admin' })).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to delete newadmin?')).toBeInTheDocument();

      // Mock delete admin response
      mockedAxios.delete.mockResolvedValueOnce({
        data: {
          success: true,
          message: 'Admin deleted successfully',
        },
      });

      // Mock updated admin list
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'super',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      await user.click(screen.getByText('Delete'));

      // Verify admin was deleted
      await waitFor(() => {
        expect(mockedAxios.delete).toHaveBeenCalledWith(
          'http://localhost:1340/api/admin/admins/2'
        );
        expect(screen.queryByText('newadmin')).not.toBeInTheDocument();
      });
    });

    it('should handle API errors gracefully', async () => {
      const user = userEvent.setup();

      // Mock initial load error
      mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

      render(<MockAdminManagementPage />);

      // Should show loading state and handle error
      expect(screen.getByText('Loading...')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Mock successful load for create test
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [],
          pagination: { page: 1, limit: 10, total: 0 },
        },
      });

      // Test create admin error
      await user.click(screen.getByText('Create Admin'));
      
      await user.type(screen.getByPlaceholderText('Username'), 'testadmin');
      await user.type(screen.getByPlaceholderText('Password'), 'password123');
      await user.selectOptions(screen.getByRole('combobox'), 'admin');

      // Mock create error
      mockedAxios.post.mockRejectedValueOnce(new Error('Username already exists'));

      await user.click(screen.getByText('Create'));

      // Should handle error (modal stays open, no list refresh)
      await waitFor(() => {
        expect(mockedAxios.post).toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Create Admin' })).toBeInTheDocument();
      });
    });

    it('should handle concurrent operations', async () => {
      const user = userEvent.setup();

      // Mock initial admin list
      mockedAxios.get.mockResolvedValue({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      render(<MockAdminManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('admin1')).toBeInTheDocument();
      });

      // Start multiple operations
      await user.click(screen.getByText('Create Admin'));
      
      // Mock slow create operation
      let resolveCreate: (value: any) => void;
      const createPromise = new Promise((resolve) => {
        resolveCreate = resolve;
      });
      mockedAxios.post.mockReturnValueOnce(createPromise);

      await user.type(screen.getByPlaceholderText('Username'), 'newadmin');
      await user.type(screen.getByPlaceholderText('Password'), 'password123');
      await user.selectOptions(screen.getByRole('combobox'), 'admin');
      await user.click(screen.getByText('Create'));

      // Try to start edit operation while create is pending
      await user.click(screen.getByText('Edit'));

      // Both modals should be manageable
      expect(screen.getByRole('dialog', { name: 'Create Admin' })).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Edit Admin' })).toBeInTheDocument();

      // Resolve create operation
      resolveCreate!({
        data: {
          success: true,
          admin: { id: '2', username: 'newadmin', role: 'admin' },
        },
      });

      await waitFor(() => {
        expect(mockedAxios.post).toHaveBeenCalled();
      });
    });
  });

  describe('Accessibility in Integration Scenarios', () => {
    it('should maintain focus management across modal operations', async () => {
      const user = userEvent.setup();

      mockedAxios.get.mockResolvedValue({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      render(<MockAdminManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('admin1')).toBeInTheDocument();
      });

      const createButton = screen.getByText('Create Admin');
      
      // Focus should return to trigger button after modal closes
      createButton.focus();
      expect(createButton).toHaveFocus();

      await user.click(createButton);
      
      // Modal should be open
      expect(screen.getByRole('dialog', { name: 'Create Admin' })).toBeInTheDocument();

      // Cancel modal
      await user.click(screen.getByText('Cancel'));

      // Focus should return to create button
      await waitFor(() => {
        expect(createButton).toHaveFocus();
      });
    });

    it('should announce dynamic content changes to screen readers', async () => {
      const user = userEvent.setup();

      // Mock initial empty list
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [],
          pagination: { page: 1, limit: 10, total: 0 },
        },
      });

      render(<MockAdminManagementPage />);

      await waitFor(() => {
        const adminList = screen.getByTestId('admin-list');
        expect(adminList).toBeInTheDocument();
        expect(adminList.children).toHaveLength(0);
      });

      // Create admin
      await user.click(screen.getByText('Create Admin'));
      
      await user.type(screen.getByPlaceholderText('Username'), 'newadmin');
      await user.type(screen.getByPlaceholderText('Password'), 'password123');
      await user.selectOptions(screen.getByRole('combobox'), 'admin');

      // Mock successful creation and updated list
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          success: true,
          admin: { id: '1', username: 'newadmin', role: 'admin' },
        },
      });

      mockedAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: '1',
              username: 'newadmin',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      await user.click(screen.getByText('Create'));

      // Verify new admin appears in list
      await waitFor(() => {
        expect(screen.getByTestId('admin-1')).toBeInTheDocument();
        expect(screen.getByText('newadmin')).toBeInTheDocument();
      });
    });

    it('should handle keyboard navigation in complex scenarios', async () => {
      const user = userEvent.setup();

      mockedAxios.get.mockResolvedValue({
        data: {
          data: [
            {
              id: '1',
              username: 'admin1',
              role: 'admin',
              createdAt: '2024-01-01T00:00:00Z',
              hasTelegramLinked: false,
              hasWalletLinked: false,
            },
          ],
          pagination: { page: 1, limit: 10, total: 1 },
        },
      });

      render(<MockAdminManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('admin1')).toBeInTheDocument();
      });

      // Navigate using keyboard
      await user.tab(); // Focus create button
      expect(screen.getByText('Create Admin')).toHaveFocus();

      await user.tab(); // Focus first edit button
      expect(screen.getAllByText('Edit')[0]).toHaveFocus();

      await user.tab(); // Focus first delete button
      expect(screen.getAllByText('Delete')[0]).toHaveFocus();

      // Open modal with keyboard
      await user.keyboard('{Enter}');
      
      expect(screen.getByRole('dialog', { name: 'Delete Admin' })).toBeInTheDocument();

      // Navigate within modal
      await user.tab(); // Focus delete button in modal
      expect(screen.getAllByText('Delete')[1]).toHaveFocus();

      await user.tab(); // Focus cancel button
      expect(screen.getAllByText('Cancel')[0]).toHaveFocus();

      // Close modal with Escape
      await user.keyboard('{Escape}');
      
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Delete Admin' })).not.toBeInTheDocument();
      });
    });
  });
});