import axios from 'axios';
import {
  adminListAdmins,
  adminGetAdminDetails,
  adminCreateAdmin,
  adminUpdateAdmin,
  adminDeleteAdmin,
  AdminServiceError,
} from '../../services/admin';

// Mock axios
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Admin Service Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('adminListAdmins', () => {
    it('should fetch admin list successfully', async () => {
      const mockResponse = {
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
          pagination: {
            page: 1,
            limit: 10,
            total: 1,
          },
        },
      };

      mockedAxios.get.mockResolvedValueOnce(mockResponse);

      const result = await adminListAdmins({ page: 1, limit: 10 });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:1340/api/admin/admins',
        { params: { page: '1', limit: '10' } }
      );
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle network errors with retry', async () => {
      const networkError = { request: {} };
      mockedAxios.get
        .mockRejectedValueOnce(networkError)
        .mockRejectedValueOnce(networkError)
        .mockResolvedValueOnce({ data: { data: [], pagination: { page: 1, limit: 10, total: 0 } } });

      const result = await adminListAdmins();

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
      expect(result.data).toEqual([]);
    });

    it('should not retry on client errors', async () => {
      const clientError = {
        response: {
          status: 403,
          data: { message: 'Forbidden' },
        },
      };

      mockedAxios.get.mockRejectedValueOnce(clientError);

      await expect(adminListAdmins()).rejects.toThrow(AdminServiceError);
      expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    });

    it('should throw AdminServiceError with proper details', async () => {
      const serverError = {
        response: {
          status: 500,
          data: { message: 'Internal Server Error', errors: { field: 'error' } },
        },
      };

      mockedAxios.get.mockRejectedValueOnce(serverError);

      try {
        await adminListAdmins();
      } catch (error) {
        expect(error).toBeInstanceOf(AdminServiceError);
        expect((error as AdminServiceError).status).toBe(500);
        expect((error as AdminServiceError).errors).toEqual({ field: 'error' });
      }
    });
  });

  describe('adminGetAdminDetails', () => {
    it('should fetch admin details successfully', async () => {
      const mockAdmin = {
        id: '1',
        username: 'admin1',
        role: 'admin',
        createdAt: '2024-01-01T00:00:00Z',
        hasTelegramLinked: true,
        hasWalletLinked: false,
        tgUsername: 'admin1_tg',
        recentActivity: [],
      };

      mockedAxios.get.mockResolvedValueOnce({
        data: { data: mockAdmin },
      });

      const result = await adminGetAdminDetails('1');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:1340/api/admin/admins/1'
      );
      expect(result).toEqual(mockAdmin);
    });

    it('should handle 404 errors', async () => {
      const notFoundError = {
        response: {
          status: 404,
          data: { message: 'Admin not found' },
        },
      };

      mockedAxios.get.mockRejectedValueOnce(notFoundError);

      await expect(adminGetAdminDetails('999')).rejects.toThrow(AdminServiceError);
    });
  });

  describe('adminCreateAdmin', () => {
    it('should create admin successfully', async () => {
      const createRequest = {
        username: 'newadmin',
        password: 'password123',
        role: 'admin' as const,
      };

      const mockResponse = {
        data: {
          success: true,
          admin: {
            id: '2',
            username: 'newadmin',
            role: 'admin',
            createdAt: '2024-01-01T00:00:00Z',
          },
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const result = await adminCreateAdmin(createRequest);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:1340/api/admin/admins',
        createRequest
      );
      expect(result).toEqual(mockResponse.data);
    });

    it('should not retry create operations', async () => {
      const networkError = { request: {} };
      mockedAxios.post.mockRejectedValueOnce(networkError);

      await expect(adminCreateAdmin({
        username: 'test',
        password: 'password',
        role: 'admin',
      })).rejects.toThrow();

      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
    });

    it('should handle validation errors', async () => {
      const validationError = {
        response: {
          status: 400,
          data: {
            message: 'Validation failed',
            errors: {
              username: 'Username too short',
              password: 'Password too weak',
            },
          },
        },
      };

      mockedAxios.post.mockRejectedValueOnce(validationError);

      try {
        await adminCreateAdmin({
          username: 'ab',
          password: '123',
          role: 'admin',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AdminServiceError);
        expect((error as AdminServiceError).errors).toEqual({
          username: 'Username too short',
          password: 'Password too weak',
        });
      }
    });
  });

  describe('adminUpdateAdmin', () => {
    it('should update admin successfully', async () => {
      const updateRequest = { role: 'super' as const };
      const mockResponse = {
        data: {
          success: true,
          admin: {
            id: '1',
            username: 'admin1',
            role: 'super',
          },
        },
      };

      mockedAxios.put.mockResolvedValueOnce(mockResponse);

      const result = await adminUpdateAdmin('1', updateRequest);

      expect(mockedAxios.put).toHaveBeenCalledWith(
        'http://localhost:1340/api/admin/admins/1',
        updateRequest
      );
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle forbidden errors', async () => {
      const forbiddenError = {
        response: {
          status: 403,
          data: { message: 'Cannot modify your own role' },
        },
      };

      mockedAxios.put.mockRejectedValueOnce(forbiddenError);

      await expect(adminUpdateAdmin('1', { role: 'admin' })).rejects.toThrow(AdminServiceError);
    });
  });

  describe('adminDeleteAdmin', () => {
    it('should delete admin successfully', async () => {
      const mockResponse = {
        data: {
          success: true,
          message: 'Admin deleted successfully',
        },
      };

      mockedAxios.delete.mockResolvedValueOnce(mockResponse);

      const result = await adminDeleteAdmin('1');

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        'http://localhost:1340/api/admin/admins/1'
      );
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle last super admin protection', async () => {
      const protectionError = {
        response: {
          status: 422,
          data: { message: 'Cannot delete the last super admin' },
        },
      };

      mockedAxios.delete.mockRejectedValueOnce(protectionError);

      await expect(adminDeleteAdmin('1')).rejects.toThrow(AdminServiceError);
    });

    it('should not retry delete operations', async () => {
      const networkError = { request: {} };
      mockedAxios.delete.mockRejectedValueOnce(networkError);

      await expect(adminDeleteAdmin('1')).rejects.toThrow();
      expect(mockedAxios.delete).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors correctly', async () => {
      const networkError = { request: {} };
      mockedAxios.get.mockRejectedValueOnce(networkError);

      try {
        await adminListAdmins();
      } catch (error) {
        expect(error).toBeInstanceOf(AdminServiceError);
        expect(error.message).toBe('Network error. Please check your connection and try again.');
        expect((error as AdminServiceError).status).toBe(0);
      }
    });

    it('should handle generic errors', async () => {
      const genericError = new Error('Something went wrong');
      mockedAxios.get.mockRejectedValueOnce(genericError);

      try {
        await adminListAdmins();
      } catch (error) {
        expect(error).toBeInstanceOf(AdminServiceError);
        expect(error.message).toBe('Something went wrong');
      }
    });

    it('should handle server errors with custom messages', async () => {
      const serverError = {
        response: {
          status: 500,
          data: { message: 'Database connection failed' },
        },
      };

      mockedAxios.get.mockRejectedValueOnce(serverError);

      try {
        await adminListAdmins();
      } catch (error) {
        expect(error).toBeInstanceOf(AdminServiceError);
        expect(error.message).toBe('Database connection failed');
        expect((error as AdminServiceError).status).toBe(500);
      }
    });
  });

  describe('Retry Mechanism', () => {
    it('should retry on server errors', async () => {
      const serverError = {
        response: {
          status: 500,
          data: { message: 'Internal Server Error' },
        },
      };

      mockedAxios.get
        .mockRejectedValueOnce(serverError)
        .mockRejectedValueOnce(serverError)
        .mockResolvedValueOnce({ data: { data: [], pagination: { page: 1, limit: 10, total: 0 } } });

      const result = await adminListAdmins();

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
      expect(result.data).toEqual([]);
    });

    it('should use exponential backoff', async () => {
      const networkError = { request: {} };
      const startTime = Date.now();

      mockedAxios.get
        .mockRejectedValueOnce(networkError)
        .mockRejectedValueOnce(networkError)
        .mockResolvedValueOnce({ data: { data: [], pagination: { page: 1, limit: 10, total: 0 } } });

      await adminListAdmins();

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should have waited at least 1000ms + 2000ms = 3000ms for retries
      expect(duration).toBeGreaterThan(2500);
    });
  });
});